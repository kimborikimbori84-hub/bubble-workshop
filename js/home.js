// 🫧 공방 홈페이지: 방 카드, 스티커 그림 채우기, 비눗방울 만들기

import { getStickerSVG } from './stickers.js';
import { $ } from './util.js';
import { renderRooms } from './rooms.js';
import { found, openDex } from './secrets.js';

const BUBBLE_COUNT = 14;

export function initHome({ onEnter }) {
  renderRooms(onEnter);

  // data-sticker="heart" 같은 자리에 스티커 그림 넣기
  document.querySelectorAll('#view-home [data-sticker]').forEach((el) => {
    el.innerHTML = getStickerSVG(el.dataset.sticker);
  });

  // 비눗방울: 크기, 위치, 속도를 조금씩 다르게
  const box = $('bubbles');
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const b = document.createElement('span');
    b.className = 'bubble';
    const size = 18 + Math.random() * 46;           // 18 ~ 64px
    b.style.setProperty('--size', size + 'px');
    b.style.setProperty('--x', Math.random() * 100 + '%');
    b.style.setProperty('--y', 8 + Math.random() * 80 + '%');  // 움직임 줄이기일 때 머무는 자리
    b.style.setProperty('--dur', 14 + Math.random() * 14 + 's');
    b.style.setProperty('--delay', -Math.random() * 28 + 's'); // 처음부터 화면 곳곳에 떠 있게
    b.style.setProperty('--sway', (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 20) + 'px');
    box.append(b);
  }

  // 🥚 비밀: 떠다니는 비눗방울을 10번 톡톡 → 무지개 방울
  let taps = 0;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.bubble');
    if (!b) return;
    b.classList.remove('popped'); void b.offsetWidth; b.classList.add('popped');
    taps++;
    if (taps >= 10) { taps = 0; rainbowBubbles(box); found('home-rainbow'); }
  });

  // 🥚 비밀 도감 버튼
  $('dexBtn').addEventListener('click', () => openDex());
}

function rainbowBubbles(box) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = ['#ffc8d6', '#ffd9c2', '#fff0a8', '#bff0dc', '#cfe6ff', '#dccfff'];
  for (let i = 0; i < (reduce ? 6 : 24); i++) {
    const r = document.createElement('span');
    r.className = 'rainbow-bubble';
    r.style.setProperty('--c', colors[i % colors.length]);
    r.style.setProperty('--size', 24 + Math.random() * 50 + 'px');
    r.style.left = Math.random() * 100 + '%';
    r.style.animationDelay = Math.random() * 0.8 + 's';
    box.append(r);
    r.addEventListener('animationend', () => r.remove());
  }
}
