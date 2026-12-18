// =============================================================
// 🔮 오늘의 운세 방: 포춘 쿠키를 톡 깨면 오늘의 운세가 나와요
//
// - 하루에 한 번: 오늘 뽑은 운세를 기억해서, 같은 날엔 같은 카드가 보여요 (자정에 바뀌어요)
// - 문장/색깔/아이템은 아래 목록에 한 줄씩 더하면 늘어나요. 나쁜 운세는 넣지 않아요!
// - 📷 카드 사진 저장 (PNG)
// 저장: 이 브라우저의 작은 메모장(localStorage). 앨범 저장소와는 따로예요.
// =============================================================

import { $, toast, todayStr } from '../../util.js';
import { crack, chime, puff } from '../asmr/sound.js';
import { found, celebrate } from '../../secrets.js';

const STORE_KEY = 'bubble-fortune'; // { date, msg, color, number, item } (번호들)
const HAMSTER_TAPS = 7;             // 🥚 다 먹은 쿠키 껍질을 이만큼 톡톡 → 햄찌!

export const MESSAGES = [
  '오늘은 웃을 일이 몽글몽글 생겨요 😊',
  '작은 용기가 큰 행운을 데려와요 🍀',
  '당신의 미소가 누군가의 하루를 밝혀요 ☀️',
  '반가운 소식이 살금살금 다가오고 있어요 💌',
  '오늘 먹는 간식은 유난히 맛있을 거예요 🍰',
  '생각지도 못한 칭찬을 듣게 될 거예요 👏',
  '하고 싶던 일을 시작하기 딱 좋은 날이에요 🚀',
  '포근한 행운이 이불처럼 감싸 줄 거예요 🛏️',
  '오늘의 당신은 반짝반짝 빛나요 ✨',
  '좋아하는 노래가 우연히 들려올 거예요 🎶',
  '친구와 나누는 수다가 큰 힘이 돼요 💬',
  '천천히 가도 괜찮아요. 잘하고 있어요 🐢',
  '오늘 고른 길이 정답이에요 🧭',
  '마음속 소원이 한 뼘 가까워졌어요 ⭐',
  '따뜻한 차 한 잔이 행운을 불러요 🍵',
  '오늘은 사진 찍기 좋은 날! 예쁜 순간이 찾아와요 📷',
  '누군가 당신을 생각하며 웃고 있어요 💗',
  '새로운 친구를 만날 기회가 생겨요 🐣',
  '잃어버린 줄 알았던 것을 찾게 될 거예요 🔍',
  '작은 친절이 두 배로 돌아와요 🎁',
  '하늘을 올려다보면 기분이 몽글해져요 ☁️',
  '오늘의 실수는 내일의 귀여운 추억이 돼요 🫧',
  '푹 쉬는 것도 멋진 일이에요. 토닥토닥 🧸',
  '당신 덕분에 세상이 조금 더 말랑해져요 🍡',
  '기다리던 일이 생각보다 빨리 풀려요 🎀',
  '오늘은 무엇을 해도 귀여운 날이에요 🐰',
  '좋은 아이디어가 번뜩 떠오를 거예요 💡',
  '맛있는 냄새가 행운을 알려 줄 거예요 🍞',
  '오늘 만나는 사람과 좋은 인연이 생겨요 🤝',
  '마음이 가는 대로 해 봐요. 다 잘될 거예요 🌈',
  '한 걸음 한 걸음이 반짝이는 발자국이 돼요 👣',
  '오늘 밤엔 달콤한 꿈을 꿀 거예요 🌙',
  '웃음이 많은 하루가 될 거예요. 하하호호 😆',
  '당신은 생각보다 훨씬 멋진 사람이에요 👑',
  '작은 행복이 주머니 가득 들어와요 👜',
  '오늘의 행운은 바로 지금 이 순간이에요 🍀',
];

export const COLORS = [
  { name: '복숭아 핑크', value: '#ffc4c4' },
  { name: '딸기 우유 핑크', value: '#ffd6e0' },
  { name: '레몬 옐로', value: '#fff3b8' },
  { name: '민트 초코 민트', value: '#c9f2e0' },
  { name: '라벤더 보라', value: '#e5dcff' },
  { name: '하늘 소다 블루', value: '#d8ecff' },
  { name: '살구 오렌지', value: '#ffe0cc' },
  { name: '말차 라테 그린', value: '#d9ecc0' },
  { name: '솜사탕 퍼플', value: '#f3d4ff' },
  { name: '구름 화이트', value: '#f7f4ff' },
  { name: '바닐라 크림', value: '#fff6dc' },
  { name: '바다 유리 블루', value: '#c5e8ec' },
];

export const ITEMS = [
  '🍓 딸기 우유', '🧦 폭신한 양말', '🍪 초코칩 쿠키', '🎀 리본 머리끈', '☂️ 노란 우산',
  '📒 작은 수첩', '🧸 곰돌이 인형', '🍯 꿀 한 스푼', '🌷 꽃 한 송이', '🎧 좋아하는 노래',
  '🍙 삼각김밥', '🪞 손거울', '🧣 포근한 목도리', '🍑 복숭아', '🖍️ 색연필',
  '🫧 비눗방울', '🍰 조각 케이크', '📷 사진 한 장', '🍵 따뜻한 차', '🍬 사탕 하나',
  '🧃 주스 한 팩', '⭐ 별 스티커', '🐾 동물 친구', '🍀 네잎클로버',
];

const TALK_DONE = ['오늘의 운세는 이미 나왔어요 ✨ 내일 또 만나요!', '쿠키는 하루에 하나! 자정이 지나면 새 쿠키가 와요 🌙', '바삭바삭 다 먹었어요~ 😋'];

let data = null;      // 오늘 운세 (없으면 null)
let testDay = null;   // 테스트용: 오늘 날짜 바꾸기
let busy = false, taps = 0, hamsterOn = false, talkTimer = 0, clock = 0;
let shownDay = '';
const today = () => testDay || todayStr();
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = (n) => Math.floor(Math.random() * n);

// ---------- 저장 ----------
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    data = d && d.date === today()
      && MESSAGES[d.msg] && COLORS[d.color] && ITEMS[d.item] && d.number >= 1 ? d : null;
  } catch { data = null; }
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
  catch { /* 저장이 안 돼도 오늘은 볼 수 있어요 */ }
}

// ---------- 쿠키 그림 (SVG) ----------
function cookieSVG(state) {
  // state: 'whole' 통 쿠키 / 'open' 깨진 쿠키 + 쪽지
  const L = 'stroke="#5b4b5a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const face = `<circle cx="84" cy="92" r="4.5" fill="#5b4b5a"/><circle cx="116" cy="92" r="4.5" fill="#5b4b5a"/>
    <path d="M93 102 q7 7 14 0" fill="none" stroke="#5b4b5a" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="72" cy="104" r="6" fill="#ff8fab" opacity=".45"/><circle cx="128" cy="104" r="6" fill="#ff8fab" opacity=".45"/>`;
  if (state === 'whole') {
    return `<svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="158" rx="70" ry="8" fill="#5b4b5a" opacity=".08"/>
      <g class="cookie-whole">
        <path d="M18 118 C12 58 64 24 100 52 C136 24 188 58 182 118 C158 98 128 96 100 124 C72 96 42 98 18 118Z" fill="#ffd9a0" ${L}/>
        <path d="M100 52 C94 76 94 100 100 124" fill="none" stroke="#e8b46f" stroke-width="4" stroke-linecap="round"/>
        <path d="M40 76 q8 -10 18 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
        ${face}
      </g>
    </svg>`;
  }
  return `<svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="100" cy="158" rx="76" ry="8" fill="#5b4b5a" opacity=".08"/>
    <g class="cookie-left"><path d="M12 128 C4 78 40 50 74 66 C70 92 72 116 84 134 C60 122 36 120 12 128Z" fill="#ffd9a0" ${L}/>
      <circle cx="44" cy="96" r="3.6" fill="#5b4b5a"/><path d="M50 106 q5 4 10 0" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/></g>
    <g class="cookie-right"><path d="M188 128 C196 78 160 50 126 66 C130 92 128 116 116 134 C140 122 164 120 188 128Z" fill="#ffd9a0" ${L}/>
      <circle cx="156" cy="96" r="3.6" fill="#5b4b5a"/><path d="M140 106 q5 4 10 0" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/></g>
    <g class="cookie-slip"><rect x="60" y="34" width="80" height="26" rx="4" fill="#fff" ${L} transform="rotate(-6 100 47)"/>
      <path d="M72 46 h40 M72 52 h26" stroke="#ffb3c7" stroke-width="3" stroke-linecap="round" transform="rotate(-6 100 47)"/></g>
    <g fill="#ffd9a0" ${L} stroke-width="2.5"><circle cx="92" cy="146" r="4"/><circle cx="108" cy="150" r="3"/><circle cx="100" cy="140" r="2.5"/></g>
  </svg>`;
}

// ---------- 화면 칠하기 ----------
function render() {
  shownDay = today();
  const [y, m, d] = today().split('-');
  $('fortuneDate').textContent = `📅 ${y}년 ${+m}월 ${+d}일`;
  const cookie = $('fortuneCookie');
  cookie.innerHTML = cookieSVG(data ? 'open' : 'whole');
  cookie.classList.toggle('is-open', !!data);
  cookie.setAttribute('aria-label', data ? '오늘의 쿠키는 다 먹었어요' : '포춘 쿠키를 톡 눌러 깨 보세요');
  $('fortuneCard').hidden = !data;
  $('fortunePhotoRow').hidden = !data;
  $('fortuneHint').textContent = data
    ? '🌙 오늘의 운세예요! 자정이 지나면 새 쿠키가 와요. 📷 카드로 저장해 두세요.'
    : '👆 포춘 쿠키를 톡 눌러 깨 보세요. 하루에 하나씩, 기분 좋은 운세가 들어 있어요!';
  if (data) {
    const c = COLORS[data.color];
    $('fcDate').textContent = `${y}. ${m}. ${d}.`;
    $('fcMsg').textContent = MESSAGES[data.msg];
    $('fcSwatch').style.background = c.value;
    $('fcColor').textContent = c.name;
    $('fcNumber').textContent = String(data.number);
    $('fcItem').textContent = ITEMS[data.item];
    $('fortuneCard').style.setProperty('--luck', c.value);
  }
  $('fortuneStage').dataset.open = data ? '1' : '0';   // 테스트용
}

// ---------- 하기 ----------
function tapCookie() {
  if (busy) return;
  if (data) return tapShell();
  busy = true;
  data = { date: today(), msg: pick(MESSAGES.length), color: pick(COLORS.length), item: pick(ITEMS.length), number: 1 + pick(99) };
  save();
  const cookie = $('fortuneCookie');
  cookie.classList.add('cracking');
  crack(0.55);
  navigator.vibrate?.(20);
  setTimeout(() => {
    cookie.classList.remove('cracking');
    render();
    chime();
    sparkle();
    const card = $('fortuneCard');
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    busy = false;
    if (matchMedia('(max-width: 820px)').matches) card.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' });
  }, reduce() ? 100 : 650);
}

function tapShell() {
  const cookie = $('fortuneCookie');
  cookie.classList.remove('wiggle'); void cookie.offsetWidth; cookie.classList.add('wiggle');
  puff(0.25);
  say(TALK_DONE[pick(TALK_DONE.length)]);
  if (++taps >= HAMSTER_TAPS && !hamsterOn) hamster();
}

// 🥚 쿠키 도둑 햄찌: 다 먹은 쿠키 껍질을 7번 톡톡
function hamster() {
  hamsterOn = true;
  const stage = $('fortuneStage');
  const h = document.createElement('span');
  h.className = 'fortune-hamster';
  h.textContent = '🐹';
  stage.append(h);
  found('fortune-hamster');
  celebrate(stage, { text: '🐹 냠냠! 쿠키 부스러기 맛있다~', emojis: ['🐹', '🍪', '💛'] });
  setTimeout(() => { h.remove(); hamsterOn = false; taps = 0; }, 4500);
}

function sparkle() {
  const stage = $('fortuneStage');
  const n = reduce() ? 0 : 12;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'fortune-spark';
    s.textContent = ['✨', '⭐', '💫'][i % 3];
    s.style.setProperty('--dx', (Math.random() * 2 - 1) * 160 + 'px');
    s.style.setProperty('--dy', -40 - Math.random() * 120 + 'px');
    s.style.animationDelay = Math.random() * 0.2 + 's';
    stage.append(s);
    setTimeout(() => s.remove(), 1500);
  }
}

function say(text) {
  const b = $('fortuneBubble');
  b.textContent = text;
  b.hidden = false;
  clearTimeout(talkTimer);
  talkTimer = setTimeout(() => { b.hidden = true; }, 2400);
}

// 자정이 지나면 새 쿠키로
function checkDay() {
  if ($('view-fortune').hidden || today() === shownDay) return;
  load();
  taps = 0;
  render();
  if (!data) say('🌙 자정이 지났어요! 새 쿠키가 왔어요 🥠');
}

// ---------- 📷 카드 사진 ----------
function wrapLines(g, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (g.measureText(t).width > maxW && line) { lines.push(line); line = word; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
async function makeCard() {
  try { await document.fonts?.load('40px Jua'); } catch { /* 없어도 괜찮아요 */ }
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const col = COLORS[data.color];
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#fff6fa'); bg.addColorStop(1, col.value);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.6)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 233) % W, (i * 377) % H, 6 + (i % 4) * 3, 0, 7); g.fill(); }
  // 카드
  g.fillStyle = '#fff';
  g.shadowColor = 'rgba(91,75,90,.15)'; g.shadowBlur = 40; g.shadowOffsetY = 12;
  rr(g, 90, 110, W - 180, H - 260, 60); g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = col.value; g.lineWidth = 16; rr(g, 90, 110, W - 180, H - 260, 60); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ff8fab';
  g.font = '76px Jua, sans-serif';
  g.fillText('🥠 오늘의 운세', W / 2, 230);
  const [y, m, d] = data.date.split('-');
  g.fillStyle = '#9a8a99'; g.font = '40px Jua, sans-serif';
  g.fillText(`${y}. ${m}. ${d}.`, W / 2, 310);
  // 한마디
  g.fillStyle = '#5b4b5a'; g.font = '56px Jua, sans-serif';
  const lines = wrapLines(g, MESSAGES[data.msg], W - 320);
  lines.forEach((l, i) => g.fillText(l, W / 2, 450 + i * 80 - (lines.length - 1) * 40));
  // 행운 세 가지
  const rows = [['🎨 행운 색깔', col.name], ['🔢 행운 숫자', String(data.number)], ['🎁 행운 아이템', ITEMS[data.item]]];
  rows.forEach(([k, v], i) => {
    const yy = 680 + i * 150;
    g.fillStyle = i % 2 ? '#fff6fa' : '#f7f4ff';
    rr(g, 170, yy - 55, W - 340, 110, 55); g.fill();
    g.textAlign = 'left'; g.fillStyle = '#9a8a99'; g.font = '40px Jua, sans-serif';
    g.fillText(k, 220, yy);
    g.textAlign = 'right'; g.fillStyle = '#5b4b5a'; g.font = '48px Jua, sans-serif';
    g.fillText(v, W - 220, yy);
    if (i === 0) {
      const tw = g.measureText(v).width;
      g.fillStyle = col.value; g.beginPath(); g.arc(W - 220 - tw - 42, yy, 24, 0, 7); g.fill();
      g.strokeStyle = '#5b4b5a'; g.lineWidth = 4; g.stroke();
    }
  });
  g.textAlign = 'center'; g.fillStyle = '#9a8a99'; g.font = '38px Jua, sans-serif';
  g.fillText('🫧 방울방울 공방', W / 2, H - 80);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('카드를 못 만들었어요'))), 'image/png'));
}
const cardName = () => `오늘의운세-${data.date}.png`;

async function saveCard() {
  if (!data) return;
  try {
    const blob = await makeCard();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = cardName();
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast('📷 운세 카드를 저장했어요!');
  } catch { toast('카드를 만들지 못했어요. 다시 한 번 눌러 주세요 🙏'); }
}
async function shareCard() {
  if (!data) return;
  try {
    const blob = await makeCard();
    await navigator.share({ files: [new File([blob], cardName(), { type: 'image/png' })], title: '오늘의 운세' });
  } catch (e) {
    if (e?.name !== 'AbortError') toast('공유가 안 됐어요. 📷 운세 카드 저장으로 저장해 주세요');
  }
}

// ---------- 방 열기 ----------
export function initFortuneRoom() {
  $('fortuneCookie').addEventListener('click', tapCookie);
  $('fortunePhotoBtn').addEventListener('click', saveCard);
  const canShare = !!navigator.canShare && (() => { try { return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; } })();
  $('fortuneShareBtn').hidden = !canShare;
  $('fortuneShareBtn').addEventListener('click', shareCard);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
  $('fortuneStage').fortuneSetToday = (d) => { testDay = d; checkDay(); };   // 테스트용 손잡이
}

export function openFortune() {
  load();
  taps = 0;
  render();
  clearInterval(clock);
  clock = setInterval(checkDay, 30000); // 방을 켜 둔 채 자정이 지나도 알아차려요
}
