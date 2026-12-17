// 🫧 공방 홈페이지: 방 카드, 스티커 그림 채우기, 비눗방울 만들기

import { getStickerSVG } from './stickers.js';
import { $ } from './util.js';
import { renderRooms } from './rooms.js';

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
}
