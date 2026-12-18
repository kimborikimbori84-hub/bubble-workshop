// =============================================================
// ❓ 어떻게 놀아요? — 방(장난감)마다 짧은 놀이 방법 창
//
// - 설명 글은 방 목록(rooms.js)과 장난감 목록(asmr-room.js)의 howto 줄에 있어요.
//   howto: [{ icon: '👆', text: '...' }, ...]  (2~4줄)
//   새 방도 howto 줄만 적으면 ❓ 버튼이 저절로 생겨요. 없으면 버튼이 숨어요.
// - 처음 들어간 곳에서는 한 번만 저절로 열려요. (본 기록: localStorage)
// - ⚠️ 이스터에그(비밀) 내용은 여기에 절대 쓰지 않아요!
// =============================================================

import { $ } from './util.js';
import { t } from './i18n.js';

const SEEN_KEY = 'bubble-howto-seen'; // ['album', 'toy-malang', ...]
let current = null;   // { key, title, lines }
let dlg = null;
let autoTimer = 0;

function seen() {
  try { const a = JSON.parse(localStorage.getItem(SEEN_KEY)); return Array.isArray(a) ? a : []; } catch { return []; }
}
function markSeen(key) {
  const a = seen();
  if (a.includes(key)) return;
  a.push(key);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(a)); } catch { /* 못 적어도 괜찮아요 */ }
}

function build() {
  dlg = document.createElement('dialog');
  dlg.className = 'soft-dialog howto-dialog';
  dlg.id = 'howtoDialog';
  dlg.setAttribute('aria-labelledby', 'howtoTitle');
  dlg.innerHTML = `
    <h3 id="howtoTitle"></h3>
    <ul class="howto-list"></ul>
    <div class="cam-row dialog-buttons"><button type="button" class="btn btn-pink" data-act="close"></button></div>`;
  dlg.querySelector('[data-act=close]').textContent = t('howto.ok', '알겠어요! 놀러 가기 ✨');
  dlg.querySelector('[data-act=close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // 바깥 누르면 닫기
  document.body.append(dlg);
}

export function openHowto() {
  if (!current) return;
  if (!dlg) build();
  dlg.querySelector('#howtoTitle').textContent = t('howto.title', '❓ {name} — 어떻게 놀아요?', { name: current.title });
  const list = dlg.querySelector('.howto-list');
  list.innerHTML = '';
  for (const [i, { icon, text: ko }] of current.lines.entries()) {
    const text = t(`howto.${current.key}.${i}`, ko);
    const li = document.createElement('li');
    li.innerHTML = '<span class="howto-icon" aria-hidden="true"></span><span class="howto-text"></span>';
    li.firstChild.textContent = icon;
    li.lastChild.textContent = text;
    list.append(li);
  }
  markSeen(current.key);
  if (!dlg.open) dlg.showModal();
}

// 지금 있는 곳의 설명을 정해요 (없으면 null → ❓ 버튼 숨김)
// key: 본 기록 이름표, title: 창 제목, lines: howto 줄들
export function setHowto(entry) {
  clearTimeout(autoTimer);
  current = entry && entry.lines?.length ? entry : null;
  const btn = $('howtoBtn');
  if (btn) btn.hidden = !current;
  if (dlg?.open) dlg.close();
  // 처음 온 곳이면 화면이 다 그려진 다음 한 번 저절로 열어요
  if (current && !seen().includes(current.key)) {
    const key = current.key;
    autoTimer = setTimeout(() => {
      if (current?.key === key && !document.querySelector('dialog[open]')) openHowto();
    }, 450);
  }
}

export function initHowto() {
  $('howtoBtn')?.addEventListener('click', openHowto);
}
