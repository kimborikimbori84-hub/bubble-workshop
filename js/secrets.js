// =============================================================
// 🥚 비밀 도감: 공방 곳곳의 이스터에그(숨은 비밀)를 한 곳에서 관리해요
// - SECRETS: 비밀 목록 (새 비밀은 여기에 한 줄 추가!)
// - found(id): "찾았어요!" 기록 + 처음이면 알림. 찾은 기록은 이 기기 브라우저에 저장돼요
// - celebrate(무대, {...}): 장난감 위에 축하 글씨와 이모지가 퐁퐁
// - openDex(): 🥚 비밀 도감 창
// =============================================================

import { toast } from './util.js';
import { t } from './i18n.js';

// 비밀 이름·장소·힌트 (지금 언어로)
const sName = (s) => t(`secret.${s.id}.name`, s.name);
const sWhere = (s) => t(`secret.${s.id}.where`, s.where);
const sHint = (s) => t(`secret.${s.id}.hint`, s.hint);

const STORE_KEY = 'bubble-secrets';          // { id: '2026-12-18', ... }
const OLD_KEYCAP_KEY = 'bubble-keycap-secrets'; // 예전 키캡 기록 (이어서 세요)

export const SECRETS = [
  { id: 'keycap-friends', emoji: '🐰', name: '비밀 단짝 친구', where: '⌨️ 키캡 딸깍', hint: '토끼와 곰돌이 사이에 무엇이 있을까…' },
  { id: 'keycap-magic', emoji: '🫧', name: '방울방울 마법', where: '⌨️ 키캡 딸깍', hint: '방울이 반짝이며 외치면…' },
  { id: 'keycap-dessert', emoji: '🍧', name: '비밀 디저트', where: '⌨️ 키캡 딸깍', hint: '구름, 딸기, 복숭아를 차례로…' },
  { id: 'malang-shy', emoji: '💗', name: '부끄럼쟁이 말랑이', where: '🍡 말랑이', hint: '말랑이를 오래오래 꾹…' },
  { id: 'slang-medal', emoji: '🥇', name: '늘어나기 대회 1등', where: '🫠 슬랑이', hint: '슬랑이를 화면 끝까지…' },
  { id: 'wax-golden', emoji: '🌟', name: '전설의 황금 속공', where: '🔮 왁뿌볼', hint: '가장 두꺼운 공을 끝까지 깨 보면…' },
  { id: 'wrap-row', emoji: '💕', name: '뽁뽁 사랑해', where: '🫧 뽁뽁이', hint: '한 줄을 왼쪽부터 한 번에 쭉…' },
  { id: 'sand-shell', emoji: '🐚', name: '모래 속 조개 보물', where: '🏖️ 키네틱 샌드', hint: '여러 조각으로 자른 뒤 모두 부수면…' },
  { id: 'star-rabbit', emoji: '🌙', name: '달토끼의 선물', where: '🌌 별자리 방', hint: '별똥별을 여러 개 잡아 보면… 달님을 잘 보세요' },
  { id: 'pot-bee', emoji: '🐝', name: '꿀벌 친구', where: '🌱 화분 방', hint: '활짝 핀 꽃을 여러 번 톡톡…' },
  { id: 'fortune-hamster', emoji: '🐹', name: '쿠키 도둑 햄찌', where: '🥠 운세 방', hint: '다 먹은 쿠키 껍질을 여러 번 톡톡…' },
  { id: 'claw-chick', emoji: '🐥', name: '오락실 병아리 직원', where: '🧸 인형 뽑기 방', hint: '집게를 인형 나오는 구멍 위에서 내려 보면…' },
  { id: 'home-rainbow', emoji: '🌈', name: '무지개 방울', where: '🏠 첫 화면', hint: '떠다니는 비눗방울을 여러 번 톡톡…' },
  { id: 'shelf-mouse', emoji: '🐭', name: '책장 생쥐', where: '📚 앨범 책장', hint: '책장 빈 곳을 여러 번 톡톡…' },
];

function load() {
  let data = {};
  try { data = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { /* 처음 */ }
  // 키캡에서 예전에 찾은 암호도 그대로 이어서 세요
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEYCAP_KEY)) || [];
    let changed = false;
    for (const id of old) if (!data['keycap-' + id]) { data['keycap-' + id] = today(); changed = true; }
    if (changed) localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch { /* 없음 */ }
  return data;
}
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const isFound = (id) => !!load()[id];
export const foundCount = (prefix = '') => Object.keys(load()).filter((k) => k.startsWith(prefix) && SECRETS.some((s) => s.id === k)).length;

// 찾았어요! 처음이면 true를 돌려주고 알림을 띄워요
// 목록(SECRETS)에 아직 없는 id여도 기록은 꼭 남겨요.
// (Safari가 예전 목록 파일을 기억하고 있을 때도 비밀이 사라지지 않게. 새 목록이 오면 그때 도감에 보여요)
export function found(id) {
  if (!id) return false;
  const data = load();
  if (data[id]) return false;
  data[id] = today();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* 저장이 안 돼도 축하는 해요 */ }
  const n = Object.keys(data).filter((k) => SECRETS.some((s) => s.id === k)).length;
  const known = SECRETS.some((s) => s.id === id);
  setTimeout(() => toast(!known
    ? t('secret.toastNew', '🥚 비밀 발견!  🥚 도감에서 볼 수 있어요')
    : n === SECRETS.length
      ? t('secret.toastAll', '🏆 비밀 {n}개를 모두 찾았어요! 비밀 탐험가 배지 획득!', { n })
      : t('secret.toast', '🥚 비밀 발견! ({n}/{total})  🥚 도감에서 볼 수 있어요', { n, total: SECRETS.length })), 900);
  document.dispatchEvent(new CustomEvent('secret-found', { detail: { id, count: n } }));
  return true;
}

// 장난감 무대 위 축하 효과: 가운데 글씨 + 이모지가 퐁퐁 (2.6초)
export function celebrate(stage, { text, emojis = ['✨'], count = 14 }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.querySelector(':scope > .egg-pop')?.remove();
  const box = document.createElement('div');
  box.className = 'egg-pop';
  box.setAttribute('role', 'status');
  box.innerHTML = '<span class="egg-text"></span>';
  box.firstChild.textContent = text;
  if (!reduce) {
    for (let i = 0; i < count; i++) {
      const e = document.createElement('span');
      e.className = 'egg-float';
      e.textContent = emojis[i % emojis.length];
      e.style.left = 8 + Math.random() * 84 + '%';
      e.style.animationDelay = Math.random() * 0.6 + 's';
      e.style.fontSize = 1.1 + Math.random() * 1.2 + 'rem';
      box.append(e);
    }
  }
  stage.append(box);
  setTimeout(() => box.remove(), 2800);
}

// ---------- 🥚 비밀 도감 창 ----------
let dex = null;
export function openDex() {
  if (!dex) {
    dex = document.createElement('dialog');
    dex.className = 'soft-dialog dex-dialog';
    dex.id = 'dexDialog';
    dex.innerHTML = `
      <h3><span class="dex-title"></span> <span class="dex-count"></span></h3>
      <p class="dex-badge" hidden></p>
      <ul class="dex-list"></ul>
      <div class="cam-row dialog-buttons"><button type="button" class="btn btn-pink" data-act="close"></button></div>`;
    dex.querySelector('.dex-title').textContent = t('dex.title', '🥚 비밀 도감');
    dex.querySelector('.dex-badge').textContent = t('dex.badge', '🏆 비밀 탐험가 배지! 공방의 비밀을 모두 찾았어요');
    dex.querySelector('[data-act=close]').textContent = t('common.close', '닫기');
    document.body.append(dex);
    dex.querySelector('[data-act=close]').addEventListener('click', () => dex.close());
  }
  const data = load();
  const n = SECRETS.filter((s) => data[s.id]).length;
  dex.querySelector('.dex-count').textContent = `${n}/${SECRETS.length}`;
  dex.querySelector('.dex-badge').hidden = n < SECRETS.length;
  const list = dex.querySelector('.dex-list');
  list.innerHTML = '';
  for (const s of SECRETS) {
    const li = document.createElement('li');
    const got = data[s.id];
    li.className = 'dex-item' + (got ? ' got' : '');
    li.innerHTML = `<span class="dex-emoji">${got ? s.emoji : '❓'}</span>
      <span class="dex-body"><b></b><small></small></span>`;
    li.querySelector('b').textContent = got ? sName(s) : t('dex.hidden', '어딘가에 숨어 있어요…');
    li.querySelector('small').textContent = got
      ? t('dex.found', '{where} · {date} 발견', { where: sWhere(s), date: got.replaceAll('-', '. ') })
      : t('dex.hint', '{where} · 힌트: {hint}', { where: sWhere(s), hint: sHint(s) });
    list.append(li);
  }
  dex.showModal();
}
