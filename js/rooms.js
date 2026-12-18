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
  {
    id: 'pot',
    emoji: '🌱',
    name: '화분 방',
    desc: '씨앗을 심고 하루에 한 번 물을 주며 꽃을 피우는 작은 정원',
    color: '#c9f2e0',
    status: 'open',
    views: ['pot'],
    art: `
      <div class="art-pot">
        <svg viewBox="0 0 120 130" aria-hidden="true">
          <path d="M60 78 C60 62 60 50 60 36" stroke="#7bbf8e" stroke-width="5" stroke-linecap="round"/>
          <path d="M60 64 C46 64 38 56 36 46 C48 46 58 52 60 64Z" fill="#b5ead7" stroke="#5b4b5a" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M60 58 C74 58 82 50 84 40 C72 40 62 46 60 58Z" fill="#b5ead7" stroke="#5b4b5a" stroke-width="2.5" stroke-linejoin="round"/>
          <g fill="#ffb3c7" stroke="#5b4b5a" stroke-width="2.5" stroke-linejoin="round"><path d="M45 22 C44 36 52 40 60 40 C68 40 76 36 75 22 L68 28 L60 16 L52 28Z"/></g>
          <path d="M30 78 H90 L84 120 Q83 126 77 126 H43 Q37 126 36 120Z" fill="#ffc9a8" stroke="#5b4b5a" stroke-width="3" stroke-linejoin="round"/>
          <rect x="26" y="72" width="68" height="14" rx="7" fill="#ffb38f" stroke="#5b4b5a" stroke-width="3"/>
          <circle cx="52" cy="102" r="2.6" fill="#5b4b5a"/><circle cx="68" cy="102" r="2.6" fill="#5b4b5a"/>
          <path d="M56 107 q4 4 8 0" fill="none" stroke="#5b4b5a" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="45" cy="108" r="3.5" fill="#ff8fab" opacity=".5"/><circle cx="75" cy="108" r="3.5" fill="#ff8fab" opacity=".5"/>
        </svg>
        <span class="art-drop d1">💧</span><span class="art-drop d2">💧</span>
      </div>`,
  },
  {
    id: 'fortune',
    emoji: '🔮',
    name: '오늘의 운세 방',
    desc: '포춘 쿠키를 톡 깨면 나오는, 기분 좋은 오늘의 운세',
    color: '#ffe0cc',
    status: 'open',
    views: ['fortune'],
    art: `
      <div class="art-fortune">
        <svg viewBox="0 0 140 110" aria-hidden="true">
          <path d="M16 70 C14 36 46 18 70 34 C94 18 126 36 124 70 C108 58 88 56 70 72 C52 56 32 58 16 70Z" fill="#ffd9a0" stroke="#5b4b5a" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M70 34 C66 48 66 60 70 72" fill="none" stroke="#e8b46f" stroke-width="3" stroke-linecap="round"/>
          <rect x="58" y="62" width="58" height="16" rx="3" fill="#fff" stroke="#5b4b5a" stroke-width="2.5" transform="rotate(12 87 70)"/>
          <circle cx="50" cy="50" r="2.6" fill="#5b4b5a"/><circle cx="64" cy="50" r="2.6" fill="#5b4b5a"/>
          <path d="M53 56 q4 4 8 0" fill="none" stroke="#5b4b5a" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
        <span class="art-spark s1">✨</span><span class="art-spark s2">⭐</span>
      </div>`,
  },
  {
    id: 'claw',
    emoji: '🧸',
    name: '인형 뽑기 방',
    desc: '집게를 옮기고 톡! 두근두근 귀여운 인형을 뽑아 선반에 모아요',
    color: '#ffd6e0',
    status: 'open',
    views: ['claw'],
    art: `
      <div class="art-claw">
        <svg viewBox="0 0 120 140" aria-hidden="true">
          <rect x="10" y="8" width="100" height="124" rx="16" fill="#ffb3c7" stroke="#5b4b5a" stroke-width="3.5"/>
          <rect x="20" y="26" width="80" height="70" rx="8" fill="#e8f6ff" stroke="#5b4b5a" stroke-width="3"/>
          <path d="M60 26 V48" stroke="#5b4b5a" stroke-width="3"/>
          <path d="M52 48 h16 M52 48 l-5 10 M68 48 l5 10" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round" fill="none"/>
          <circle cx="38" cy="84" r="10" fill="#e8c7a8" stroke="#5b4b5a" stroke-width="2.5"/>
          <circle cx="62" cy="86" r="10" fill="#fff" stroke="#5b4b5a" stroke-width="2.5"/>
          <circle cx="84" cy="83" r="10" fill="#ffe58f" stroke="#5b4b5a" stroke-width="2.5"/>
          <rect x="22" y="104" width="26" height="18" rx="5" fill="#5b4b5a" opacity=".7"/>
          <circle cx="76" cy="113" r="8" fill="#fff3b8" stroke="#5b4b5a" stroke-width="2.5"/>
          <g fill="#fff3b8"><circle cx="20" cy="16" r="3"/><circle cx="40" cy="16" r="3"/><circle cx="60" cy="16" r="3"/><circle cx="80" cy="16" r="3"/><circle cx="100" cy="16" r="3"/></g>
        </svg>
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
