// =============================================================
// 🫧 방울방울 공방의 방 목록
//
// 새 방을 추가하려면:
//   1) 아래 ROOMS에 방 하나를 더 적어요.
//      status: 'open'(들어갈 수 있음) | 'soon'(곧 열려요)
//   2) app.js의 ROOM_ENTRANCES에 "그 방에 들어가면 할 일"을 적어요.
//   3) 그 방 화면(section)을 index.html에 만들고, 화면 이름을 views에 적어요.
// 공방 홈의 방 카드와 위쪽 메뉴의 방 이름표는 이 목록을 보고 자동으로 만들어져요.
// =============================================================

import { $, toast } from './util.js';

export const ROOMS = [
  {
    id: 'album',
    emoji: '📚',
    name: '방울방울 앨범',
    desc: '사진을 찍고 꾸며서 나무 책장에 꽂아 두는 추억 사진책',
    color: '#ffd6e0',
    status: 'open',
    views: ['shelf', 'book', 'editor'], // 이 방에 속한 화면들
    art: `
      <div class="mini-case">
        <div class="mini-row">
          <span class="mini-book" style="--c:#ffd6e0;--band:#ff8fa3;--w:30px;--h:92px"></span>
          <span class="mini-book" style="--c:#c9f2e0;--band:#7aa7ff;--w:40px;--h:100px"></span>
          <span class="mini-book" style="--c:#fff3b8;--band:#6b5a6e;--w:26px;--h:86px"></span>
          <span class="mini-book" style="--c:#e5dcff;--band:#ff8fa3;--w:36px;--h:96px"></span>
          <span class="mini-slot"></span>
        </div>
        <div class="mini-board"></div>
      </div>`,
  },
  {
    id: 'asmr',
    emoji: '🎧',
    name: 'ASMR 게임',
    desc: '꾹꾹 누르고 쭉 늘리고 바삭 깨는, 손끝으로 노는 소리 장난감',
    color: '#e5dcff',
    status: 'open',
    views: ['asmr', 'toy'],
    art: `
      <div class="art-asmr">
        <span class="art-mochi"><span class="mochi-face">• ᴗ •</span></span>
        <span class="art-note n1">♪</span><span class="art-note n2">♫</span><span class="art-note n3">♪</span>
        <span class="art-phones">🎧</span>
      </div>`,
  },
  {
    id: 'stars',
    emoji: '🌌',
    name: '별자리 방',
    desc: '반짝이는 별을 톡톡 이어서 나만의 별자리를 만드는 밤하늘',
    color: '#c9d4ff',
    status: 'open',
    views: ['stars'],
    art: `
      <div class="art-stars">
        <svg viewBox="0 0 160 120" aria-hidden="true">
          <polyline points="22,78 50,52 84,62 112,34 140,48" fill="none" stroke="#fff3b8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
          <g fill="#fff">
            <circle cx="22" cy="78" r="4"/><circle cx="50" cy="52" r="5"/><circle cx="84" cy="62" r="4"/>
            <circle cx="112" cy="34" r="5.5"/><circle cx="140" cy="48" r="4"/>
            <circle cx="36" cy="22" r="1.6"/><circle cx="70" cy="100" r="1.8"/><circle cx="128" cy="92" r="1.5"/><circle cx="98" cy="14" r="1.4"/>
          </g>
        </svg>
        <span class="art-moon">🌙</span>
      </div>`,
  },
];

export const roomOf = (viewName) => ROOMS.find((r) => r.views.includes(viewName)) || null;

// 공방 홈에 방 카드(문 모양) 그리기
export function renderRooms(onEnter) {
  const list = $('roomList');
  list.innerHTML = '';
  for (const room of ROOMS) {
    const soon = room.status !== 'open';
    const door = document.createElement('button');
    door.className = 'room-door' + (soon ? ' soon' : '');
    door.style.setProperty('--room', room.color);
    door.dataset.room = room.id;
    if (soon) door.setAttribute('aria-disabled', 'true');
    door.innerHTML = `
      <span class="door-arch"><span class="door-art">${room.art}</span></span>
      <span class="room-name"></span>
      <span class="room-desc"></span>
      <span class="room-enter">${soon ? '🔒 준비 중' : '들어가기 ➜'}</span>
      ${soon ? '<span class="room-ribbon">곧 열려요</span>' : ''}`;
    door.querySelector('.room-name').textContent = `${room.emoji} ${room.name}`;
    door.querySelector('.room-desc').textContent = room.desc;
    door.addEventListener('click', () => {
      if (soon) toast(`${room.emoji} ${room.name} 방은 곧 열려요! 조금만 기다려 주세요`);
      else onEnter(room.id);
    });
    list.append(door);
  }
}
