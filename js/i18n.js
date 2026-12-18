// =============================================================
// 🌐 언어 바꾸기 (한국어 · English · 日本語 · 中文)
//
// 쓰는 법 (한국어는 코드에 그대로 쓰고, 다른 언어는 사전에 적어요)
//   JS:   t('fortune.title', '🥠 오늘의 운세')            → 지금 언어 글씨 (없으면 한국어)
//         t('claw.left', '남은 횟수 {n}', { n: 3 })        → {n} 자리에 값 넣기
//   HTML: <p data-i18n="home.kicker">한국어 글씨</p>        → 글씨 바꾸기
//         data-i18n-html="키"  (굵은 글씨 같은 태그가 섞인 글)
//         data-i18n-attr="title:키;aria-label:키;placeholder:키"
// 사전: js/i18n/en.js, js/i18n/ja.js, js/i18n/zh.js(简体)  ({ '키': '글씨' })
//   새 방을 만들면 같은 키로 세 파일에 한 줄씩 추가해요. 빠지면 한국어로 보여요.
// ⚠️ 사용자가 만든 글(앨범 제목, 페이지 글씨, 별자리 이름 등)은 번역하지 않아요.
// =============================================================

import en from './i18n/en.js';
import ja from './i18n/ja.js';
import zh from './i18n/zh.js';

const LANG_KEY = 'bubble-lang';
export const LANGS = [
  { id: 'ko', label: '한국어', locale: 'ko-KR' },
  { id: 'en', label: 'English', locale: 'en-US' },
  { id: 'ja', label: '日本語', locale: 'ja-JP' },
  { id: 'zh', label: '中文', locale: 'zh-CN' },
];
const DICTS = { en, ja, zh };

function detect() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.some((l) => l.id === saved)) return saved;
  } catch { /* 못 읽어도 괜찮아요 */ }
  for (const l of navigator.languages || [navigator.language || '']) {
    const code = String(l).toLowerCase().slice(0, 2);
    if (LANGS.some((x) => x.id === code)) return code;
  }
  return 'ko';
}

export const lang = detect();
export const locale = LANGS.find((l) => l.id === lang).locale;

// 테스트용: 빠진 번역 기록
export const missing = new Set();

export function t(key, ko = key, vars) {
  let s = ko;
  if (lang !== 'ko') {
    const v = DICTS[lang]?.[key];
    if (v != null) s = v; else missing.add(key);
  }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

// 화면(HTML)의 data-i18n 표시가 붙은 글씨 바꾸기
export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('lang-ja', lang === 'ja');
  document.documentElement.classList.toggle('lang-en', lang === 'en');
  document.documentElement.classList.toggle('lang-zh', lang === 'zh');
  if (lang === 'zh') document.documentElement.lang = 'zh-CN';
  if (lang === 'ko') return;
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n, el.textContent);
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const v = DICTS[lang]?.[el.dataset.i18nHtml];
    if (v != null) el.innerHTML = v; else missing.add(el.dataset.i18nHtml);   // 사전 글씨만 넣어요 (사용자 글 아님)
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map((x) => x.trim());
      if (attr && key) el.setAttribute(attr, t(key, el.getAttribute(attr) || ''));
    }
  });
}

// 일본어·중국어는 Jua에 글자가 없어서, 고른 언어의 글씨체만 그때 불러와요
const FONTS = {
  ja: 'https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700&display=swap',
  zh: 'https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&display=swap',
};
export function loadLangFont() {
  if (!FONTS[lang] || document.getElementById('langFont')) return;
  const link = document.createElement('link');
  link.id = 'langFont';
  link.rel = 'stylesheet';
  link.href = FONTS[lang];
  document.head.append(link);
}

// 캔버스(그림)에 글씨를 쓸 때 쓰는 글씨체 (화면 글씨체와 같게)
export const CANVAS_FONT = lang === 'ja' ? "'Zen Maru Gothic', Jua, sans-serif"
  : lang === 'zh' ? "'ZCOOL KuaiLe', Jua, sans-serif" : 'Jua, sans-serif';
export const CANVAS_FONT_NAME = lang === 'ja' ? 'Zen Maru Gothic' : lang === 'zh' ? 'ZCOOL KuaiLe' : 'Jua';

// 언어를 바꾸면 기억하고 화면을 새로 그려요 (놀던 기록은 그대로)
export function setLang(id) {
  if (!LANGS.some((l) => l.id === id) || id === lang) return;
  try { localStorage.setItem(LANG_KEY, id); } catch { /* 기억 못 해도 이번엔 바꿔요 */ }
  location.reload();
}

// 🌐 언어 고르기 창
let dlg = null;
export function openLangMenu() {
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'soft-dialog lang-dialog';
    dlg.id = 'langDialog';
    dlg.innerHTML = `<h3>🌐 Languages</h3><div class="lang-list"></div>
      <div class="cam-row dialog-buttons"><button type="button" class="btn" data-act="close"></button></div>`;
    dlg.querySelector('[data-act=close]').textContent = t('common.close', '닫기');
    const list = dlg.querySelector('.lang-list');
    for (const l of LANGS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn lang-option' + (l.id === lang ? ' active' : '');
      b.lang = l.id;
      b.dataset.lang = l.id;
      b.setAttribute('aria-pressed', String(l.id === lang));
      b.textContent = (l.id === lang ? '✔ ' : '') + l.label;
      b.addEventListener('click', () => { if (l.id === lang) dlg.close(); else setLang(l.id); });
      list.append(b);
    }
    dlg.querySelector('[data-act=close]').addEventListener('click', () => dlg.close());
    document.body.append(dlg);
  }
  dlg.showModal();
}
