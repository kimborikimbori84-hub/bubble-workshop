// =============================================================
// 🌌 별자리 방: 별을 톡톡 이어서 나만의 별자리를 만드는 밤하늘
//
// - ✏️ 내 별자리 만들기: 별을 차례로 누르면 선으로 이어져요 → 이름 붙여 저장
// - 🔭 진짜 별자리 따라 그리기: GUIDES 목록 (새 별자리는 여기에 하나 추가!)
// - 🌠 별똥별: 가끔 지나가요. 누르면 작은 소원 문장 (WISHES에 추가 가능)
// - 📷 하늘 사진 저장: PNG 한 장으로
// 내 별자리는 이 브라우저의 작은 메모장(localStorage)에 저장돼요. 앨범 저장소와는 따로예요.
// =============================================================

import { $, toast, todayStr, uid } from '../../util.js';
import { ting, chime } from '../asmr/sound.js';
import { found, celebrate } from '../../secrets.js';

const STORE_KEY = 'bubble-star-sky'; // [{ id, name, pts:[[x,y]...], path:[번호...], color, date }]
const LINE_COLORS = ['#fff3b8', '#ffd6e0', '#c9f2e0', '#e5dcff', '#d8ecff', '#ffe0cc'];
const STAR_COUNT = 42;
const SHOOT_MIN = 20, SHOOT_MAX = 40;   // 별똥별이 오는 간격(초)
const RABBIT_AT = 3;                    // 🥚 한 번 들어와서 별똥별을 이만큼 잡으면 달토끼!

// 🔭 진짜 별자리: 별 위치(0~1 상자 안)와 이어 그리는 순서
const GUIDES = [
  { id: 'dipper', emoji: '🥄', name: '북두칠성', desc: '국자 모양 일곱 별',
    pts: [[0.02, 0.32], [0.2, 0.26], [0.36, 0.36], [0.5, 0.46], [0.7, 0.42], [0.76, 0.7], [0.54, 0.74]],
    path: [0, 1, 2, 3, 4, 5, 6, 3] },
  { id: 'cassiopeia', emoji: '👑', name: '카시오페이아', desc: 'W 모양 다섯 별',
    pts: [[0.04, 0.3], [0.26, 0.66], [0.48, 0.42], [0.7, 0.7], [0.96, 0.32]],
    path: [0, 1, 2, 3, 4] },
  { id: 'orion', emoji: '🏹', name: '오리온', desc: '허리띠 별 세 개가 나란히',
    pts: [[0.5, 0.02], [0.28, 0.2], [0.72, 0.24], [0.4, 0.5], [0.5, 0.48], [0.6, 0.46], [0.7, 0.88], [0.3, 0.86]],
    path: [7, 3, 4, 5, 6, 5, 2, 0, 1, 3] },
  { id: 'cygnus', emoji: '🦢', name: '백조자리', desc: '날개를 편 십자 모양',
    pts: [[0.5, 0.02], [0.5, 0.4], [0.5, 0.96], [0.1, 0.3], [0.9, 0.5]],
    path: [0, 1, 2, 1, 3, 1, 4] },
];

const WISHES = [
  '오늘 밤 꿈에 좋아하는 사람이 나올 거예요 💭',
  '내일은 웃을 일이 세 번 생길 거예요 😊',
  '맛있는 간식이 짠 하고 나타날 거예요 🍰',
  '작은 용기가 큰 행운을 데려올 거예요 🍀',
  '보고 싶은 사람에게서 연락이 올지도 몰라요 💌',
  '오늘 하루도 정말 수고했어요. 푹 자요 🌙',
  '바라던 일이 살금살금 다가오고 있어요 ✨',
  '따뜻한 이불 속에서 포근한 잠을 잘 거예요 🛏️',
  '좋아하는 노래가 우연히 들려올 거예요 🎶',
  '누군가 당신 덕분에 웃고 있어요 💗',
  '새로운 친구가 생길 거예요 🐣',
  '잃어버린 물건을 찾게 될 거예요 🔍',
  '이번 주에는 하늘이 예쁠 거예요 🌈',
  '마음속 소원이 별처럼 반짝 이루어질 거예요 ⭐',
  '지금 이대로도 충분히 멋져요 🫧',
];

// 같은 씨앗이면 언제나 같은 하늘이 나와요 (별 위치가 바뀌지 않게)
function seeded(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeSky() {
  const rnd = seeded(20261218);
  const stars = [];
  for (let tries = 0; stars.length < STAR_COUNT && tries < 5000; tries++) {
    const x = 0.05 + rnd() * 0.9, y = 0.07 + rnd() * 0.84;
    if (x > 0.8 && y < 0.26) continue; // 달님 자리는 비워 둬요
    if (stars.some((s) => Math.hypot(s.x - x, (s.y - y) * 0.75) < 0.085)) continue;
    stars.push({ x, y, b: 0.45 + rnd() * 0.55, ph: rnd() * Math.PI * 2 });
  }
  return stars;
}
// 배경에 깔리는 아주 작은 별 (누를 수 없어요)
function makeDust() {
  const rnd = seeded(77);
  return Array.from({ length: 140 }, () => ({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 0.8, ph: rnd() * 6 }));
}
const SKY = makeSky();
const DUST = makeDust();

// ---------- 저장 ----------
function loadMine() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE_KEY)) || [];
    return Array.isArray(list) ? list.filter((c) => c && Array.isArray(c.pts) && c.pts.length >= 2) : [];
  } catch { return []; }
}
function saveMine() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(mine)); return true; }
  catch { toast('저장 공간이 모자라서 저장하지 못했어요 😢'); return false; }
}

// ---------- 상태 ----------
let mine = loadMine();
let mode = 'free';          // 'free' | 'trace'
let guide = null;           // 따라 그리는 진짜 별자리
let path = [];              // 지금 잇고 있는 별 번호들
let selected = null;        // 이름을 보여 주는 내 별자리 id
let canvas, ctx, stage, W = 0, H = 0, dpr = 1;
let raf = 0, last = 0, running = false;
let shoot = null, nextShoot = 0, caught = 0, rabbit = 0;
let flash = null;           // 별을 눌렀을 때 퍼지는 동그라미 { x, y, t }
let traceDone = false;
let photoBlob = null, photoUrl = '';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = () => matchMedia('(pointer: coarse)').matches;

// 지금 누를 수 있는 별들 (화면 0~1 좌표)
function activeStars() {
  if (mode === 'trace' && guide) {
    return guide.pts.map(([x, y]) => ({ x: 0.2 + x * 0.6, y: 0.14 + y * 0.7, b: 1, ph: 0 }));
  }
  return SKY;
}

// ---------- 그리기 ----------
function drawSky(g, w, h, t, { photo = false } = {}) {
  const k = Math.min(w, h) / 500;      // 화면 크기에 맞춘 배율
  const still = photo || reduce();
  // 깊은 남색 파스텔 밤하늘
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2a2c5e');
  bg.addColorStop(0.6, '#423f7c');
  bg.addColorStop(1, '#6a5b98');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (const [cx, cy, r, col] of [[0.25, 0.75, 0.5, 'rgba(255,182,214,.16)'], [0.8, 0.35, 0.45, 'rgba(160,200,255,.13)']]) {
    const neb = g.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, r * Math.max(w, h));
    neb.addColorStop(0, col); neb.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = neb; g.fillRect(0, 0, w, h);
  }
  // 작은 별가루
  for (const d of DUST) {
    g.globalAlpha = still ? 0.5 : 0.3 + 0.3 * Math.sin(t * 1.3 + d.ph);
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(d.x * w, d.y * h, d.r * Math.max(1, k), 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  drawMoon(g, w, h, k);

  const tracing = mode === 'trace' && guide && !photo;
  // 저장한 내 별자리 (따라 그리기 중에는 살짝 흐리게)
  for (const c of mine) {
    const sel = c.id === selected;
    drawLines(g, c.pts.map(([x, y]) => [x * w, y * h]), c.color, k, tracing ? 0.25 : sel ? 1 : 0.7, sel ? 1.6 : 1);
    if (photo || sel) labelAt(g, c, w, h, k, sel && !photo);
  }
  // 하늘의 별
  const hot = new Set(path);
  const stars = tracing ? SKY : activeStars();
  stars.forEach((s, i) => {
    const tw = still ? 1 : 0.75 + 0.25 * Math.sin(t * 2.2 + s.ph);
    drawStar(g, s.x * w, s.y * h, (2.2 + 2.6 * s.b) * Math.max(0.85, k) * (coarse() && !photo ? 1.25 : 1), tracing ? 0.25 : s.b * tw, !tracing && hot.has(i));
  });
  // 따라 그리기: 흐린 점선 안내 + 다음 별 반짝
  if (tracing) {
    const gs = activeStars();
    g.save();
    g.setLineDash([6 * k, 8 * k]);
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 2 * k;
    g.beginPath();
    guide.path.forEach((n, i) => { const p = gs[n]; if (i) g.lineTo(p.x * w, p.y * h); else g.moveTo(p.x * w, p.y * h); });
    g.stroke();
    g.restore();
    gs.forEach((s, i) => drawStar(g, s.x * w, s.y * h, 5 * Math.max(0.9, k) * (coarse() ? 1.25 : 1), 1, hot.has(i)));
    const next = traceDone ? null : gs[guide.path[path.length]];
    if (next) {
      const pulse = still ? 0.8 : 0.5 + 0.5 * Math.sin(t * 5);
      g.strokeStyle = `rgba(255,243,184,${0.4 + 0.5 * pulse})`;
      g.lineWidth = 2.5 * k;
      g.beginPath(); g.arc(next.x * w, next.y * h, (14 + 4 * pulse) * Math.max(0.9, k), 0, 7); g.stroke();
    }
  }
  // 지금 잇고 있는 선
  if (path.length && !photo) {
    const st = activeStars();
    drawLines(g, path.map((n) => [st[n].x * w, st[n].y * h]), '#fff3b8', k, 1, 1.5);
  }
  if (flash && !photo) {
    const a = 1 - flash.t / 0.5;
    g.strokeStyle = `rgba(255,243,184,${a})`;
    g.lineWidth = 2 * k;
    g.beginPath(); g.arc(flash.x * w, flash.y * h, (8 + 30 * flash.t) * k, 0, 7); g.stroke();
  }
  if (shoot && !photo) drawShoot(g, w, h, k);
}

function drawStar(g, x, y, r, alpha, hot) {
  const glow = g.createRadialGradient(x, y, 0, x, y, r * 4);
  glow.addColorStop(0, `rgba(255,250,225,${0.55 * alpha})`);
  glow.addColorStop(1, 'rgba(255,250,225,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(x, y, r * 4, 0, 7); g.fill();
  g.fillStyle = hot ? '#fff3b8' : `rgba(255,255,255,${Math.min(1, 0.35 + alpha)})`;
  g.beginPath(); g.arc(x, y, r * (hot ? 1.3 : 1), 0, 7); g.fill();
  if (alpha > 0.85 || hot) { // 밝은 별은 반짝 십자
    g.strokeStyle = `rgba(255,255,255,${0.5 * alpha})`;
    g.lineWidth = Math.max(1, r * 0.35);
    g.beginPath();
    g.moveTo(x - r * 2.6, y); g.lineTo(x + r * 2.6, y);
    g.moveTo(x, y - r * 2.6); g.lineTo(x, y + r * 2.6);
    g.stroke();
  }
}

function drawLines(g, pts, color, k, alpha, width) {
  if (pts.length < 2) return;
  g.save();
  g.globalAlpha = alpha;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = color; g.shadowBlur = 10 * k;
  g.strokeStyle = color;
  g.lineWidth = 2.4 * k * width;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.restore();
}

function labelAt(g, c, w, h, k, big) {
  const xs = c.pts.map((p) => p[0] * w), ys = c.pts.map((p) => p[1] * h);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  let y = Math.min(...ys) - 18 * k;
  if (y < 20 * k) y = Math.max(...ys) + 26 * k;
  const size = Math.max(13, (big ? 17 : 14) * k);
  g.font = `${size}px Jua, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const text = `⭐ ${c.name}`;
  const tw = g.measureText(text).width + size * 1.2;
  const lx = Math.min(w - tw / 2 - 4, Math.max(tw / 2 + 4, x));
  g.fillStyle = 'rgba(255,255,255,.88)';
  roundRect(g, lx - tw / 2, y - size * 0.85, tw, size * 1.7, size * 0.85);
  g.fill();
  g.fillStyle = '#5b4b5a';
  g.fillText(text, lx, y + 1);
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function drawMoon(g, w, h, k) {
  const x = w * 0.9, y = h * 0.13, r = 26 * Math.max(0.8, k);
  const glow = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,243,184,.35)'); glow.addColorStop(1, 'rgba(255,243,184,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * 2.6, 0, 7); g.fill();
  g.fillStyle = '#fff3b8';
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(240,215,140,.5)'; // 달 얼룩
  for (const [dx, dy, dr] of [[-0.3, -0.2, 0.18], [0.25, 0.25, 0.14], [0.1, -0.35, 0.09]]) {
    g.beginPath(); g.arc(x + dx * r, y + dy * r, dr * r, 0, 7); g.fill();
  }
  if (rabbit > 0) { // 🥚 달토끼
    const hop = reduce() ? 0 : Math.abs(Math.sin(rabbit * 5)) * 6 * k;
    g.font = `${r * 1.1}px sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🐰', x, y - hop);
  }
}

function drawShoot(g, w, h, k) {
  const { x, y, dx, dy, a } = shootPos();
  const len = 120 * k;
  const tail = g.createLinearGradient(x * w, y * h, x * w - dx * len, y * h - dy * len);
  tail.addColorStop(0, `rgba(255,255,255,${a})`);
  tail.addColorStop(1, 'rgba(255,255,255,0)');
  g.strokeStyle = tail; g.lineWidth = 3 * k; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x * w, y * h); g.lineTo(x * w - dx * len, y * h - dy * len); g.stroke();
  drawStar(g, x * w, y * h, 3.5 * k, a, true);
}

// 별똥별 머리 위치 (화면 0~1 좌표)
function shootPos() {
  const s = shoot;
  const p = reduce() ? 0.5 : Math.min(1, s.t / s.dur);
  const x = s.x0 + (s.x1 - s.x0) * p, y = s.y0 + (s.y1 - s.y0) * p;
  const L = Math.hypot((s.x1 - s.x0) * W, (s.y1 - s.y0) * H) || 1;
  const a = reduce() ? Math.min(1, s.t, s.dur - s.t) : Math.min(1, (s.dur - s.t) * 3);
  return { x, y, dx: ((s.x1 - s.x0) * W) / L, dy: ((s.y1 - s.y0) * H) / L, a: Math.max(0, a) };
}

function spawnShoot() {
  const x0 = 0.15 + Math.random() * 0.5, y0 = 0.05 + Math.random() * 0.25;
  // 움직임 줄이기: 날아가지 않고 한 자리에서 천천히 나타났다 사라져요
  shoot = { x0, y0, x1: x0 + 0.35, y1: y0 + 0.28, t: 0, dur: reduce() ? 4 : 1.8 };
}

// ---------- 움직임 ----------
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!document.hidden) {
    nextShoot -= dt;
    if (!shoot && nextShoot <= 0) { spawnShoot(); nextShoot = SHOOT_MIN + Math.random() * (SHOOT_MAX - SHOOT_MIN); }
  }
  if (shoot && (shoot.t += dt) >= shoot.dur) shoot = null;
  if (flash && (flash.t += dt) >= 0.5) flash = null;
  if (rabbit > 0) rabbit += dt;
  drawSky(ctx, W, H, now / 1000);
  stage.dataset.shoot = shoot ? '1' : '0'; // 테스트용
  raf = requestAnimationFrame(tick);
}

function resize() {
  const r = canvas.getBoundingClientRect();
  if (!r.width) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = r.width; H = r.height;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ---------- 누르기 ----------
function onDown(e) {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  // 1) 별똥별 잡기 (넉넉하게)
  if (shoot) {
    const s = shootPos();
    if (Math.hypot(s.x * W - px, s.y * H - py) < (coarse() ? 60 : 45)) return catchShoot(s);
  }
  // 2) 별 누르기
  const stars = activeStars();
  const hit = coarse() ? 28 : 20;
  let best = -1, bd = hit;
  stars.forEach((s, i) => { const d = Math.hypot(s.x * W - px, s.y * H - py); if (d < bd) { bd = d; best = i; } });
  if (best >= 0) return tapStar(best);
  // 3) 내 별자리 선 누르기 → 이름 보기
  const c = mine.slice().reverse().find((m) => m.pts.some((p, i) => i && segDist(px, py, m.pts[i - 1], p) < (coarse() ? 18 : 12)));
  select(c ? c.id : null);
}
function segDist(px, py, a, b) {
  const ax = a[0] * W, ay = a[1] * H, bx = b[0] * W, by = b[1] * H;
  const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
}

function tapStar(i) {
  const s = activeStars()[i];
  if (mode === 'trace') {
    if (traceDone) return;
    const want = guide.path[path.length];
    if (i !== want) { info('반짝이는 동그라미 별을 눌러 봐요 ✨'); return; }
  } else if (path[path.length - 1] === i) return; // 같은 별을 두 번 연달아 누르면 그대로
  path.push(i);
  flash = { x: s.x, y: s.y, t: 0 };
  ting(path.length - 1);
  navigator.vibrate?.(8);
  if (mode === 'trace' && path.length === guide.path.length) {
    traceDone = true;
    chime();
    celebrate(stage, { text: `🎉 ${guide.name} 완성!`, emojis: ['⭐', '✨', '🌟'] });
  }
  paintTools();
}

function catchShoot(s) {
  shoot = null;
  chime();
  caught++;
  const wish = WISHES[Math.floor(Math.random() * WISHES.length)];
  const box = document.createElement('div');
  box.className = 'wish-pop';
  box.textContent = '🌠 ' + wish;
  box.style.left = Math.min(80, Math.max(20, s.x * 100)) + '%';
  box.style.top = Math.min(75, Math.max(18, s.y * 100)) + '%';
  stage.querySelector(':scope > .wish-pop')?.remove();
  stage.append(box);
  setTimeout(() => box.remove(), 4000);
  if (caught >= RABBIT_AT && !rabbit) { // 🥚 달토끼 등장!
    rabbit = 0.001;
    found('star-rabbit'); // 기록은 바로 남기고, 축하는 달토끼가 나온 뒤에
    setTimeout(() => {
      celebrate(stage, { text: '🐰 달토끼가 소원을 다 들어준대요!', emojis: ['🌙', '🐰', '⭐'] });
    }, 1200);
  }
}

// ---------- 버튼과 목록 ----------
function info(text) { $('starInfo').textContent = text; }

function paintTools() {
  const free = mode === 'free';
  $('starUndoBtn').disabled = !path.length || (!free && traceDone);
  $('starClearBtn').disabled = !path.length;
  $('starDoneBtn').hidden = !free;
  $('starDoneBtn').disabled = path.length < 2;
  if (free) {
    info(path.length ? `별 ${path.length}개를 이었어요` : '');
    $('starHint').textContent = '👆 별을 차례로 톡톡 눌러 이어 보세요. 다 이었으면 ✨ 다 이었어요! 가끔 지나가는 🌠 별똥별도 눌러 봐요.';
  } else {
    info(traceDone ? `🎉 ${guide.name} 완성!` : `${guide.emoji} ${guide.name} · ${path.length} / ${guide.path.length}`);
    $('starHint').textContent = `👆 반짝이는 동그라미 별을 차례로 눌러 ${guide.name}을(를) 그려 보세요. 흐린 점선이 길잡이예요.`;
  }
}

function paintChips() {
  const box = $('starChips');
  box.innerHTML = '';
  $('starCount').textContent = mine.length ? `(${mine.length})` : '';
  if (!mine.length) {
    box.innerHTML = '<p class="star-empty">아직 없어요. 별을 이어서 첫 별자리를 만들어 봐요! 🌟</p>';
    return;
  }
  for (const c of mine) {
    const chip = document.createElement('span');
    chip.className = 'star-chip' + (c.id === selected ? ' active' : '');
    chip.style.setProperty('--line', c.color);
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'star-chip-name';
    name.textContent = `⭐ ${c.name}`;
    name.title = `${c.date} 에 만들었어요`;
    name.addEventListener('click', () => select(c.id === selected ? null : c.id));
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'star-chip-del';
    del.textContent = '🗑️';
    del.setAttribute('aria-label', `${c.name} 지우기`);
    del.addEventListener('click', () => {
      if (!confirm(`"${c.name}"을(를) 하늘에서 지울까요?`)) return;
      mine = mine.filter((m) => m.id !== c.id);
      if (selected === c.id) selected = null;
      saveMine();
      paintChips();
      toast(`🌙 ${c.name}을(를) 지웠어요`);
    });
    chip.append(name, del);
    box.append(chip);
  }
}

function select(id) {
  selected = id;
  paintChips();
  const c = mine.find((m) => m.id === id);
  if (c && mode === 'free' && !path.length) info(`⭐ ${c.name} · ${c.date}`);
  else if (!c) paintTools();
}

function setMode(m, g) {
  mode = m;
  guide = m === 'trace' ? (g || guide || GUIDES[0]) : null;
  path = []; traceDone = false; selected = null;
  document.querySelectorAll('.star-mode').forEach((b) => {
    const on = b.dataset.mode === m;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('starGuides').hidden = m !== 'trace';
  $('starGuides').querySelectorAll('.star-guide').forEach((b) => b.classList.toggle('active', guide && b.dataset.guide === guide.id));
  paintTools();
  paintChips();
}

// 이름 붙이기 창 → 이름(또는 취소하면 null)
function askName() {
  const dlg = $('starNameDialog'), input = $('starNameInput');
  input.value = '';
  return new Promise((resolve) => {
    const stop = new AbortController();
    const end = (v) => { stop.abort(); if (dlg.open) dlg.close(); resolve(v); };
    const ok = () => { const v = input.value.trim(); if (!v) { input.focus(); toast('이름을 적어 주세요 ✏️'); return; } end(v); };
    $('starNameOkBtn').addEventListener('click', ok, { signal: stop.signal });
    $('starNameCancelBtn').addEventListener('click', () => end(null), { signal: stop.signal });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok(); } }, { signal: stop.signal });
    dlg.addEventListener('close', () => end(null), { signal: stop.signal });
    dlg.showModal();
    input.focus();
  });
}

async function finishFree() {
  if (path.length < 2) return;
  const name = await askName();
  if (!name) return;
  const pts = path.map((n) => [+SKY[n].x.toFixed(4), +SKY[n].y.toFixed(4)]);
  const c = { id: uid(), name, pts, path: path.slice(), color: LINE_COLORS[mine.length % LINE_COLORS.length], date: todayStr() };
  mine.push(c);
  if (!saveMine()) { mine.pop(); return; }
  path = [];
  chime();
  selected = c.id;
  paintTools();
  paintChips();
  info(`⭐ ${c.name}`);
  celebrate(stage, { text: `⭐ ${name} 탄생!`, emojis: ['⭐', '✨', '💫'] });
}

// ---------- 📷 사진 ----------
async function makePhoto() {
  try { await document.fonts?.load('20px Jua'); } catch { /* 글씨체가 없어도 괜찮아요 */ }
  const w = 1600, h = Math.round(1600 * Math.min(1.6, Math.max(0.55, H / W || 0.6)));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const saveMode = mode, saveGuide = guide;
  mode = 'free'; guide = null;   // 사진에는 내 별자리만 담아요
  drawSky(g, w, h, 0, { photo: true });
  mode = saveMode; guide = saveGuide;
  const k = Math.min(w, h) / 500;
  g.font = `${18 * k}px Jua, sans-serif`;
  g.textAlign = 'right'; g.textBaseline = 'bottom';
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.fillText(`🫧 방울방울 공방 · 별자리 하늘 · ${todayStr()}`, w - 20 * k, h - 14 * k);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('사진을 못 만들었어요'))), 'image/png'));
}
const photoName = () => `별자리하늘-${todayStr()}.png`;

async function savePhoto() {
  try {
    photoBlob = await makePhoto();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(photoBlob);
    const a = document.createElement('a');
    a.href = photoUrl; a.download = photoName();
    document.body.append(a); a.click(); a.remove();
    toast('📷 별자리 하늘을 사진으로 저장했어요!');
  } catch { toast('사진을 만들지 못했어요. 다시 한 번 눌러 주세요 🙏'); }
}
async function sharePhoto() {
  try {
    const blob = await makePhoto();
    await navigator.share({ files: [new File([blob], photoName(), { type: 'image/png' })], title: '방울방울 별자리 하늘' });
  } catch (e) {
    if (e?.name !== 'AbortError') toast('공유가 안 됐어요. 📷 하늘 사진 저장으로 저장해 주세요');
  }
}

// ---------- 방 열기/닫기 ----------
export function initStarsRoom() {
  stage = $('starStage');
  canvas = $('starCanvas');
  ctx = canvas.getContext('2d');
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  new ResizeObserver(() => { if (running) resize(); }).observe(stage);

  document.querySelectorAll('.star-mode').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  const gbox = $('starGuides');
  for (const g of GUIDES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn small star-guide';
    b.dataset.guide = g.id;
    b.textContent = `${g.emoji} ${g.name}`;
    b.title = g.desc;
    b.addEventListener('click', () => setMode('trace', g));
    gbox.append(b);
  }
  $('starUndoBtn').addEventListener('click', () => { path.pop(); traceDone = false; paintTools(); });
  $('starClearBtn').addEventListener('click', () => { path = []; traceDone = false; paintTools(); });
  $('starDoneBtn').addEventListener('click', finishFree);
  $('starPhotoBtn').addEventListener('click', savePhoto);
  const canShare = !!navigator.canShare && (() => { try { return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; } })();
  $('starShareBtn').hidden = !canShare;
  $('starShareBtn').addEventListener('click', sharePhoto);
  // 테스트용 손잡이: 별똥별 바로 부르기
  stage.spawnShootingStar = () => { spawnShoot(); };
  stage.starPoints = () => activeStars().map((st) => [st.x * W, st.y * H]);
  stage.shootPoint = () => (shoot ? (({ x, y }) => [x * W, y * H])(shootPos()) : null);
  setMode('free');
}

export function openStars() {
  mine = loadMine();
  caught = 0; rabbit = 0; shoot = null;
  nextShoot = 6 + Math.random() * 6; // 들어오고 조금 뒤 첫 별똥별
  setMode(mode, guide);
  resize();
  if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
}

export function closeStars() {
  if (!running) return;
  running = false;
  cancelAnimationFrame(raf);
  shoot = null;
  if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = ''; }
}
