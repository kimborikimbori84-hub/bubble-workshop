// =============================================================
// 🧸 인형 뽑기 방: 집게를 옮겨서 귀여운 인형을 뽑아요
//
// - TIERS: 등급 5단계 (나올 확률·잡기 난이도·테두리 색)
// - DOLLS: 인형 목록 (새 인형은 여기에 하나 추가! 그림은 drawDoll의 모양 이름으로)
// - 하루 PLAYS_PER_DAY번, 자정에 다시 채워져요
// - 기계 속 인형은 "새 인형이 들어올 때" TIERS의 확률로 정해져요
// 저장: 이 브라우저의 작은 메모장(localStorage). 앨범 저장소와는 따로예요.
// =============================================================

import { $, toast, todayStr } from '../../util.js';
import { clawMove, clawDown, clawGrab, clawDrop, fanfare } from '../asmr/sound.js';
import { found, celebrate } from '../../secrets.js';

const STORE_KEY = 'bubble-claw';    // { date, used, misses, dolls: { id: { n, first } }, fresh: [id...] }
const PLAYS_PER_DAY = 10;
const PITY = 3;                     // 이만큼 연달아 놓치면 다음 한 번은 꽉 잡아요

// 등급: chance = 기계에 새 인형이 들어올 때 이 등급일 확률(%), grip = 잡기 쉬움(1이 보통)
export const TIERS = [
  { id: 'common', icon: '⚪', name: '일반', chance: 60.2, grip: 1.0, color: '#cfc7d4' },
  { id: 'rare', icon: '🔵', name: '레어', chance: 25, grip: 0.95, color: '#7aa7ff' },
  { id: 'epic', icon: '🟣', name: '에픽', chance: 10, grip: 0.88, color: '#b98cff' },
  { id: 'legend', icon: '🟡', name: '레전더리', chance: 4, grip: 0.8, color: '#ffc531' },
  { id: 'myth', icon: '🔴', name: '신화', chance: 0.8, grip: 0.7, color: '#ff5f7e' },
];

// 인형 (tier: 0 일반 ~ 4 신화)
export const DOLLS = [
  { id: 'bear', name: '곰돌이', tier: 0, shape: 'bear', color: '#e8c7a8' },
  { id: 'bunny', name: '토끼', tier: 0, shape: 'bunny', color: '#ffffff' },
  { id: 'cat', name: '고양이', tier: 0, shape: 'cat', color: '#ffd6a8' },
  { id: 'chick', name: '병아리', tier: 0, shape: 'chick', color: '#ffe58f' },
  { id: 'penguin', name: '펭귄', tier: 0, shape: 'penguin', color: '#b8c4e0' },
  { id: 'frog', name: '개구리', tier: 0, shape: 'frog', color: '#b5ead7' },
  { id: 'pig', name: '아기 돼지', tier: 1, shape: 'pig', color: '#ffc4d6' },
  { id: 'puppy', name: '강아지', tier: 1, shape: 'puppy', color: '#f3dcc4' },
  { id: 'duck', name: '오리', tier: 1, shape: 'duck', color: '#fff3b8' },
  { id: 'hamster', name: '햄스터', tier: 1, shape: 'hamster', color: '#ffd9a0' },
  { id: 'panda', name: '판다', tier: 2, shape: 'panda', color: '#ffffff' },
  { id: 'fox', name: '여우', tier: 2, shape: 'fox', color: '#ffb38f' },
  { id: 'koala', name: '코알라', tier: 2, shape: 'koala', color: '#cfd2dc' },
  { id: 'unicorn', name: '유니콘', tier: 3, shape: 'unicorn', color: '#ffffff' },
  { id: 'whale', name: '무지개 고래', tier: 3, shape: 'whale', color: '#a8d8ff' },
  { id: 'king', name: '왕관 곰돌이', tier: 4, shape: 'king', color: '#ffd86b' },
];

// ---------- 기계 크기 (논리 좌표, 화면에 맞게 늘려요) ----------
const VW = 360, VH = 440;
const GLASS = { l: 18, r: 342, t: 54, b: 404 };
const CHUTE = { l: 22, r: 92, top: 300 };     // 인형 나오는 구멍
const R = 25;                                 // 인형 반지름
const TOP_Y = 92;                             // 집게가 쉬는 높이
const X_MIN = 56, X_MAX = 318;
const SLOTS = [
  [126, 378], [174, 378], [222, 378], [270, 378], [316, 378],
  [150, 336], [198, 336], [246, 336], [294, 336],
  [174, 294], [222, 294], [270, 294],
];

let save = null;
let pile = [];          // { slot, doll, x, y, wob }
let falling = [];       // 떨어지는 인형 { doll, x, y, vy, ty, slot, toChute }
let claw = null;
let move = 0;           // -1 왼쪽, 1 오른쪽, 0 멈춤
let canvas, ctx, stage, raf = 0, last = 0, running = false, moveSoundAt = 0, msgTimer = 0;
let testDay = null;
const today = () => testDay || todayStr();
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const dollOf = (id) => DOLLS.find((d) => d.id === id);

// ---------- 저장 ----------
function load() {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { /* 처음 */ }
  save = {
    date: d.date || today(),
    used: Number(d.used) || 0,
    misses: Number(d.misses) || 0,
    dolls: d.dolls && typeof d.dolls === 'object' ? d.dolls : {},
    fresh: Array.isArray(d.fresh) ? d.fresh : [],
  };
  refill();
}
function store() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); }
  catch { toast('저장 공간이 모자라서 저장하지 못했어요 😢'); }
}
// 자정이 지나면 횟수를 다시 채워요
function refill() {
  if (save.date !== today()) { save.date = today(); save.used = 0; store(); return true; }
  return false;
}
const left = () => Math.max(0, PLAYS_PER_DAY - save.used);

// ---------- 인형 고르기 (확률) ----------
export function rollTier(r = Math.random() * 100) {
  for (let i = 0; i < TIERS.length; i++) { if (r < TIERS[i].chance) return i; r -= TIERS[i].chance; }
  return 0;
}
function rollDoll() {
  const tier = rollTier();
  const list = DOLLS.filter((d) => d.tier === tier);
  return list[Math.floor(Math.random() * list.length)];
}
function fillPile() {
  pile = SLOTS.map(([x, y], slot) => ({ slot, doll: rollDoll(), x: x + (Math.random() * 6 - 3), y, wob: 0 }));
}

// ---------- 인형 그리기 ----------
const INK = '#5b4b5a';
function circle(g, x, y, r, fill, line = 2.4) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
}
function ellipse(g, x, y, rx, ry, rot, fill, line = 2.4) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
}
function tri(g, pts, fill) {
  g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach((p) => g.lineTo(...p)); g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
}

// 인형 하나: (x, y) 가운데, r 반지름. silhouette면 그림자 모양만
export function drawDoll(g, doll, x, y, r, { silhouette = false, tilt = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  const k = r / 25;
  g.scale(k, k);
  const c = silhouette ? '#d9d2de' : doll.color;
  const s = doll.shape;
  const line = silhouette ? 0 : 2.4;
  const C = (cx, cy, rr, f) => circle(g, cx, cy, rr, silhouette ? '#d9d2de' : f, line);
  const E = (cx, cy, rx, ry, rot, f) => ellipse(g, cx, cy, rx, ry, rot, silhouette ? '#d9d2de' : f, line);
  const T = (pts, f) => { if (silhouette) { g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach((p) => g.lineTo(...p)); g.closePath(); g.fillStyle = '#d9d2de'; g.fill(); } else tri(g, pts, f); };
  // 귀/뿔 (얼굴 뒤)
  if (s === 'bear' || s === 'hamster' || s === 'king') { C(-17, -17, 8, c); C(17, -17, 8, c); if (!silhouette) { circle(g, -17, -17, 4, '#ffc4d6', 0); circle(g, 17, -17, 4, '#ffc4d6', 0); } }
  if (s === 'panda') { C(-17, -17, 8, '#5b4b5a'); C(17, -17, 8, '#5b4b5a'); }
  if (s === 'koala') { C(-21, -12, 11, c); C(21, -12, 11, c); if (!silhouette) { circle(g, -21, -12, 6, '#fff', 0); circle(g, 21, -12, 6, '#fff', 0); } }
  if (s === 'bunny') { E(-9, -30, 6, 15, -0.15, c); E(9, -30, 6, 15, 0.15, c); if (!silhouette) { ellipse(g, -9, -30, 3, 10, -0.15, '#ffc4d6', 0); ellipse(g, 9, -30, 3, 10, 0.15, '#ffc4d6', 0); } }
  if (s === 'cat') { T([[-22, -8], [-18, -30], [-4, -20]], c); T([[22, -8], [18, -30], [4, -20]], c); }
  if (s === 'fox') { T([[-22, -6], [-20, -32], [-3, -20]], c); T([[22, -6], [20, -32], [3, -20]], c); }
  if (s === 'pig') { T([[-20, -12], [-20, -27], [-7, -21]], c); T([[20, -12], [20, -27], [7, -21]], c); }
  if (s === 'puppy') { E(-21, -2, 7, 14, 0.3, '#d9b48f'); E(21, -2, 7, 14, -0.3, '#d9b48f'); }
  if (s === 'frog') { C(-11, -20, 9, c); C(11, -20, 9, c); }
  if (s === 'chick' && !silhouette) { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -25); g.quadraticCurveTo(4, -33, 8, -30); g.stroke(); }
  if (s === 'unicorn') {
    if (!silhouette) ['#ffb3c7', '#ffe58f', '#b5ead7', '#b9a0ff'].forEach((m, i) => circle(g, -20 + i * 3, -14 + i * 6, 7, m, 0));
    T([[-5, -22], [5, -22], [0, -44]], '#ffd86b');
  }
  // 얼굴 (몸통)
  if (s === 'whale') {
    E(0, 2, 27, 21, 0, c);
    if (!silhouette) {
      T([[22, 2], [34, -10], [34, 14]], c);
      ['#ffb3c7', '#ffe58f', '#b5ead7'].forEach((m, i) => { g.strokeStyle = m; g.lineWidth = 3; g.beginPath(); g.moveTo(-4, -18); g.quadraticCurveTo(-12 + i * 8, -34, -16 + i * 12, -28); g.stroke(); });
      ellipse(g, 0, 12, 18, 7, 0, '#e8f6ff', 0);
    }
  } else {
    C(0, 0, 25, c);
  }
  if (silhouette) {
    g.fillStyle = '#b8adbf'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', 0, 2);
    g.restore();
    return;
  }
  // 얼굴 무늬
  if (s === 'penguin') ellipse(g, 0, 5, 16, 15, 0, '#fff', 0);
  if (s === 'fox') { ellipse(g, -9, 9, 10, 8, 0.4, '#fff', 0); ellipse(g, 9, 9, 10, 8, -0.4, '#fff', 0); }
  if (s === 'panda') { ellipse(g, -9, -2, 6, 7.5, -0.5, '#5b4b5a', 0); ellipse(g, 9, -2, 6, 7.5, 0.5, '#5b4b5a', 0); }
  if (s === 'bear' || s === 'king') ellipse(g, 0, 8, 10, 7, 0, '#fff4ea', 0);
  if (s === 'puppy') ellipse(g, 0, 8, 9, 6.5, 0, '#fff', 0);
  // 눈
  const eyeY = s === 'frog' ? -20 : s === 'whale' ? -1 : -2;
  const eyeX = s === 'frog' ? 11 : 9;
  const eyeCol = s === 'panda' ? '#fff' : INK;
  circle(g, -eyeX, eyeY, 2.8, eyeCol, 0); circle(g, eyeX, eyeY, 2.8, eyeCol, 0);
  // 코/부리/입
  g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round';
  if (s === 'chick' || s === 'penguin') T([[-5, 4], [5, 4], [0, 10]], '#ffb38f');
  else if (s === 'duck') E(0, 7, 8, 4.5, 0, '#ffb38f');
  else if (s === 'pig') { E(0, 7, 8, 6, 0, '#ffb3c7'); circle(g, -3, 7, 1.5, INK, 0); circle(g, 3, 7, 1.5, INK, 0); }
  else if (s === 'koala') E(0, 5, 5, 7, 0, '#5b4b5a');
  else {
    if (['bear', 'king', 'puppy', 'cat', 'fox', 'hamster'].includes(s)) circle(g, 0, 4, 2.6, INK, 0);
    g.beginPath(); g.moveTo(-4, 9); g.quadraticCurveTo(0, 13, 4, 9); g.stroke();
  }
  // 볼터치
  g.globalAlpha = 0.5;
  circle(g, -15, 7, 4, '#ff8fab', 0); circle(g, 15, 7, 4, '#ff8fab', 0);
  g.globalAlpha = 1;
  if (s === 'hamster') { ellipse(g, -13, 9, 6, 5, 0, '#fff4ea', 0); ellipse(g, 13, 9, 6, 5, 0, '#fff4ea', 0); }
  if (s === 'king') { // 왕관
    T([[-13, -20], [-13, -34], [-6, -26], [0, -38], [6, -26], [13, -34], [13, -20]], '#ffd86b');
    circle(g, 0, -27, 2.5, '#ff8fab', 0);
  }
  g.restore();
}

// 선반용 작은 그림 (한 번 그려 두고 다시 써요)
const thumbs = new Map();
function thumb(doll, silhouette) {
  const key = doll.id + (silhouette ? '-s' : '');
  if (!thumbs.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = 120;
    drawDoll(c.getContext('2d'), doll, 60, 66, 40, { silhouette });
    thumbs.set(key, c.toDataURL('image/png'));
  }
  return thumbs.get(key);
}

// ---------- 기계 그리기 ----------
function draw(t) {
  const g = ctx;
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const k = Math.min(W / VW, H / VH);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  const dpr = canvas.width / W;
  g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W - VW * k) / 2, dpr * (H - VH * k) / 2);
  // 유리 안쪽
  const glass = g.createLinearGradient(0, GLASS.t, 0, GLASS.b);
  glass.addColorStop(0, '#eaf6ff'); glass.addColorStop(1, '#fff2f7');
  g.fillStyle = glass;
  roundRect(g, GLASS.l, GLASS.t, GLASS.r - GLASS.l, GLASS.b - GLASS.t, 16); g.fill();
  // 바닥 쿠션과 구멍
  g.fillStyle = '#ffe0ec'; g.fillRect(CHUTE.r, 396, GLASS.r - CHUTE.r - 2, 8);
  g.fillStyle = '#d8ccdf';
  roundRect(g, CHUTE.l, CHUTE.top, CHUTE.r - CHUTE.l, GLASS.b - CHUTE.top, 8); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3;
  roundRect(g, CHUTE.l - 4, CHUTE.top - 8, CHUTE.r - CHUTE.l + 8, 12, 6); g.fill(); g.stroke();
  g.fillStyle = '#9a8a99'; g.font = '13px Jua, sans-serif'; g.textAlign = 'center';
  g.fillText('🎁 여기로!', (CHUTE.l + CHUTE.r) / 2, CHUTE.top + 30);
  // 인형 더미 (아래 줄부터)
  const sorted = [...pile].sort((a, b) => b.y - a.y);
  for (const p of sorted) {
    if (claw.held && claw.held === p) continue;
    const wob = p.wob > 0 ? Math.sin(p.wob * 30) * 0.12 * p.wob : 0;
    tierGlow(g, p.doll, p.x, p.y, t);
    drawDoll(g, p.doll, p.x, p.y, R, { tilt: wob });
  }
  for (const f of falling) drawDoll(g, f.doll, f.x, f.y, R, { tilt: f.spin || 0 });
  // 집게
  drawClaw(g, t);
  // 유리 반짝
  g.fillStyle = 'rgba(255,255,255,.45)';
  g.beginPath(); g.moveTo(GLASS.l + 20, GLASS.t + 10); g.lineTo(GLASS.l + 50, GLASS.t + 10); g.lineTo(GLASS.l + 14, GLASS.t + 120); g.lineTo(GLASS.l + 6, GLASS.t + 90); g.closePath(); g.fill();
  // 기계 테두리와 전구
  g.strokeStyle = INK; g.lineWidth = 4;
  roundRect(g, GLASS.l, GLASS.t, GLASS.r - GLASS.l, GLASS.b - GLASS.t, 16); g.stroke();
  g.fillStyle = '#ff8fab';
  roundRect(g, 6, 8, VW - 12, 38, 18); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.font = '22px Jua, sans-serif'; g.textBaseline = 'middle';
  g.fillText('🧸 방울방울 뽑기 🧸', VW / 2, 28);
  for (let i = 0; i < 11; i++) {
    const on = reduce() ? i % 2 === 0 : (Math.floor(t * 4) + i) % 2 === 0;
    circle(g, 22 + i * 31.6, 424, 5, on ? '#fff3b8' : '#ffd6e0', 2);
  }
  g.textBaseline = 'alphabetic';
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// 에픽 이상은 기계 안에서도 살짝 빛나요
function tierGlow(g, doll, x, y, t) {
  if (doll.tier < 2) return;
  const col = TIERS[doll.tier].color;
  const a = reduce() ? 0.5 : 0.35 + 0.25 * Math.sin(t * 3 + x);
  const grd = g.createRadialGradient(x, y, R * 0.6, x, y, R * 1.7);
  grd.addColorStop(0, hexA(col, a)); grd.addColorStop(1, hexA(col, 0));
  g.fillStyle = grd; g.beginPath(); g.arc(x, y, R * 1.7, 0, 7); g.fill();
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
function drawClaw(g) {
  const { x, y, open } = claw;
  g.strokeStyle = INK; g.lineWidth = 3;
  // 레일과 줄
  g.fillStyle = '#cdb4ff'; roundRect(g, GLASS.l + 6, GLASS.t + 4, GLASS.r - GLASS.l - 12, 10, 5); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x, GLASS.t + 14); g.lineTo(x, y - 14); g.stroke();
  g.fillStyle = '#ffd6e0'; roundRect(g, x - 16, y - 20, 32, 16, 6); g.fill(); g.stroke();
  // 인형을 들고 있으면 집게 사이에
  if (claw.held) drawDoll(g, claw.held.doll, x, y + 24, R, { tilt: claw.swing || 0 });
  const spread = 6 + open * 14;
  g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + side * 8, y - 4);
    g.lineTo(x + side * (8 + spread), y + 16);
    g.lineTo(x + side * (2 + spread * 0.55), y + 34);
    g.stroke();
  }
}

// ---------- 집게 움직이기 ----------
function newClaw() { return { x: 200, y: TOP_Y, open: 1, state: 'idle', t: 0, held: null, plan: null, swing: 0 }; }

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  step(dt);
  draw(now / 1000);
  stage.dataset.state = claw.state;   // 테스트용
  stage.dataset.x = String(Math.round(claw.x));
  raf = requestAnimationFrame(tick);
}

function step(dt) {
  const fast = reduce() ? 1.8 : 1;
  for (const p of pile) p.wob = Math.max(0, p.wob - dt);
  // 떨어지는 인형
  // (다 떨어진 인형의 할 일은 목록 정리가 끝난 뒤에: 할 일 안에서 새 인형이 더해질 수 있어요)
  const landed = [];
  falling = falling.filter((f) => {
    f.vy += 900 * dt; f.y += f.vy * dt; f.spin = (f.spin || 0) + dt * 3;
    if (f.y >= f.ty) { f.y = f.ty; landed.push(f); return false; }
    return true;
  });
  landed.forEach((f) => f.done?.());
  const c = claw;
  c.swing *= 0.92;
  switch (c.state) {
    case 'idle':
      if (move) {
        c.x = Math.max(X_MIN, Math.min(X_MAX, c.x + move * 150 * dt));
        const now = performance.now();
        if (now - moveSoundAt > 170) { clawMove(); moveSoundAt = now; }
      }
      break;
    case 'down': {
      c.y += 190 * fast * dt;
      if (c.y >= c.plan.stopY) { c.y = c.plan.stopY; c.state = 'close'; c.t = 0; clawGrab(); }
      break;
    }
    case 'close':
      c.t += dt * fast;
      c.open = Math.max(0, 1 - c.t / 0.35);
      if (c.t >= 0.45) decide();
      break;
    case 'up':
      c.y -= 150 * fast * dt;
      if (c.held) c.swing = Math.sin(performance.now() / 120) * 0.08;
      if (c.held && c.plan.dropAt && c.y <= c.plan.dropAt) dropBack();
      if (c.y <= TOP_Y) { c.y = TOP_Y; c.state = c.held ? 'carry' : 'reopen'; c.t = 0; }
      break;
    case 'carry': {
      const tx = (CHUTE.l + CHUTE.r) / 2;
      c.x = Math.max(tx, c.x - 170 * fast * dt);
      if (Math.abs(c.x - tx) < 1) { c.x = tx; c.state = 'release'; c.t = 0; }
      break;
    }
    case 'release':
      c.t += dt * fast;
      c.open = Math.min(1, c.t / 0.3);
      if (c.t >= 0.3 && c.held) {
        const won = c.held;
        c.held = null;
        falling.push({ doll: won.doll, x: c.x, y: c.y + 24, vy: 0, ty: GLASS.b + 40, done: () => win(won.doll) });
        clawDrop();
      }
      if (c.t >= 0.6) { c.state = 'back'; }
      break;
    case 'back': // 구멍 위에서 가운데 쪽으로 돌아가요
      c.x = Math.min(200, c.x + 170 * fast * dt);
      if (c.x >= 200) { c.state = 'idle'; updateUI(); }
      break;
    case 'reopen':
      c.t += dt * fast;
      c.open = Math.min(1, c.t / 0.3);
      if (c.t >= 0.35) { c.state = 'idle'; updateUI(); }
      break;
    case 'peek': // 🥚 구멍 위에서 내렸을 때
      c.t += dt;
      c.y = TOP_Y + Math.sin(Math.min(1, c.t / 1.2) * Math.PI) * 120;
      if (c.t >= 1.2) { c.y = TOP_Y; c.state = 'idle'; updateUI(); }
      break;
  }
}

// 🔽 누르기
function go() {
  if (!running || claw.state !== 'idle' || falling.length) return;
  // 🥚 구멍 위에서 내리면 병아리 직원이 인사 (횟수는 안 써요)
  if (claw.x < CHUTE.r + 4) {
    claw.state = 'peek'; claw.t = 0;
    updateUI();
    clawDown(0.6);
    setTimeout(() => {
      found('claw-chick');
      celebrate(stage, { text: '🐥 삐약! 오락실 직원이에요. 구멍은 비밀이에요~', emojis: ['🐥', '💛', '✨'] });
    }, 500);
    return;
  }
  if (refill()) updateUI();
  if (!left()) { msg('오늘은 다 뽑았어요! 자정에 🪙 10개가 다시 채워져요 🌙', 3000); return; }
  save.used++;
  store();
  // 집게 아래에서 가장 위에 있는 인형
  const under = pile.filter((p) => Math.abs(p.x - claw.x) < R * 1.25).sort((a, b) => a.y - b.y)[0] || null;
  const stopY = under ? under.y - R - 6 : 360;
  claw.plan = { target: under, stopY };
  claw.state = 'down';
  move = 0;
  updateUI();
  clawDown((stopY - TOP_Y) / 190);
  msg('');
}

// 잡았을까? 두근두근
function decide() {
  const c = claw;
  const p = c.plan.target;
  if (!p) { save.misses++; store(); c.state = 'up'; msg('앗, 아무것도 없어요 💨', 1600); return; }
  const q = Math.abs(p.x - c.x) / R;      // 0이면 정가운데
  let chance = q < 0.35 ? 0.85 : 0.85 - ((q - 0.35) / 0.9) * 0.45;
  chance = Math.max(0.3, chance) * TIERS[p.doll.tier].grip;
  const pity = save.misses >= PITY;
  const ok = pity || Math.random() < chance;
  stage.dataset.chance = chance.toFixed(2);   // 테스트용
  if (ok) {
    c.held = p;
    c.plan.dropAt = null;
    pile = pile.filter((x) => x !== p);
    if (pity) msg('💪 이번엔 꽉 잡았어요!', 1600);
  } else if (Math.random() < 0.5) {
    // 올라가다 뚝!
    c.held = p;
    pile = pile.filter((x) => x !== p);
    c.plan.dropAt = TOP_Y + (c.y - TOP_Y) * (0.25 + Math.random() * 0.5);
  } else {
    p.wob = 0.8; // 미끄러졌어요
    save.misses++; store();
    msg('미끄러졌어요… 아깝다! 🫧', 1600);
  }
  c.state = 'up';
}

function dropBack() {
  const p = claw.held;
  claw.held = null;
  claw.open = 1;
  save.misses++; store();
  falling.push({ doll: p.doll, x: claw.x, y: claw.y + 24, vy: 0, ty: p.y, done: () => { pile.push(p); p.wob = 0.6; clawDrop(); } });
  msg('앗! 올라가다 떨어졌어요 😵 두근두근…', 1800);
}

// 🎉 뽑았어요!
function win(doll) {
  save.misses = 0;
  const first = !save.dolls[doll.id];
  const rec = save.dolls[doll.id] || { n: 0, first: today() };
  rec.n++;
  save.dolls[doll.id] = rec;
  if (first && !save.fresh.includes(doll.id)) save.fresh.push(doll.id);
  store();
  const tier = TIERS[doll.tier];
  fanfare(doll.tier);
  navigator.vibrate?.(doll.tier >= 3 ? [30, 60, 30, 60, 80] : 30);
  const emojis = [['🎉', '✨'], ['💙', '✨', '🎉'], ['💜', '✨', '💫', '🎉'], ['🌟', '💛', '✨', '👑'], ['🌈', '💖', '🌟', '✨', '👑']][doll.tier];
  celebrate(stage, { text: `${tier.icon} ${tier.name}! ${doll.name}${first ? ' · NEW' : ''}`, emojis, count: 10 + doll.tier * 8 });
  stage.dataset.tier = String(doll.tier);
  stage.classList.remove('win-0', 'win-1', 'win-2', 'win-3', 'win-4');
  void stage.offsetWidth;
  stage.classList.add('win-' + doll.tier);
  if (doll.tier >= 4) mythShow(doll);
  // 빈자리에 새 인형이 쏙
  const empty = SLOTS.findIndex((_, i) => !pile.some((p) => p.slot === i));
  if (empty >= 0) {
    const [x, y] = SLOTS[empty];
    const p = { slot: empty, doll: rollDoll(), x, y, wob: 0 };
    falling.push({ doll: p.doll, x, y: GLASS.t + 20, vy: 0, ty: y, done: () => { pile.push(p); p.wob = 0.4; } });
  }
  renderShelf();
  updateUI();
}

// 🔴 신화: 화면 전체가 반짝반짝
function mythShow(doll) {
  document.querySelector('.claw-myth')?.remove();
  const box = document.createElement('div');
  box.className = 'claw-myth';
  box.setAttribute('role', 'status');
  box.innerHTML = `<div class="claw-myth-card"><img alt=""><b></b><span>🔴 신화 등급! 정말 대단해요!</span></div>`;
  box.querySelector('img').src = thumb(doll, false);
  box.querySelector('b').textContent = `👑 ${doll.name}`;
  if (!reduce()) {
    for (let i = 0; i < 40; i++) {
      const s = document.createElement('i');
      s.textContent = ['✨', '🌟', '💖', '🌈', '⭐'][i % 5];
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.animationDelay = Math.random() * 1.5 + 's';
      box.append(s);
    }
  }
  box.addEventListener('click', () => box.remove());
  document.body.append(box);
  setTimeout(() => box.remove(), 5000);
}

function msg(text, ms = 0) {
  const el = $('clawMsg');
  el.textContent = text;
  clearTimeout(msgTimer);
  if (ms) msgTimer = setTimeout(() => { el.textContent = ''; }, ms);
}

// ---------- 화면 칠하기 ----------
function updateUI() {
  const n = left();
  $('clawCoins').innerHTML = '';
  const label = document.createElement('span');
  label.textContent = `오늘 남은 횟수 ${n} / ${PLAYS_PER_DAY}`;
  const coins = document.createElement('span');
  coins.className = 'claw-coin-row';
  coins.setAttribute('aria-hidden', 'true');
  coins.textContent = '🪙'.repeat(n) + '⚪'.repeat(PLAYS_PER_DAY - n);
  $('clawCoins').append(coins, label);
  const busy = claw && claw.state !== 'idle';
  $('clawGo').disabled = busy;
  $('clawGo').classList.toggle('empty', !n);
}

function renderShelf() {
  const box = $('clawShelf');
  box.innerHTML = '';
  const got = DOLLS.filter((d) => save.dolls[d.id]).length;
  $('clawShelfCount').textContent = `(${got}/${DOLLS.length})`;
  for (const d of DOLLS) {
    const rec = save.dolls[d.id];
    const tier = TIERS[d.tier];
    const card = document.createElement('div');
    card.className = `claw-doll tier-${tier.id}` + (rec ? '' : ' locked');
    card.style.setProperty('--tier', tier.color);
    card.innerHTML = `<img alt="" width="60" height="60"><b></b><small></small>`;
    card.querySelector('img').src = thumb(d, !rec);
    card.querySelector('b').textContent = rec ? d.name : '???';
    card.querySelector('small').textContent = `${tier.icon} ${tier.name}${rec ? ` · ×${rec.n}` : ''}`;
    if (rec && save.fresh.includes(d.id)) {
      const nw = document.createElement('span');
      nw.className = 'claw-new';
      nw.textContent = 'NEW';
      card.append(nw);
    }
    card.title = rec ? `${d.name} · ${rec.first}에 처음 뽑았어요` : '아직 못 뽑은 인형이에요';
    box.append(card);
  }
}

function renderOdds() {
  const rows = TIERS.map((t) => {
    const names = DOLLS.filter((d) => d.tier === TIERS.indexOf(t)).map((d) => d.name).join(', ');
    return `<tr style="--tier:${t.color}"><td>${t.icon} ${t.name}</td><td>${t.chance}%</td><td>${Math.round(t.grip * 100)}%</td><td>${names}</td></tr>`;
  }).join('');
  $('clawOdds').innerHTML = `<table class="claw-table"><thead><tr><th>등급</th><th>나올 확률</th><th>잡기 쉬움</th><th>인형</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="claw-note">· 나올 확률: 기계에 새 인형이 들어올 때 그 등급일 확률이에요.<br>· 잡기 쉬움: 높은 등급일수록 조금 더 미끄러워요. 인형 가운데를 노리면 잘 잡혀요!<br>· 3번 연속 놓치면 다음 한 번은 꽉 잡아요 💪</p>`;
}

// ---------- 키보드·버튼 ----------
function hold(btn, dir) {
  const on = (e) => {
    e.preventDefault();
    if (claw.state === 'idle') {
      move = dir;
      claw.x = Math.max(X_MIN, Math.min(X_MAX, claw.x + dir * 8)); // 톡 누르면 조금, 꾹 누르면 쭉
      clawMove(); moveSoundAt = performance.now();
    }
    btn.classList.add('down');
  };
  const off = () => { if (move === dir) move = 0; btn.classList.remove('down'); };
  btn.addEventListener('pointerdown', on);
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(ev, off);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}
function keyOk(e) {
  if (!running || document.querySelector('dialog[open]')) return false;
  const tag = e.target?.tagName;
  return !(tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable);
}

export function initClawRoom() {
  stage = $('clawStage');
  canvas = $('clawCanvas');
  ctx = canvas.getContext('2d');
  hold($('clawLeft'), -1);
  hold($('clawRight'), 1);
  $('clawGo').addEventListener('click', go);
  window.addEventListener('keydown', (e) => {
    if (!keyOk(e)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (claw.state === 'idle') move = e.key === 'ArrowLeft' ? -1 : 1;
    } else if (e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (!e.repeat) go();
    }
  });
  window.addEventListener('keyup', (e) => {
    if ((e.key === 'ArrowLeft' && move === -1) || (e.key === 'ArrowRight' && move === 1)) move = 0;
  });
  window.addEventListener('blur', () => { move = 0; });
  new ResizeObserver(() => { if (running) resize(); }).observe(stage);
  renderOdds();
  // 테스트용 손잡이
  stage.clawTest = {
    setToday: (d) => { testDay = d; if (refill()) updateUI(); },
    moveTo: (x) => { claw.x = Math.max(X_MIN, Math.min(X_MAX, x)); },
    pile: () => pile.map((p) => ({ x: p.x, y: p.y, id: p.doll.id, tier: p.doll.tier })),
    setPile: (ids) => { pile.forEach((p, i) => { if (ids[i]) p.doll = dollOf(ids[i]); }); },
  };
}

function resize() {
  const r = canvas.getBoundingClientRect();
  if (!r.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
}

export function openClaw() {
  load();
  if (!pile.length) fillPile();
  claw = newClaw();
  falling = [];
  move = 0;
  renderShelf();
  // NEW 표시는 한 번 보여 준 다음 방에 다시 들어오면 사라져요
  if (save.fresh.length) { save.fresh = []; store(); }
  updateUI();
  msg('');
  resize();
  if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
}

export function closeClaw() {
  if (!running) return;
  running = false;
  move = 0;
  cancelAnimationFrame(raf);
  // 집게가 움직이던 중이면, 들고 있던 인형은 기계 안으로 돌려놓아요 (횟수는 이미 썼어요)
  if (claw?.held) { pile.push(claw.held); claw.held = null; }
  const pending = falling;
  falling = [];
  for (const f of pending) f.done?.();
  for (const f of falling) f.done?.(); // 상품이 나오며 새로 채워진 인형까지
  falling = [];
}
