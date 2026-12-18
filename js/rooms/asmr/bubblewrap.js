// =============================================================
// 🫧 뽁뽁이 (에어캡)
// - 동그란 방울이 엇갈려 줄지어 있어요
// - 톡 누르면 "뽁!" 하고 터져서 납작해져요
// - 손가락으로 쭉 문지르면 지나간 방울이 연달아 "뽁뽁뽁"
// - 가끔 있는 단단한 방울(조금 진한 색)은 "뿍" 하고 버텨요.
//   0.5초 꾹 누르고 있으면 "빠악!" 하고 터져요
// - 다 터뜨리면 새 판이 "쓱" 밀려 들어와요 (🔁 새 판 버튼도 있어요)
// =============================================================

import { bbok, bbuk, bbak, swish } from './sound.js';
import { found, celebrate } from '../../secrets.js';

const HARD_HOLD = 0.5;      // 단단한 방울: 꾹 눌러야 하는 시간(초)
const HARD_RATIO = 0.08;    // 단단한 방울 비율
const MIN_D = 44;          // 방울 지름 최소 (손가락으로 누르기 편한 크기)
const SOUND_GAP = 28;       // 빨리 문지를 때 소리 사이 최소 간격(ms)

export function mount(stage, { color }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'toy-canvas';
  canvas.setAttribute('aria-label', '뽁뽁이. 방울을 눌러서 터뜨려 보세요');
  stage.append(canvas);
  const g = canvas.getContext('2d');

  // 남은 방울 수 + 새 판 버튼 (무대 위 오른쪽 위)
  const hud = document.createElement('div');
  hud.className = 'bw-hud';
  hud.innerHTML = '<span class="bw-left" aria-live="polite"></span><button type="button" class="btn small bw-new">🔁 새 판</button>';
  stage.append(hud);
  const leftEl = hud.querySelector('.bw-left');
  hud.querySelector('.bw-new').addEventListener('click', () => newSheet());

  let fill = color;
  let W = 0, H = 0, dpr = 1;
  let sheet = null;        // 지금 판 { bubbles, d }
  let leaving = null;      // 밀려 나가는 예전 판
  let slide = 1;           // 0 → 1: 새 판이 들어오는 정도
  let doneT = -1;          // 다 터뜨린 뒤 지난 시간
  const bits = [];         // 터질 때 튀는 공기 조각
  const hands = new Map();
  let lastSound = 0, raf = 0, last = performance.now();
  let loveT = 0; // 남은 방울이 하트 색으로 반짝이는 시간
  const timers = new Set(); // 조금 늦게 나는 소리 (장난감을 떠나면 취소)

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const changed = Math.abs(r.width - W) > 2 || Math.abs(r.height - H) > 2;
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!sheet || changed) sheet = makeSheet(); // 화면 크기가 바뀌면 판을 새로 맞춰요
  }

  // 방울 배치: 줄마다 반 칸씩 엇갈리게
  function makeSheet() {
    const pad = 16, top = 46; // 위쪽은 남은 수/버튼 자리
    // 방울 수 목표: 휴대폰 40개쯤, 컴퓨터 60개쯤
    // 방울 크기를 조금씩 바꿔 가며 목표에 가장 가까운 크기를 골라요.
    // 손가락으로 누르기 편하게 방울은 44px보다 작아지지 않아요.
    const target = W < 600 ? 40 : 60;
    const grid = (d) => {
      const stepX = d * 1.08, stepY = d * 0.94;
      const cols = Math.max(3, Math.floor((W - pad * 2 - stepX / 2) / stepX));
      const rows = Math.max(3, Math.floor((H - pad - top) / stepY));
      return { d, stepX, stepY, cols, rows };
    };
    let best = grid(MIN_D);
    for (let d = MIN_D; d <= 110; d += 0.5) {
      const t = grid(d);
      if (Math.abs(t.cols * t.rows - target) < Math.abs(best.cols * best.rows - target)) best = t;
    }
    const { d, stepX, stepY, cols, rows } = best;
    const offX = (W - (cols - 1) * stepX - stepX / 2) / 2;
    const offY = top + (H - top - pad - (rows - 1) * stepY) / 2;
    const bubbles = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        bubbles.push({
          x: offX + col * stepX + (row % 2 ? stepX / 2 : 0),
          y: offY + row * stepY,
          r: d / 2 * (0.94 + Math.random() * 0.06),
          row, col, popped: false, hard: false, press: 0, hold: 0, popT: 0, seed: Math.random() * 6.28,
        });
      }
    }
    // 단단한 방울 몇 개 (최소 2개)
    const hardN = Math.max(2, Math.round(bubbles.length * HARD_RATIO));
    for (let i = 0; i < hardN; i++) bubbles[Math.floor(Math.random() * bubbles.length)].hard = true;
    return { bubbles, d };
  }

  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  function newSheet() {
    hands.clear();
    leaving = reduce ? null : sheet;
    sheet = makeSheet();
    slide = reduce ? 1 : 0;
    doneT = -1;
    swish();
  }

  // ---------- 터뜨리기 ----------
  function popBubble(b, big = false) {
    if (b.popped) return;
    b.popped = true;
    b.popT = 0;
    const now = performance.now();
    if (big) bbak();
    else if (now - lastSound >= SOUND_GAP) { bbok(Math.min(1, b.r / 40)); lastSound = now; }
    else { // 너무 빨라도 소리가 뭉개지지 않게 살짝 뒤에
      const id = setTimeout(() => { timers.delete(id); bbok(Math.random()); }, SOUND_GAP);
      timers.add(id);
    }
    navigator.vibrate?.(big ? 25 : 8);
    if (!reduce) {
      const n = big ? 9 : 5;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (big ? 160 : 90) + Math.random() * 90;
        bits.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.35 + Math.random() * 0.2 });
      }
    }
    if (sheet.bubbles.every((x) => x.popped)) doneT = 0;
  }

  function bubbleAt(x, y) {
    if (slide < 1) return null;
    let best = null, bd = Infinity;
    for (const b of sheet.bubbles) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < b.r * 1.05 && d < bd) { best = b; bd = d; }
    }
    return best;
  }

  // 손가락이 방울 위에 올라왔을 때
  function touchBubble(h, b) {
    h.on = b;
    if (!b || b.popped) return;
    if (b.hard) { b.hold = 0; bbuk(); navigator.vibrate?.(5); }
    else { popBubble(b); h.popped?.push(b); checkRow(h, b); }
  }

  // 🥚 비밀: 한 줄을 왼쪽부터 끝까지 한 번에 쭉 터뜨리면 "뽁뽁 사랑해"
  // (단단한 방울은 건너뛰어도 돼요)
  function checkRow(h, b) {
    const row = sheet.bubbles.filter((x) => x.row === b.row && !x.hard);
    const mine = h.popped.filter((x) => x.row === b.row && !x.hard);
    if (mine.length !== row.length || row.length < 3) return;
    if (!mine.every((x, i) => i === 0 || x.col > mine[i - 1].col)) return; // 왼쪽 → 오른쪽 순서
    if (mine[0].col !== Math.min(...row.map((x) => x.col))) return;
    found('wrap-row');
    loveT = 2.6;
    celebrate(stage, { text: '뽁뽁 사랑해 💕', emojis: ['💕', '💗', '🫧'] });
  }

  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  function down(e) {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = local(e);
    const h = { x, y, on: null, popped: [] }; // popped: 이 손가락이 한 번에 터뜨린 방울
    hands.set(e.pointerId, h);
    touchBubble(h, bubbleAt(x, y));
  }

  function move(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    const { x, y } = local(e);
    // 빨리 문질러도 사이에 있는 방울을 놓치지 않게 잘게 나눠서 봐요
    const steps = Math.max(1, Math.ceil(Math.hypot(x - h.x, y - h.y) / (sheet.d * 0.3)));
    for (let i = 1; i <= steps; i++) {
      const b = bubbleAt(h.x + ((x - h.x) * i) / steps, h.y + ((y - h.y) * i) / steps);
      if (b !== h.on) touchBubble(h, b);
    }
    h.x = x; h.y = y;
  }

  function up(e) {
    const h = hands.get(e.pointerId);
    if (h?.on) h.on.hold = 0;
    hands.delete(e.pointerId);
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- 움직임 ----------
  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    const pressed = new Set();
    hands.forEach((h) => { if (h.on && !h.on.popped) pressed.add(h.on); });
    for (const b of sheet.bubbles) {
      const target = pressed.has(b) ? (b.hard ? 0.35 + 0.65 * Math.min(1, b.hold / HARD_HOLD) : 1) : 0;
      b.press += (target - b.press) * Math.min(1, dt * 18);
      if (pressed.has(b) && b.hard) {
        b.hold += dt;
        if (b.hold >= HARD_HOLD) popBubble(b, true); // 꾹 0.5초 → 빠악!
      }
      if (b.popped) b.popT = Math.min(1, b.popT + dt * 6);
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9;
      if (p.t > p.life) bits.splice(i, 1);
    }
    loveT = Math.max(0, loveT - dt);
    if (slide < 1) { slide = Math.min(1, slide + dt / 0.55); if (slide >= 1) leaving = null; }
    if (doneT >= 0) {
      doneT += dt;
      if (doneT > 1.3) newSheet(); // 다 터뜨리면 잠깐 축하하고 새 판
    }

    const left = sheet.bubbles.filter((b) => !b.popped).length;
    leftEl.textContent = left ? `남은 방울 ${left}` : '🎉 다 터뜨렸어!';
    stage.dataset.left = String(left);                                     // 테스트용
    stage.dataset.hard = String(sheet.bubbles.filter((b) => b.hard && !b.popped).length);
    stage.dataset.total = String(sheet.bubbles.length);
    draw();
    raf = requestAnimationFrame(tick);
  }

  // ---------- 그리기 ----------
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const e = 1 - Math.pow(1 - slide, 3);
    if (leaving) drawSheet(leaving, -W * e);
    drawSheet(sheet, W * (1 - e));
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (const p of bits) {
      g.globalAlpha = 1 - p.t / p.life;
      g.beginPath(); g.arc(p.x, p.y, 2.5, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (doneT >= 0) {
      g.globalAlpha = Math.min(1, doneT * 4);
      g.font = `${Math.round(Math.min(W, H) * 0.09)}px Jua, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = '#fff'; g.strokeText('🎉 다 터뜨렸어!', W / 2, H / 2);
      g.fillStyle = '#ff7aa2'; g.fillText('🎉 다 터뜨렸어!', W / 2, H / 2);
      g.globalAlpha = 1;
    }
  }

  function drawSheet(s, ox) {
    g.save();
    g.translate(ox, 0);
    // 비닐 판
    const m = 8;
    g.fillStyle = toRgba(mix(fill, '#ffffff', 0.35), 0.55);
    roundRect(m, m, W - m * 2, H - m * 2, 22); g.fill();
    g.strokeStyle = toRgba(mix(fill, '#5b4b5a', 0.25), 0.25); g.lineWidth = 2; g.stroke();
    for (const b of s.bubbles) b.popped ? drawPopped(b) : drawBubble(b);
    g.restore();
  }

  function drawBubble(b) {
    const sq = 1 - 0.14 * b.press;
    const r = b.r;
    let base = b.hard ? mix(fill, '#5b4b5a', 0.12) : fill;
    if (loveT > 0) base = mix(base, '#ff8fab', 0.45 * Math.min(1, loveT) * (0.6 + 0.4 * Math.sin(b.seed + loveT * 8)));
    g.save();
    g.translate(b.x, b.y);
    g.scale(1 + 0.06 * b.press, sq);
    // 그림자
    g.fillStyle = 'rgba(91,75,90,.10)';
    g.beginPath(); g.ellipse(0, r * 0.12, r, r * 0.95, 0, 0, Math.PI * 2); g.fill();
    // 방울
    const gr = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, 'rgba(255,255,255,.95)');
    gr.addColorStop(0.55, toRgba(mix(base, '#ffffff', 0.45), 0.85));
    gr.addColorStop(1, toRgba(mix(base, '#5b4b5a', 0.08), 0.9));
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = toRgba(mix(base, '#5b4b5a', 0.3), b.hard ? 0.55 : 0.3);
    g.lineWidth = b.hard ? 2.5 : 1.5;
    g.stroke();
    if (b.hard) { // 단단한 방울은 안쪽 테두리가 하나 더
      g.strokeStyle = toRgba(mix(base, '#ffffff', 0.6), 0.8); g.lineWidth = 1.5;
      g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.stroke();
    }
    // 반짝
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = Math.max(2, r * 0.12); g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, r * 0.62, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.arc(r * 0.32, -r * 0.42, r * 0.07, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // 터진 방울: 납작하고 주름진 모양
  function drawPopped(b) {
    const k = b.popT;
    const r = b.r * (1.02 - 0.08 * k);
    g.save();
    g.translate(b.x, b.y);
    g.beginPath();
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.86 + 0.14 * Math.sin(a * 3 + b.seed) * k);
      i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    g.fillStyle = toRgba(mix(fill, '#ffffff', 0.55), 0.55);
    g.fill();
    g.strokeStyle = toRgba(mix(fill, '#5b4b5a', 0.3), 0.3); g.lineWidth = 1.2; g.stroke();
    // 주름
    g.strokeStyle = toRgba(mix(fill, '#5b4b5a', 0.35), 0.35 * k); g.lineWidth = 1.2; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = b.seed + i * 2.1;
      g.beginPath();
      g.moveTo(Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15);
      g.quadraticCurveTo(Math.cos(a + 0.4) * r * 0.45, Math.sin(a + 0.4) * r * 0.45, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
      g.stroke();
    }
    g.restore();
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  raf = requestAnimationFrame(tick);

  return {
    setColor(c) { fill = c; },
    destroy() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      ro.disconnect();
      canvas.remove();
      hud.remove();
      ['left', 'hard', 'total'].forEach((k) => delete stage.dataset[k]);
    },
  };
}

function rgb(hex) { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) {
  const x = a.startsWith('rgb') ? a.match(/\d+/g).map(Number) : rgb(a);
  const y = rgb(b);
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
function toRgba(s, a) { return s.replace('rgb(', 'rgba(').replace(')', `, ${a})`); }
