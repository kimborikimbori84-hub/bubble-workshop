// =============================================================
// 🫠 슬랑이 (슬라임)
// - 잡고 끌면 쭉 늘어나요. 몸통과 이어진 부분은 가늘어져요  → "쫀득쫀득"
// - 두 손가락으로 양쪽을 잡고 벌려도 돼요
// - 움직이지 않고 꾹꾹 누르면 주무르기: 오목해지고 옆이 불룩해져요
//   주무르는 동안 공기방울이 생겼다가 터져요                → "뽀각"
// - 놓으면 "착" 돌아가 붙고, 천천히 흘러서 동그랗게 모여요
//
// 만드는 방법: 테두리 점 80개를 고무줄처럼 이어요.
//   - 집 스프링: 점마다 원래 자리로 아주 약하게 끌려가요 (천천히 흐르기)
//   - 이웃 스프링: 옆 점들과 매끈하게 이어져요
//   - 끈적함: 움직임이 금방 느려져요
// =============================================================

import { createStretchSound, chak, pop } from './sound.js';
import { found, celebrate } from '../../secrets.js';

const N = 80;
const DRAG_START = 14;     // 이만큼(px) 움직이면 "주무르기"가 "잡아 늘리기"로 바뀌어요
const VISCOSITY = 7;       // 끈적함 (클수록 느릿느릿)
const HOME = 5;            // 원래 모양으로 흐르는 힘 (작을수록 천천히)
const SNAP = 70;           // 놓은 직후 "착" 붙는 힘
const NEIGHBOR = 60;       // 이웃 점끼리 매끈하게
const GRAB = 140;          // 잡은 부분이 손가락을 따라가는 힘
const SIGMA = 7;           // 잡았을 때 함께 끌려오는 범위 (점 개수)

export function mount(stage, { color }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'toy-canvas';
  canvas.setAttribute('aria-label', '슬랑이. 잡아서 늘리거나 꾹꾹 주물러 보세요');
  stage.append(canvas);
  const g = canvas.getContext('2d');

  let W = 0, H = 0, dpr = 1, R = 100;
  let medalCool = 0; // 메달이 너무 자주 나오지 않게
  let fill = color;
  let home = { x: 0, y: 0 };
  let rest = [];                       // 원래 자리
  let pts = [];                        // 지금 자리 { x, y, vx, vy }
  const hands = new Map();             // 손가락마다 { mode: 'knead'|'grab', ... }
  let snap = 0;                        // "착" 타이머
  const bubbles = [];                  // 공기방울
  const glitter = makeGlitter();
  const stretchSound = createStretchSound();
  let raf = 0, last = performance.now();

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    R = Math.min(W * 0.26, H * 0.3);
    home = { x: W / 2, y: H * 0.62 };
    rest = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      const sn = Math.sin(th);
      rest.push({ x: home.x + Math.cos(th) * R * 1.3, y: home.y + sn * (sn < 0 ? R * 0.78 : R * 0.42) });
    }
    pts = rest.map((p) => ({ x: p.x, y: p.y, vx: 0, vy: 0 }));
    hands.clear();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // ---------- 도우미 ----------
  const centroid = () => {
    let x = 0, y = 0;
    for (const p of pts) { x += p.x; y += p.y; }
    return { x: x / N, y: y / N };
  };
  function inside(x, y) {
    let c = false;
    for (let i = 0, j = N - 1; i < N; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  function nearestIndex(x, y) {
    let best = 0, bd = Infinity;
    pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = i; } });
    return { i: best, dist: Math.sqrt(bd) };
  }
  const ringDist = (a, b) => { const d = Math.abs(a - b) % N; return Math.min(d, N - d); };

  // ---------- 움직임 계산 ----------
  function step(dt) {
    const kHome = HOME + SNAP * snap;
    const forces = pts.map(() => ({ x: 0, y: 0 }));

    for (let i = 0; i < N; i++) {
      const p = pts[i], r = rest[i], f = forces[i];
      // 원래 자리로 (천천히 흐르기)
      f.x += (r.x - p.x) * kHome;
      f.y += (r.y - p.y) * kHome;
      // 이웃과 매끈하게
      const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
      f.x += ((a.x + b.x) / 2 - p.x) * NEIGHBOR;
      f.y += ((a.y + b.y) / 2 - p.y) * NEIGHBOR;
    }

    hands.forEach((h) => {
      if (h.mode === 'grab') {
        const dx = h.x - h.sx, dy = h.y - h.sy;
        const len = Math.hypot(dx, dy) || 1;
        const thin = Math.min(0.75, len / (R * 2.2));
        const ux = dx / len, uy = dy / len;               // 늘리는 방향
        const c = h.c0;
        for (let i = 0; i < N; i++) {
          const w = h.w[i];
          if (w < 0.01) continue;
          let ax = h.p0[i].x + w * dx;
          let ay = h.p0[i].y + w * dy;
          // 가운데쯤(반만 끌려오는 점)은 늘리는 방향 축으로 모여서 가늘어져요
          const along = (ax - c.x) * ux + (ay - c.y) * uy;
          const px = c.x + along * ux, py = c.y + along * uy;
          const squeeze = thin * 4 * w * (1 - w);
          ax += (px - ax) * squeeze;
          ay += (py - ay) * squeeze;
          forces[i].x += (ax - pts[i].x) * GRAB * w;
          forces[i].y += (ay - pts[i].y) * GRAB * w;
        }
      } else if (h.mode === 'knead') {
        // 누른 곳 근처 테두리를 바깥으로 밀어 불룩하게
        for (let i = 0; i < N; i++) {
          const p = pts[i];
          const dx = p.x - h.x, dy = p.y - h.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > R * 1.3) continue;
          const push = h.p * (1 - d / (R * 1.3)) * R * 0.9;
          forces[i].x += (dx / d) * push;
          forces[i].y += (dy / d) * push;
        }
      }
    });

    const damp = Math.exp(-VISCOSITY * dt);
    for (let i = 0; i < N; i++) {
      const p = pts[i], f = forces[i];
      p.vx = (p.vx + f.x * dt) * damp;
      p.vy = (p.vy + f.y * dt) * damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    // 잘게 나눠 계산하면 더 안정적이에요
    for (let k = 0; k < 3; k++) step(dt / 3);
    snap = Math.max(0, snap - dt / 0.35);

    // 늘리는 빠르기 → 쫀득 소리
    let speed = 0, stretch = 0;
    hands.forEach((h) => {
      if (h.mode === 'grab') {
        speed = Math.max(speed, h.speed);
        stretch = Math.max(stretch, Math.hypot(h.x - h.sx, h.y - h.sy) / R);
      }
      if (h.mode === 'knead') {
        h.p += (1 - h.p) * 3 * dt;
        h.bubbleIn -= dt * (1 + h.rub * 3);
        if (h.bubbleIn <= 0) { spawnBubble(h); h.bubbleIn = 0.5 + Math.random() * 0.9; }
        h.rub *= Math.exp(-4 * dt);
      }
      h.speed *= Math.exp(-6 * dt);
    });
    stretchSound.update(speed * Math.min(1, 0.4 + stretch), dt);

    // 🥚 비밀: 잡아서 화면 끝까지 쭉 늘리면 메달!
    medalCool = Math.max(0, medalCool - dt);
    if (!medalCool && [...hands.values()].some((h) => h.mode === 'grab') &&
        pts.some((p) => p.x < 6 || p.x > W - 6 || p.y < 6 || p.y > H - 6)) {
      medalCool = 5;
      found('slang-medal');
      celebrate(stage, { text: '🥇 늘어나기 대회 1등!', emojis: ['🥇', '🎉', '✨'] });
    }

    // 공기방울
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.t += dt;
      if (!b.popped && b.t >= b.life) { b.popped = true; b.t = 0; pop(b.size); navigator.vibrate?.(6); }
      if (b.popped && b.t > 0.25) bubbles.splice(i, 1);
    }

    stage.dataset.stretch = stretch.toFixed(2);      // 테스트용
    stage.dataset.bubbles = String(bubbles.length);  // 테스트용
    draw(stretch);
    raf = requestAnimationFrame(tick);
  }

  function spawnBubble(h) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * R * 0.35;
    const x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d;
    if (!inside(x, y)) return;
    bubbles.push({ x, y, size: Math.random(), t: 0, life: 0.35 + Math.random() * 0.4, popped: false });
  }

  // ---------- 그리기 ----------
  function outlinePath() {
    const path = new Path2D();
    const mid = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2];
    let m = mid(pts[N - 1], pts[0]);
    path.moveTo(m[0], m[1]);
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      m = mid(a, b);
      path.quadraticCurveTo(a.x, a.y, m[0], m[1]);
    }
    path.closePath();
    return path;
  }

  function draw(stretch) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const c = centroid();

    // 바닥 그림자
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }
    g.fillStyle = 'rgba(91, 75, 90, 0.12)';
    g.beginPath();
    g.ellipse((minX + maxX) / 2, Math.max(maxY, home.y + R * 0.42) + 6, (maxX - minX) * 0.45, Math.max(6, R * 0.08), 0, 0, Math.PI * 2);
    g.fill();

    const path = outlinePath();
    // 살짝 투명한 몸통
    const body = g.createRadialGradient(c.x - R * 0.4, c.y - R * 0.45, R * 0.05, c.x, c.y, R * 1.6);
    body.addColorStop(0, toRgba(mix(fill, '#ffffff', 0.75), 0.95));
    body.addColorStop(0.5, toRgba(mix(fill, '#ffffff', 0.15), 0.9));
    body.addColorStop(1, toRgba(mix(fill, '#5b4b5a', 0.18), 0.92));
    g.fillStyle = body;
    g.fill(path);

    g.save();
    g.clip(path);
    // 반짝이 (슬라임과 함께 늘어나요)
    for (const s of glitter) {
      const p = pointAt(s.a);
      const x = c.x + (p.x - c.x) * s.r, y = c.y + (p.y - c.y) * s.r;
      g.fillStyle = s.gold ? 'rgba(242, 207, 126, 0.95)' : 'rgba(255, 255, 255, 0.9)';
      g.beginPath(); g.arc(x, y, s.size, 0, Math.PI * 2); g.fill();
    }
    // 주무른 자국
    hands.forEach((h) => {
      if (h.mode !== 'knead') return;
      const r = R * (0.25 + 0.25 * h.p);
      const dent = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, r);
      dent.addColorStop(0, toRgba(mix(fill, '#5b4b5a', 0.35), 0.45 * h.p));
      dent.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = dent;
      g.beginPath(); g.arc(h.x, h.y, r, 0, Math.PI * 2); g.fill();
    });
    // 공기방울
    for (const b of bubbles) {
      const r = R * (0.05 + 0.06 * b.size);
      if (!b.popped) {
        const grow = Math.min(1, b.t / b.life);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(b.x, b.y, r * (0.4 + 0.6 * grow), 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.95)';
        g.beginPath(); g.arc(b.x - r * 0.35, b.y - r * 0.35, r * 0.22, 0, Math.PI * 2); g.fill();
      } else {
        const k = b.t / 0.25; // 톡 터지는 고리
        g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
        g.lineWidth = 2;
        g.beginPath(); g.arc(b.x, b.y, r * (1 + k * 1.2), 0, Math.PI * 2); g.stroke();
      }
    }
    g.restore();

    // 반들반들 테두리와 하이라이트
    g.strokeStyle = toRgba(mix(fill, '#5b4b5a', 0.3), 0.35);
    g.lineWidth = 2;
    g.stroke(path);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath();
    g.ellipse(c.x - R * 0.55, c.y - R * 0.35, R * 0.22, R * 0.08, -0.4, 0, Math.PI * 2);
    g.fill();

    drawFace(c, stretch);
  }

  // 테두리에서 각도 a(0~1) 자리의 점
  function pointAt(a) {
    const f = a * N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f);
    return { x: pts[i].x + (pts[j].x - pts[i].x) * t, y: pts[i].y + (pts[j].y - pts[i].y) * t };
  }

  function drawFace(c, stretch) {
    // 얼굴은 몸통 가운데 쪽에 머물러요 (늘린 끝으로 끌려가지 않게)
    const fx = home.x + (c.x - home.x) * 0.35;
    const fy = home.y - R * 0.12 + (c.y - home.y) * 0.35;
    const u = R;
    let kneading = false;
    hands.forEach((h) => { if (h.mode === 'knead') kneading = true; });
    const ink = '#5b4b5a';
    g.strokeStyle = ink; g.fillStyle = ink;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(2.5, u * 0.035);
    const ex = u * 0.28;
    if (stretch > 0.5) {
      // 늘어날 땐 > <
      for (const side of [-1, 1]) {
        const x = fx + side * ex, y = fy, w = u * 0.07;
        g.beginPath(); g.moveTo(x - side * w, y - w * 0.8); g.lineTo(x + side * w * 0.6, y); g.lineTo(x - side * w, y + w * 0.8); g.stroke();
      }
      g.beginPath(); g.ellipse(fx, fy + u * 0.13, u * 0.05, u * 0.06, 0, 0, Math.PI * 2); g.stroke(); // o
    } else if (kneading) {
      // 주무를 땐 ^ ^ 기분 좋아요
      for (const side of [-1, 1]) {
        g.beginPath(); g.arc(fx + side * ex, fy + u * 0.03, u * 0.06, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      }
      g.beginPath(); g.arc(fx, fy + u * 0.08, u * 0.06, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    } else {
      for (const side of [-1, 1]) {
        g.beginPath(); g.ellipse(fx + side * ex, fy, u * 0.045, u * 0.055, 0, 0, Math.PI * 2); g.fill();
      }
      g.beginPath(); g.arc(fx, fy + u * 0.07, u * 0.05, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    }
    g.fillStyle = 'rgba(255, 143, 171, 0.45)';
    for (const side of [-1, 1]) {
      g.beginPath(); g.ellipse(fx + side * ex * 1.5, fy + u * 0.08, u * 0.08, u * 0.045, 0, 0, Math.PI * 2); g.fill();
    }
  }

  raf = requestAnimationFrame(tick);

  // ---------- 손가락/마우스 ----------
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function down(e) {
    const { x, y } = local(e);
    const near = nearestIndex(x, y);
    if (!inside(x, y) && near.dist > R * 0.25) return; // 슬라임 밖은 무시
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, {
      mode: 'knead', x, y, dx0: x, dy0: y, p: 0, rub: 0, speed: 0,
      bubbleIn: 0.3 + Math.random() * 0.4, grabIndex: near.i,
    });
  }
  function move(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    const { x, y } = local(e);
    const moved = Math.hypot(x - h.x, y - h.y);
    h.speed = Math.max(h.speed, Math.min(1, moved / (R * 0.08)));
    h.rub = Math.min(1, h.rub + moved / R);
    h.x = x; h.y = y;
    if (h.mode === 'knead' && Math.hypot(x - h.dx0, y - h.dy0) > DRAG_START) {
      // 잡아 늘리기 시작: 지금 모양을 기억하고, 잡은 점 주변일수록 많이 끌려와요
      h.mode = 'grab';
      h.sx = h.dx0; h.sy = h.dy0;
      h.p0 = pts.map((p) => ({ x: p.x, y: p.y }));
      h.c0 = centroid();
      h.w = pts.map((_, i) => Math.exp(-((ringDist(i, h.grabIndex) / SIGMA) ** 2)));
    }
  }
  function up(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    hands.delete(e.pointerId);
    if (h.mode === 'grab') {
      const len = Math.hypot(h.x - h.sx, h.y - h.sy) / R;
      if (len > 0.35) { snap = 1; chak(len); navigator.vibrate?.(15); }
    }
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    setColor(c) { fill = c; },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      stretchSound.stop();
      canvas.remove();
      delete stage.dataset.stretch;
      delete stage.dataset.bubbles;
    },
  };
}

function makeGlitter() {
  const list = [];
  for (let i = 0; i < 26; i++) {
    list.push({ a: Math.random(), r: 0.15 + Math.random() * 0.75, size: 1 + Math.random() * 2.2, gold: Math.random() < 0.4 });
  }
  return list;
}

// ---------- 색 섞기 도우미 ----------
function rgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
function toRgba(rgbStr, alpha) {
  return rgbStr.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
}
