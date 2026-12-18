// =============================================================
// 📮 버그 우편함
// - 화면 구석 📮 버튼 → 편지지 창 → 편지 보내기
// - 보내는 주소는 아래 BUG_MAIL_URL 한 곳에만 있어요.
//   다른 서비스로 바꾸려면 BUG_MAIL_URL 과 sendLetter() 만 고치면 돼요.
// - 사진이나 앨범 내용은 절대 보내지 않아요.
// =============================================================

import { toast } from './util.js';
import { t, lang } from './i18n.js';

export const BUG_MAIL_URL = 'https://formspree.io/f/xeakzdll';

const DRAFT_KEY = 'bubble-bug-draft'; // 못 보낸 편지 잠깐 보관
// 값(한국어)은 편지에 그대로 가고, 화면에는 지금 언어 이름표가 보여요
const PLACE_KEYS = { '앨범': 'album', '말랑이': 'malang', '슬랑이': 'slang', '왁뿌볼': 'wax', '뽁뽁이': 'bubblewrap', '키캡': 'keycap', '키네틱 샌드': 'sand', '별자리 방': 'stars', '화분 방': 'pot', '운세 방': 'fortune', '인형 뽑기 방': 'claw', '기타': 'etc' };
const placeLabel = (p) => t(`bug.place.${PLACE_KEYS[p] || 'etc'}`, p);
// 장난감 id → 편지의 "어디서"
const TOY_PLACES = { malang: '말랑이', slang: '슬랑이', wax: '왁뿌볼', bubblewrap: '뽁뽁이', keycap: '키캡', sand: '키네틱 샌드' };
const PLACES = ['앨범', '말랑이', '슬랑이', '왁뿌볼', '뽁뽁이', '키캡', '키네틱 샌드', '별자리 방', '화분 방', '운세 방', '인형 뽑기 방', '기타'];

// 화면 이름 → 사람이 읽는 이름
const VIEW_NAMES = {
  home: '공방 첫 화면', shelf: '앨범 책장', book: '앨범 보기', editor: '사진 꾸미기',
  asmr: '장난감 고르기', toy: '장난감 놀이',
};

// 실제로 보내는 곳 (서비스를 바꾸면 여기만)
async function sendLetter(letter) {
  const res = await fetch(BUG_MAIL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(letter),
  });
  if (!res.ok) throw new Error('send failed ' + res.status);
}

export function initBugMail() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bug-mail-btn';
  btn.id = 'bugMailBtn';
  btn.title = t('bug.title', '버그 우편함');
  btn.setAttribute('aria-label', t('bug.label', '버그 우편함: 이상한 점 알려 주기'));
  btn.innerHTML = '<span>📮</span>';

  const dlg = document.createElement('dialog');
  dlg.className = 'soft-dialog letter-dialog';
  dlg.id = 'bugMailDialog';
  dlg.innerHTML = `
    <span class="letter-stamp" aria-hidden="true">🫧</span>
    <h3>${t('bug.heading', '📮 버그 우편함')}</h3>
    <form class="letter-form" novalidate>
      <span class="field-label">${t('bug.where', '어디서 생겼어?')}</span>
      <div class="letter-places" role="radiogroup" aria-label="${t('bug.where', '어디서 생겼어?')}">
        ${PLACES.map((p) => `<label class="letter-place"><input type="radio" name="place" value="${p}"><span>${placeLabel(p)}</span></label>`).join('')}
      </div>
      <label class="field-label" for="bugText">${t('bug.what', '무슨 일이 있었어?')} <b class="need">${t('bug.need', '꼭 써 줘')}</b></label>
      <textarea id="bugText" class="input letter-text" rows="5" maxlength="3000" placeholder="${t('bug.placeholder', '예) 슬랑이를 늘리다가 화면이 멈췄어요')}"></textarea>
      <label class="field-label" for="bugEmail">${t('bug.email', '답장 받을 이메일')} <small>${t('bug.optional', '(안 써도 돼)')}</small></label>
      <input id="bugEmail" class="input" type="email" autocomplete="email" placeholder="you@example.com">
      <p class="letter-error" role="alert" hidden></p>
      <p class="letter-note">${t('bug.note', '✉️ 같이 가는 정보: 지금 화면, 기기·브라우저, 화면 크기, 보낸 시각 (사진·앨범 내용은 안 가요)')}</p>
      <div class="cam-row dialog-buttons">
        <button type="button" class="btn" data-act="cancel">${t('common.close', '닫기')}</button>
        <button type="submit" class="btn btn-pink" data-act="send">${t('bug.send', '💌 보내기')}</button>
      </div>
    </form>`;
  document.body.append(btn, dlg);

  const form = dlg.querySelector('form');
  const text = dlg.querySelector('#bugText');
  const email = dlg.querySelector('#bugEmail');
  const error = dlg.querySelector('.letter-error');
  const sendBtn = dlg.querySelector('[data-act=send]');
  let sending = false;

  const place = () => form.querySelector('input[name=place]:checked')?.value || '기타';
  const saveDraft = () => localStorage.setItem(DRAFT_KEY, JSON.stringify({ place: place(), text: text.value, email: email.value }));
  const showError = (msg) => { error.textContent = msg; error.hidden = !msg; };

  btn.addEventListener('click', () => {
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch { /* 없음 */ }
    const guess = draft?.place || guessPlace();
    form.querySelectorAll('input[name=place]').forEach((r) => { r.checked = r.value === guess; });
    if (draft) { text.value = draft.text || ''; email.value = draft.email || ''; }
    showError('');
    sendBtn.textContent = t('bug.send', '💌 보내기');
    dlg.showModal();
    text.focus();
  });

  form.addEventListener('input', saveDraft);
  dlg.querySelector('[data-act=cancel]').addEventListener('click', () => dlg.close());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return; // 두 번 눌러도 한 번만
    if (!text.value.trim()) { showError(t('bug.errEmpty', '어떤 일이 있었는지 적어 줘!')); text.focus(); return; }
    if (email.value && !email.checkValidity()) { showError(t('bug.errEmail', '이메일 모양이 조금 이상해요. 다시 봐 줄래요?')); email.focus(); return; }
    saveDraft();
    sending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = t('bug.sending', '✉️ 보내는 중…');
    showError('');
    const letter = {
      place: place(),
      message: text.value.trim(),
      ...(email.value ? { email: email.value } : {}),
      _subject: `📮 방울방울 공방 버그 편지 (${place()})`,
      ...context(),
    };
    try {
      await sendLetter(letter);
      localStorage.removeItem(DRAFT_KEY);
      text.value = ''; email.value = '';
      dlg.close();
      toast(t('bug.sent', '편지 잘 받았어! 고마워 🫧'));
      btn.classList.remove('wiggle'); void btn.offsetWidth; btn.classList.add('wiggle');
    } catch {
      showError(t('bug.errSend', '앗, 편지가 못 갔어요 😢 인터넷을 확인하고 다시 보내 줘. 쓴 글은 그대로 있어요.'));
      sendBtn.textContent = t('bug.resend', '🔁 다시 보내기');
    } finally {
      sending = false;
      sendBtn.disabled = false;
    }
  });
  btn.addEventListener('animationend', () => btn.classList.remove('wiggle'));
}

// 지금 보이는 화면
function currentView() {
  const v = [...document.querySelectorAll('main > .view')].find((x) => !x.hidden);
  return v ? v.id.replace('view-', '') : '';
}

function guessPlace() {
  const v = currentView();
  if (['shelf', 'book', 'editor'].includes(v)) return '앨범';
  if (v === 'stars') return '별자리 방';
  if (v === 'pot') return '화분 방';
  if (v === 'fortune') return '운세 방';
  if (v === 'claw') return '인형 뽑기 방';
  if (v === 'toy') return TOY_PLACES[document.getElementById('view-toy')?.dataset.toy] || '기타';
  return '기타';
}

// 자동으로 붙는 정보
function context() {
  const v = currentView();
  let screen = VIEW_NAMES[v] || v;
  if (v === 'toy') screen += ` (${TOY_PLACES[document.getElementById('view-toy')?.dataset.toy] || '?'})`;
  return {
    screen,
    device: describeDevice(),
    screenSize: `${innerWidth}×${innerHeight} (x${devicePixelRatio})`,
    sentAt: new Date().toLocaleString('ko-KR'),
    userAgent: navigator.userAgent,
    language: lang,
  };
}

function describeDevice() {
  const ua = navigator.userAgent;
  const device = /iPhone/.test(ua) ? '아이폰' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? '아이패드'
    : /Android/.test(ua) ? '안드로이드' : /Mac/.test(ua) ? '맥' : /Windows/.test(ua) ? '윈도우' : '기타';
  const browser = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /CriOS|Chrome\//.test(ua) ? 'Chrome'
    : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '기타';
  return `${device} · ${browser}`;
}
