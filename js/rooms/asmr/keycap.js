// =============================================================
// ⌨️ 키캡 딸깍
// - 파스텔 키캡 3줄 × 5개. 진짜 버튼이라 Tab 키와 화면 읽어 주기로도 쓸 수 있어요
// - 누르면 키캡이 쑥 내려가고 "딸깍", 떼면 톡 올라오며 작게 "딸깍"
// - 소리 고르기: 🔵 딸깍(경쾌) / 🟤 도각(묵직) / ⚪ 톡톡(조용)
// - 진짜 키보드 Q W E R T / A S D F G / Z X C V B 를 누르면 같은 자리 키캡이 눌려요
// - 여러 손가락으로 동시에 눌러도 따로따로 눌려요
// =============================================================

import { keyClick } from './sound.js';

const SOUND_KEY = 'bubble-keycap-sound';
const SOUNDS = [
  { id: 'clicky', label: '🔵 딸깍', desc: '경쾌' },
  { id: 'thock', label: '🟤 도각', desc: '묵직' },
  { id: 'silent', label: '⚪ 톡톡', desc: '조용' },
];
// 키캡 위 그림 (3줄 × 5개)
const LEGENDS = [
  ['🫧', '★', 'ㅋ', '♥', '🍓'],
  ['✿', 'ㅎ', '🐰', '☁️', '♪'],
  ['🍑', 'ㅇㅇ', '✨', '🐻', '!'],
];
// 진짜 키보드 자리 (e.code를 써서 한글 입력 상태여도 같은 자리면 돼요)
const CODES = [
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB'],
];

export function mount(stage, { color }) {
  let sound = localStorage.getItem(SOUND_KEY);
  if (!SOUNDS.some((s) => s.id === sound)) sound = SOUNDS[0].id;

  const root = document.createElement('div');
  root.className = 'kc-root';
  root.innerHTML = `
    <div class="kc-sounds" role="radiogroup" aria-label="소리 고르기">
      ${SOUNDS.map((s) => `<button type="button" class="kc-sound" role="radio" data-sound="${s.id}" title="${s.desc}">${s.label}</button>`).join('')}
    </div>
    <div class="kc-board" role="group" aria-label="키캡 키보드"></div>
    <p class="kc-tip">⌨️ 진짜 키보드 Q W E R T / A S D F G / Z X C V B 도 돼요</p>`;
  stage.append(root);
  const board = root.querySelector('.kc-board');
  board.style.setProperty('--kc', color);

  // 키캡 만들기
  const keys = []; // { el, code, sources:Set }
  LEGENDS.forEach((row, r) => row.forEach((legend, c) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'kc-key' + ((r + c) % 4 === 3 ? ' accent' : '');
    const letter = CODES[r][c].slice(3);
    el.innerHTML = `<span class="kc-top"><span class="kc-legend">${legend}</span><span class="kc-letter">${letter}</span></span>`;
    el.setAttribute('aria-label', `${legend} 키캡 (${letter})`);
    const key = { el, code: CODES[r][c], sources: new Set() };
    el._key = key;
    keys.push(key);
    board.append(el);
  }));
  const byCode = new Map(keys.map((k) => [k.code, k]));

  function setSound(id) {
    sound = id;
    localStorage.setItem(SOUND_KEY, id);
    root.querySelectorAll('.kc-sound').forEach((b) => {
      const on = b.dataset.sound === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
  }
  setSound(sound);
  root.querySelector('.kc-sounds').addEventListener('click', (e) => {
    const b = e.target.closest('.kc-sound');
    if (b) { setSound(b.dataset.sound); keyClick(b.dataset.sound, 'down'); }
  });

  // 누르기/떼기: 손가락·마우스·자판 어느 것이든 "누르는 중인 것"을 모아 둬요.
  // 하나라도 누르고 있으면 내려가 있고, 다 떼면 올라와요.
  function press(key, source) {
    const was = key.sources.size;
    key.sources.add(source);
    if (!was) {
      key.el.classList.add('down');
      keyClick(sound, 'down');
      navigator.vibrate?.(6);
    }
  }
  function release(key, source) {
    if (!key.sources.delete(source)) return;
    if (!key.sources.size) {
      key.el.classList.remove('down');
      keyClick(sound, 'up');
    }
  }

  // 손가락 / 마우스 (여러 손가락 OK)
  const fingers = new Map(); // pointerId → key
  board.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.kc-key');
    if (!el) return;
    e.preventDefault(); // 길게 눌러도 글자 선택/메뉴가 안 뜨게
    el.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, el._key);
    press(el._key, 'p' + e.pointerId);
  });
  const lift = (e) => {
    const key = fingers.get(e.pointerId);
    if (!key) return;
    fingers.delete(e.pointerId);
    release(key, 'p' + e.pointerId);
  };
  board.addEventListener('pointerup', lift);
  board.addEventListener('pointercancel', lift);
  board.addEventListener('contextmenu', (e) => e.preventDefault());

  // Tab으로 고른 뒤 Enter/Space로 누를 때 (마우스 클릭은 위에서 이미 처리해요)
  board.addEventListener('click', (e) => {
    const el = e.target.closest('.kc-key');
    if (!el || e.detail !== 0) return;
    press(el._key, 'focus');
    setTimeout(() => release(el._key, 'focus'), 90);
  });

  // 진짜 키보드
  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  function onKeyDown(e) {
    const key = byCode.get(e.code);
    if (!key || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (typing(e.target) || document.querySelector('dialog[open]')) return; // 글 쓰는 중이면 그대로
    e.preventDefault();
    press(key, 'k' + e.code);
  }
  function onKeyUp(e) {
    const key = byCode.get(e.code);
    if (key) release(key, 'k' + e.code);
  }
  // 창을 벗어나면 눌린 키를 모두 올려요 (키가 눌린 채로 멈추지 않게)
  function releaseAll() { keys.forEach((k) => [...k.sources].forEach((s) => release(k, s))); fingers.clear(); }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAll);

  return {
    setColor(c) { board.style.setProperty('--kc', c); },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      root.remove();
    },
  };
}
