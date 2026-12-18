// =============================================================
// 🎧 ASMR 게임 방: 장난감 고르기 + 장난감 놀이 화면
//
// 새 장난감을 추가하려면:
//   1) 장난감 파일(예: slang.js)을 만들어요. 그 파일은
//      mount(무대, { color }) → { setColor(c), destroy() } 를 돌려주면 돼요.
//   2) 아래 TOYS에서 그 장난감의 status를 'open'으로, load를 적어요.
//   3) howto 줄에 "어떻게 놀아요?" 설명을 2~4줄 적어요. (비밀은 쓰지 않기!)
// =============================================================

import { $, toast } from '../../util.js';
import { setHowto } from '../../howto.js';
import { t } from '../../i18n.js';

// 장난감 이름 (지금 언어로)
export const toyName = (toy) => t(`toy.${toy.id}.name`, toy.name);

export const TOYS = [
  {
    id: 'malang', emoji: '🍡', name: '말랑이', color: '#ffd6e0', status: 'open',
    desc: '꾹 누르면 푸슉, 꽉 누르면 뿌직! 손을 떼면 천천히 부풀어요',
    hint: '👆 말랑이를 꾹 눌러 보세요. 끝까지 꽉 누르고 있으면 "뿌직"! 두 손가락으로 눌러도 돼요.',
    howto: [
      { icon: '👆', text: '말랑이를 꾹 누르면 쏙 들어가요' },
      { icon: '💥', text: '끝까지 꽉 누르고 있으면 "뿌직!"' },
      { icon: '🫧', text: '손을 떼면 천천히 부풀어 올라요' },
      { icon: '✌️', text: '📱 두 손가락으로 같이 눌러도 돼요' },
    ],
    load: () => import('./malang.js'),
  },
  {
    id: 'slang', emoji: '🫠', name: '슬랑이', color: '#c9f2e0', status: 'open',
    desc: '잡아서 쭉 늘리고 주물주물, 쫀득쫀득한 슬라임',
    hint: '👆 슬랑이를 잡고 쭉 끌어 보세요. 움직이지 않고 꾹꾹 누르면 주무르기! 공기방울이 "뽀각" 터져요. 두 손가락으로 양쪽을 벌려도 돼요.',
    howto: [
      { icon: '👉', text: '슬랑이를 잡고 쭉 끌면 쭈욱 늘어나요' },
      { icon: '👆', text: '움직이지 않고 꾹꾹 누르면 주물주물, 공기방울이 "뽀각"' },
      { icon: '✌️', text: '📱 두 손가락으로 양쪽을 잡고 벌려도 돼요' },
    ],
    load: () => import('./slang.js'),
  },
  {
    id: 'wax', emoji: '🔮', name: '왁뿌볼', color: '#fff3b8', status: 'open',
    desc: '바삭바삭 깨면 다음 색이 나오고, 마지막엔 말랑한 속공!',
    hint: '👆 공을 톡톡 눌러 금을 내 보세요. 금이 많이 간 조각은 저절로 떨어지고, 금 간 조각을 잡고 끌면 떼어 낼 수도 있어요. 다 깨면 🔁 새 공 만들기!',
    howto: [
      { icon: '👆', text: '공을 톡톡 누르면 쩍쩍 금이 가요' },
      { icon: '🧩', text: '금이 많이 간 조각은 저절로 떨어지고, 금 간 조각을 잡고 끌면 떼어 낼 수 있어요' },
      { icon: '🔁', text: '다 깨면 "새 공 만들기"에서 겹마다 색을 골라요' },
    ],
    load: () => import('./wax.js'),
    colorRow: false, // 색은 '새 공 만들기' 창에서 겹마다 골라요
  },
  {
    id: 'bubblewrap', emoji: '🫧', name: '뽁뽁이', color: '#dff3ff', status: 'open',
    desc: '톡 누르면 뽁! 쭉 문지르면 뽁뽁뽁, 단단한 방울은 꾹!',
    hint: '👆 방울을 톡 눌러 터뜨려 보세요. 손가락으로 쭉 문지르면 연달아 터져요. 조금 진한 단단한 방울은 꾹 누르고 있으면 "빠악!"',
    howto: [
      { icon: '👆', text: '방울을 톡 누르면 뽁!' },
      { icon: '👉', text: '쭉 문지르면 뽁뽁뽁 연달아 터져요 (🖱️ 누른 채로 끌기)' },
      { icon: '💪', text: '조금 진한 단단한 방울은 0.5초 꾹 누르고 있으면 "빠악!"' },
    ],
    load: () => import('./bubblewrap.js'),
  },
  {
    id: 'keycap', emoji: '⌨️', name: '키캡 딸깍', color: '#e4dbff', status: 'open',
    desc: '딸깍딸깍 누르는 맛! 소리를 골라 키캡을 눌러 봐요',
    hint: '👆 키캡을 눌러 보세요. 여러 손가락으로 동시에 눌러도 돼요. 위에서 소리(딸깍·도각·톡톡)를 고를 수 있고, 진짜 키보드로 눌러도 돼요.',
    howto: [
      { icon: '👆', text: '키캡을 누르면 딸깍! 📱 여러 손가락으로 같이 눌러도 돼요' },
      { icon: '⌨️', text: '🖱️ 진짜 키보드의 Q~T, A~G, Z~B 줄로도 눌러져요' },
      { icon: '🔊', text: '위에서 소리(딸깍·도각·톡톡)를 골라요' },
    ],
    load: () => import('./keycap.js'),
  },
  {
    id: 'sand', emoji: '🏖️', name: '키네틱 샌드', color: '#ffe0cc', status: 'open',
    desc: '사각사각 자르고, 꾹 누르고, 톡 치면 사르르!',
    hint: '👆 손가락으로 쭉 그으면 사각 잘려요. 가만히 꾹 누르면 손가락 자국, 잘린 조각을 톡 치면 사르르 무너져요. 🔁 다시 뭉치기로 처음처럼!',
    howto: [
      { icon: '👉', text: '손가락(🖱️ 마우스)으로 쭉 그으면 사각사각 잘려요' },
      { icon: '👆', text: '가만히 꾹 누르면 손가락 자국이 생겨요' },
      { icon: '💨', text: '잘린 조각을 톡 치면 사르르 무너져요' },
      { icon: '🔁', text: '"다시 뭉치기"로 처음처럼! 🌈 무지개 층 색도 있어요' },
    ],
    load: () => import('./sand.js'),
    extraColors: [{
      name: '무지개 층', value: 'rainbow',
      swatch: 'linear-gradient(#ffc8d6 0 17%, #ffd9c2 17% 34%, #fff0a8 34% 50%, #bff0dc 50% 67%, #cfe6ff 67% 84%, #dccfff 84%)',
    }],
  },
];

// 장난감 색 (셋이 같이 써요)
export const TOY_COLORS = [
  { name: '딸기우유', value: '#ffc8d6' },
  { name: '민트', value: '#bff0dc' },
  { name: '바나나', value: '#fff0a8' },
  { name: '라벤더', value: '#dccfff' },
  { name: '소다', value: '#cfe6ff' },
  { name: '복숭아', value: '#ffd9c2' },
];

const colorKey = (id) => `bubble-toy-color-${id}`;
let toyApi = null;   // 지금 놀고 있는 장난감
let openToken = 0;

export function initAsmrRoom({ onOpenToy }) {
  const list = $('toyList');
  list.innerHTML = '';
  for (const toy of TOYS) {
    const soon = toy.status !== 'open';
    const card = document.createElement('button');
    card.className = 'toy-card' + (soon ? ' soon' : '');
    card.style.setProperty('--toy', toy.color);
    card.dataset.toy = toy.id;
    if (soon) card.setAttribute('aria-disabled', 'true');
    card.innerHTML = `
      <span class="toy-emoji">${toy.emoji}</span>
      <span class="toy-name"></span>
      <span class="toy-desc"></span>
      <span class="toy-go">${soon ? '🛠️ 만드는 중' : '놀러 가기 ➜'}</span>`;
    card.querySelector('.toy-name').textContent = toy.name;
    card.querySelector('.toy-desc').textContent = toy.desc;
    card.addEventListener('click', () => {
      if (soon) toast(`${toy.emoji} ${toy.name}는 지금 만드는 중이에요! 조금만 기다려 주세요`);
      else onOpenToy(toy.id);
    });
    list.append(card);
  }
}

// 장난감 하나를 무대에 올려요 (화면이 먼저 보인 다음에 불러 주세요)
export async function openToy(id) {
  closeToy();
  const my = ++openToken;
  const toy = TOYS.find((t) => t.id === id && t.status === 'open');
  if (!toy) return;
  $('toyTitle').textContent = `${toy.emoji} ${toy.name}`;
  // 아래 안내는 짧게 한 줄만 (자세한 방법은 ❓ 어떻게 놀아요?)
  $('toyHint').textContent = toy.howto ? `${toy.howto[0].icon} ${t(`howto.toy-${toy.id}.0`, toy.howto[0].text)}${t('howto.more', ' · 더 보려면 ❓')}` : (toy.hint || '');
  $('view-toy').dataset.toy = toy.id; // 버그 우편함이 어느 장난감인지 알 수 있게
  setHowto(toy.howto ? { key: 'toy-' + toy.id, title: `${toy.emoji} ${toyName(toy)}`, lines: toy.howto } : null);

  const saved = localStorage.getItem(colorKey(id));
  // 장난감에 따라 색이 더 있을 수 있어요 (예: 키네틱 샌드의 🌈 무지개)
  const palette = [...TOY_COLORS, ...(toy.extraColors || [])];
  let color = palette.some((c) => c.value === saved) ? saved : TOY_COLORS[0].value;

  const mod = await toy.load();
  if (my !== openToken) return; // 그사이 다른 곳으로 갔으면 그만
  const row = $('toyColors');
  row.innerHTML = '';
  toyApi = mod.mount($('toyStage'), { color, colors: TOY_COLORS, controls: row });
  if (toy.colorRow === false) return;

  // 색 고르기 버튼
  row.innerHTML = '<span class="toy-colors-label">🎨 색 고르기</span>';
  for (const c of palette) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cover-color' + (c.value === color ? ' active' : '');
    b.style.background = c.swatch || c.value;
    b.title = c.name;
    b.setAttribute('aria-label', c.name);
    b.addEventListener('click', () => {
      color = c.value;
      localStorage.setItem(colorKey(id), color);
      row.querySelectorAll('.cover-color').forEach((x) => x.classList.toggle('active', x === b));
      toyApi?.setColor(color);
    });
    row.append(b);
  }
}

export function closeToy() {
  openToken++;
  if (toyApi) { toyApi.destroy(); toyApi = null; }
}
