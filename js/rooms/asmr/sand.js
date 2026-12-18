// =============================================================
// 🏖️ 키네틱 샌드
// 손짓으로 자동:
// - 🔪 쭉 그으면 → 그은 선을 따라 "사각사각" 잘려요 (잘린 면에 고운 결)
// - 👆 가만히 꾹 누르면 → "사박" 손가락 자국 (오래 누를수록 깊게)
// - 🌊 잘린 조각을 톡 치면 → "사르르" 무너져서 가루 더미
// - 🔁 다시 뭉치기 → 조각과 가루가 모여 "꾹꾹" 네모 덩어리로
//
// 그림 좌표: 모래 덩어리 크기를 기준으로 한 "단위"(u)를 써요.
// 화면 크기가 바뀌어도 모양은 그대로, 크기만 맞춰져요.
// =============================================================

import { sandCut, sandPress, sandCrumble, sandPack } from './sound.js';
import { found, celebrate } from '../../secrets.js';

const RAINBOW = ['#ffc8d6', '#ffd9c2', '#fff0a8', '#bff0dc', '#cfe6ff', '#dccfff'];
const BLOCK_W = 0.62, BLOCK_H = 0.36, DEPTH = 0.13;  // 덩어리 크기 (단위)
const MAX_PIECES = 12;
const HOLD_MS = 180;      // 이만큼 가만히 누르면 "꾹 누르기"
const MOVE_PX = 10;       // 이만큼 움직이면 "자르기"
const MAX_GRAINS = 2200;

export function mount(stage, { color }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'toy-canvas';
  canvas.setAttribute('aria-label', '키네틱 샌드. 그어서 자르고, 꾹 누르고, 잘린 조각을 톡 쳐 보세요');
  stage.append(canvas);
  const g = canvas.getContext('2d');

  const hud = document.createElement('div');
  hud.className = 'bw-hud';
  hud.innerHTML = '<span class="bw-left sand-info" aria-live="polite"></span><button type="button" class="btn small sand-pack">🔁 다시 뭉치기</button>';
  stage.append(hud);
  const info = hud.querySelector('.sand-info');
  hud.querySelector('.sand-pack').addEventListener('click', () => regroup());

  let fill = color;
  let W = 0, H = 0, dpr = 1, u = 300, cx = 0, cy = 0;
  let grainTex = null;
  let pieces = [];
  let grains = [];
  let regrouping = null; // { t }
  let note = null;       // 잠깐 보이는 글씨 { text, t }
  let madePieces = 1;    // 🥚 비밀: 다시 뭉치기 전까지 만든 조각 수 (부순 것도 포함해서 세요)
  let shell = null;      // 🥚 가루 속 조개 { x, y, t }
  const hands = new Map();
  let raf = 0, last = performance.now();

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    u = Math.min(W / 0.95, (H - 50) / 0.72);
    cx = W / 2; cy = 50 + (H - 50) / 2 - (DEPTH * u) / 2;
    grainTex = makeGrainTexture();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // ---------- 모래 덩어리 ----------
  function freshBlock() {
    madePieces = 1;
    shell = null;
    const w = BLOCK_W / 2, h = BLOCK_H / 2;
    pieces = [{ poly: [[-w, -h], [w, -h], [w, h], [-w, h]], cut: [false, false, false, false], dents: [], ox: 0, oy: 0, tx: 0, ty: 0 }];
    grains = [];
  }
  freshBlock();

  const layerColors = () => (fill === 'rainbow' ? RAINBOW : [fill]);
  const topColor = () => (fill === 'rainbow' ? RAINBOW[0] : fill);

  // ---------- 자르기 ----------
  // 선(a→b)이 지나가는 조각만, 그 선을 따라 둘로 나눠요
  function cutAlong(a, b) {
    const nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const len = Math.hypot(nx, ny);
    if (len < 0.04) return false;
    const n = [nx / len, ny / len];
    const next = [];
    let did = false;
    for (const p of pieces) {
      const pa = [a[0] - p.ox, a[1] - p.oy], pb = [b[0] - p.ox, b[1] - p.oy];
      if (pieces.length + (did ? 1 : 0) >= MAX_PIECES || !segmentCrosses(p.poly, pa, pb)) { next.push(p); continue; }
      const s1 = clipSide(p, pa, n, 1), s2 = clipSide(p, pa, n, -1);
      if (area(s1.poly) < 0.0015 || area(s2.poly) < 0.0015) { next.push(p); continue; }
      const gap = 0.012;
      next.push({ ...s1, dents: p.dents.filter((d) => side(d, pa, n) > 0), ox: p.ox, oy: p.oy, tx: p.tx + n[0] * gap, ty: p.ty + n[1] * gap });
      next.push({ ...s2, dents: p.dents.filter((d) => side(d, pa, n) <= 0), ox: p.ox, oy: p.oy, tx: p.tx - n[0] * gap, ty: p.ty - n[1] * gap });
      did = true;
    }
    if (did) { madePieces += next.length - pieces.length; pieces = next; }
    else if (pieces.length >= MAX_PIECES) showNote('조각이 너무 많아요! 🔁 다시 뭉쳐 볼까요?');
    return did;
  }

  // ---------- 누르기 ----------
  function dentAt(p, x, y) {
    const d = { x: x - p.ox, y: y - p.oy, r: 0.032 + Math.random() * 0.006, k: 0.15 };
    p.dents.push(d);
    if (p.dents.length > 40) p.dents.shift();
    return d;
  }

  // ---------- 부수기 ----------
  function crumble(p) {
    pieces = pieces.filter((x) => x !== p);
    const a = area(p.poly);
    const n = Math.min(MAX_GRAINS - grains.length, Math.round(260 + a * 9000));
    const [minX, minY, maxX, maxY] = bbox(p.poly);
    const cols = layerColors();
    const c = centroid(p.poly);
    for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
      const x = minX + Math.random() * (maxX - minX), y = minY + Math.random() * (maxY - minY);
      if (!inPoly(x, y, p.poly)) continue;
      i++;
      // 가운데에서 바깥으로 살짝 퍼지며 바닥(DEPTH 아래)으로 내려앉아요
      const spread = 0.25 + Math.random() * 0.35;
      const fall = Math.random();
      grains.push({
        x: x + p.ox, y: y + p.oy,
        ex: x + p.ox + (x - c[0]) * spread, ey: y + p.oy + (y - c[1]) * spread * 0.7 + DEPTH * (0.55 + 0.45 * fall),
        t: reduce ? 1 : -Math.random() * 0.25, dur: 0.35 + Math.random() * 0.35,
        col: shade(cols[Math.floor(Math.random() * cols.length)], (Math.random() - 0.5) * 0.18),
        s: 0.0045 + Math.random() * 0.004,
      });
    }
    sandCrumble(Math.min(1, a / (BLOCK_W * BLOCK_H * 0.5)));
    // 🥚 6조각 이상으로 자른 뒤 하나도 안 남기고 다 부수면 조개 보물!
    if (!pieces.length && madePieces >= 6 && !shell) {
      shell = { x: c[0] + p.ox, y: c[1] + p.oy + DEPTH, t: 0 };
      found('sand-shell');
      celebrate(stage, { text: '🐚 모래 속 조개 보물 발견!', emojis: ['🐚', '✨', '🌊'] });
    }
    navigator.vibrate?.(15);
  }

  // ---------- 다시 뭉치기 ----------
  function regroup() {
    hands.clear();
    sandPack();
    if (reduce) { freshBlock(); return; }
    const w = BLOCK_W / 2, h = BLOCK_H / 2;
    for (const gr of grains) { gr.fx = gr.ex; gr.fy = gr.ey; gr.hx = (Math.random() * 2 - 1) * w; gr.hy = (Math.random() * 2 - 1) * h; }
    regrouping = { t: 0 };
  }

  function showNote(text) { note = { text, t: 0 }; }

  // ---------- 손가락 ----------
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { sx: e.clientX - r.left, sy: e.clientY - r.top, x: (e.clientX - r.left - cx) / u, y: (e.clientY - r.top - cy) / u };
  };
  // 위에 있는(앞쪽) 조각부터 찾아요
  const pieceAt = (x, y) => [...pieces].sort((a, b) => maxY(b) - maxY(a)).find((p) => inPoly(x - p.ox, y - p.oy, p.poly));

  function down(e) {
    if (regrouping) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const pt = local(e);
    hands.set(e.pointerId, { mode: 'wait', start: pt, last: pt, path: [[pt.x, pt.y]], t0: performance.now(), piece: pieceAt(pt.x, pt.y), dent: null, soundAt: 0 });
  }

  function move(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    const pt = local(e);
    const moved = Math.hypot(pt.sx - h.start.sx, pt.sy - h.start.sy);
    if (h.mode === 'wait' && moved > MOVE_PX) h.mode = 'cut';
    if (h.mode === 'cut') {
      h.path.push([pt.x, pt.y]);
      if (h.path.length > 80) h.path.splice(1, 1);
      const now = performance.now();
      const speed = Math.hypot(pt.sx - h.last.sx, pt.sy - h.last.sy) / Math.max(1, now - (h.lastT || now - 16));
      if (pieceAt(pt.x, pt.y) && now - h.soundAt > 45) { sandCut(speed); h.soundAt = now; }
    }
    h.last = pt; h.lastT = performance.now();
  }

  function up(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    hands.delete(e.pointerId);
    if (h.mode === 'cut') {
      if (cutAlong(h.path[0], h.path[h.path.length - 1])) navigator.vibrate?.(10);
    } else if (h.mode === 'wait' && h.piece && pieces.includes(h.piece)) {
      // 짧게 톡: 잘린 조각이면 부수기, 처음 덩어리면 작은 자국
      if (pieces.length > 1 || h.piece.cut.some(Boolean)) crumble(h.piece);
      else { const d = dentAt(h.piece, h.start.x, h.start.y); d.k = 0.45; sandPress(0.4); }
    }
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', (e) => hands.delete(e.pointerId));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- 움직임 ----------
  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    // 가만히 누르고 있으면 꾹 누르기
    hands.forEach((h) => {
      if (h.mode === 'wait' && h.piece && pieces.includes(h.piece) && now - h.t0 > HOLD_MS) {
        h.mode = 'press';
        h.dent = dentAt(h.piece, h.start.x, h.start.y);
        sandPress(0.6);
        navigator.vibrate?.(8);
      }
      if (h.mode === 'press' && h.dent) h.dent.k = Math.min(1, h.dent.k + dt * 1.4);
    });

    for (const p of pieces) {
      const k = reduce ? 1 : Math.min(1, dt * 10);
      p.ox += (p.tx - p.ox) * k; p.oy += (p.ty - p.oy) * k;
    }
    for (const gr of grains) if (gr.t < 1) gr.t = Math.min(1, gr.t + dt / gr.dur);

    if (regrouping) {
      regrouping.t += dt / 0.9;
      const e = ease(Math.min(1, regrouping.t));
      for (const p of pieces) { p.ox = p.tx * (1 - e); p.oy = p.ty * (1 - e); }
      for (const gr of grains) { gr.ex = gr.fx + (gr.hx - gr.fx) * e; gr.ey = gr.fy + (gr.hy - gr.fy) * e; gr.t = 1; }
      if (regrouping.t >= 1) { regrouping = null; freshBlock(); }
    }
    if (note) { note.t += dt; if (note.t > 2) note = null; }

    info.textContent = pieces.length > 1 || grains.length ? `조각 ${pieces.length} · 가루 ${grains.length}` : '그어서 잘라 보세요 🔪';
    stage.dataset.pieces = String(pieces.length);   // 테스트용
    stage.dataset.grains = String(grains.length);
    stage.dataset.dents = String(pieces.reduce((n, p) => n + p.dents.length, 0));
    draw();
    raf = requestAnimationFrame(tick);
  }

  // ---------- 그리기 ----------
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(dpr * u, 0, 0, dpr * u, dpr * cx, dpr * cy);

    // 쟁반
    const tw = BLOCK_W / 2 + 0.13, th = BLOCK_H / 2 + 0.11;
    g.fillStyle = 'rgba(91,75,90,.12)';
    roundRect(-tw, -th + DEPTH + 0.03, tw * 2, th * 2, 0.08); g.fill();
    g.fillStyle = '#fff';
    roundRect(-tw, -th + DEPTH, tw * 2, th * 2, 0.08); g.fill();
    g.strokeStyle = toRgba(mix(topColor(), '#5b4b5a', 0.25), 0.35); g.lineWidth = 3 / u; g.stroke();
    g.fillStyle = toRgba(mix(topColor(), '#ffffff', 0.5), 0.6);
    roundRect(-tw + 0.025, -th + DEPTH + 0.025, tw * 2 - 0.05, th * 2 - 0.05, 0.06); g.fill();

    // 가루 더미 그림자
    if (grains.length) {
      g.fillStyle = toRgba(mix(topColor(), '#5b4b5a', 0.3), 0.08);
      for (let i = 0; i < grains.length; i += 9) { const gr = grains[i]; if (gr.t >= 1) { g.beginPath(); g.arc(gr.ex, gr.ey, 0.02, 0, Math.PI * 2); g.fill(); } }
    }
    // 바닥에 쌓인 가루
    for (const gr of grains) if (gr.t >= 1) drawGrain(gr);

    // 조각: 뒤(위쪽)부터 앞(아래쪽) 순서로
    for (const p of [...pieces].sort((a, b) => maxY(a) - maxY(b))) drawPiece(p);

    // 떨어지는 중인 가루
    for (const gr of grains) if (gr.t < 1) drawGrain(gr);

    // 🐚 가루 위에 반짝이는 조개
    if (shell) {
      shell.t += 1 / 60;
      const k = Math.min(1, shell.t * 2);
      g.save();
      g.translate(shell.x, shell.y - 0.02 * Math.sin(Math.min(1, shell.t) * Math.PI));
      g.scale(k / u, k / u);
      g.font = `${Math.round(u * 0.09)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('🐚', 0, 0);
      g.restore();
    }

    // 자르는 선
    g.lineCap = 'round';
    hands.forEach((h) => {
      if (h.mode !== 'cut' || h.path.length < 2) return;
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5 / u;
      g.beginPath(); h.path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.strokeStyle = toRgba(mix(topColor(), '#5b4b5a', 0.5), 0.6); g.lineWidth = 2 / u;
      g.setLineDash([6 / u, 6 / u]);
      g.beginPath(); g.moveTo(...h.path[0]); g.lineTo(...h.path[h.path.length - 1]); g.stroke();
      g.setLineDash([]);
    });

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (note) {
      g.globalAlpha = Math.min(1, note.t * 4, (2 - note.t) * 3);
      g.font = `${Math.round(Math.max(14, Math.min(W, H) * 0.045))}px Jua, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(note.text, W / 2, H - 28);
      g.fillStyle = '#ff7aa2'; g.fillText(note.text, W / 2, H - 28);
      g.globalAlpha = 1;
    }
  }

  function drawGrain(gr) {
    const e = gr.t <= 0 ? 0 : ease(gr.t);
    const x = gr.x + (gr.ex - gr.x) * e;
    const y = gr.y + (gr.ey - gr.y) * e - Math.sin(Math.PI * Math.max(0, gr.t)) * 0.02;
    g.fillStyle = gr.col;
    g.fillRect(x - gr.s / 2, y - gr.s / 2, gr.s, gr.s);
  }

  function drawPiece(p) {
    g.save();
    g.translate(p.ox, p.oy);
    const poly = p.poly;
    const cols = layerColors();

    // 옆면: 아래쪽을 바라보는 변만 그려요 (보이는 면)
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if (b[0] - a[0] >= -1e-6) continue; // 시계 방향 다각형: 아래를 바라보는 변은 오른쪽→왼쪽
      const isCut = p.cut[i];
      const bands = cols.length;
      for (let k = 0; k < bands; k++) {
        const z0 = (DEPTH * k) / bands, z1 = (DEPTH * (k + 1)) / bands;
        g.beginPath();
        g.moveTo(a[0], a[1] + z0); g.lineTo(b[0], b[1] + z0); g.lineTo(b[0], b[1] + z1); g.lineTo(a[0], a[1] + z1);
        g.closePath();
        g.fillStyle = mix(cols[k], '#5b4b5a', isCut ? 0.06 : 0.14);
        g.fill();
        g.strokeStyle = g.fillStyle; g.lineWidth = 1 / u; g.stroke();
      }
      if (isCut) {
        // 잘린 면: 칼로 자른 듯한 고운 결 (가로 줄 + 짧은 긁힘)
        g.save();
        g.beginPath();
        g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], b[1] + DEPTH); g.lineTo(a[0], a[1] + DEPTH); g.closePath();
        g.clip();
        // 반짝이는 매끈한 결 (가로로 옅게)
        g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1 / u;
        for (let z = DEPTH / 6; z < DEPTH; z += DEPTH / 6) { g.beginPath(); g.moveTo(a[0], a[1] + z); g.lineTo(b[0], b[1] + z); g.stroke(); }
        // 칼이 지나간 자리: 아주 옅고 듬성듬성한 세로 결 (변마다 같은 무늬가 나오게 위치로 정해요)
        g.strokeStyle = 'rgba(91,75,90,.06)';
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0.015, k = 0; s < L; k++) {
          const t = s / L, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
          const r = Math.abs(Math.sin((a[0] * 97 + a[1] * 61 + k) * 12.9898)); // 고정된 "랜덤"
          g.beginPath(); g.moveTo(x, y + DEPTH * (0.1 + r * 0.2)); g.lineTo(x + 0.003, y + DEPTH * (0.7 + r * 0.25)); g.stroke();
          s += 0.022 + r * 0.03;
        }
        // 위쪽 모서리: 잘린 자리가 살짝 밝게
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5 / u;
        g.beginPath(); g.moveTo(a[0], a[1] + 0.002); g.lineTo(b[0], b[1] + 0.002); g.stroke();
        g.restore();
      }
      g.strokeStyle = toRgba(mix(cols[0], '#5b4b5a', 0.4), 0.25); g.lineWidth = 1.2 / u;
      g.beginPath(); g.moveTo(a[0], a[1] + DEPTH); g.lineTo(b[0], b[1] + DEPTH); g.stroke();
    }

    // 윗면
    g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = topColor();
    g.fill();
    g.save();
    g.clip();
    // 알갱이 무늬 (화면 픽셀 기준으로 깔아요)
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = grainTex;
    g.fillRect(0, 0, W, H);
    g.restore();
    // 손가락 자국
    g.save();
    g.clip();
    for (const d of p.dents) {
      const gr = g.createRadialGradient(d.x - d.r * 0.2, d.y - d.r * 0.25, d.r * 0.1, d.x, d.y, d.r);
      gr.addColorStop(0, toRgba(mix(topColor(), '#5b4b5a', 0.5), 0.28 * d.k));
      gr.addColorStop(0.75, toRgba(mix(topColor(), '#5b4b5a', 0.4), 0.12 * d.k));
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 0.82, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(255,255,255,${0.55 * d.k})`; g.lineWidth = 2 / u;
      g.beginPath(); g.ellipse(d.x, d.y, d.r * 0.95, d.r * 0.8, 0, Math.PI * 0.05, Math.PI * 0.75); g.stroke();
    }
    g.restore();
    g.strokeStyle = toRgba(mix(topColor(), '#5b4b5a', 0.3), 0.3); g.lineWidth = 1.2 / u;
    g.stroke();
    g.restore();
  }

  // 화면 픽셀 크기의 고운 알갱이 무늬
  function makeGrainTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    for (let i = 0; i < 900; i++) {
      x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(91,75,90,.09)';
      x.fillRect(Math.random() * 96, Math.random() * 96, 1.2, 1.2);
    }
    return g.createPattern(c, 'repeat');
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
      ro.disconnect();
      canvas.remove();
      hud.remove();
      ['pieces', 'grains', 'dents'].forEach((k) => delete stage.dataset[k]);
    },
  };
}

// ---------- 도형 도우미 ----------
const side = (pt, a, n) => (pt.x - a[0]) * n[0] + (pt.y - a[1]) * n[1];

// 조각을 선의 한쪽(sign)만 남게 잘라요. 새로 생긴 변은 "잘린 면"으로 표시해요.
function clipSide(p, a, n, sign) {
  const f = (q) => sign * ((q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1]);
  const poly = [], cut = [];
  const P = p.poly;
  for (let i = 0; i < P.length; i++) {
    const A = P[i], B = P[(i + 1) % P.length];
    const fa = f(A), fb = f(B);
    if (fa >= 0) { poly.push(A); cut.push(p.cut[i]); }
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      poly.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
      cut.push(fa >= 0 ? true : p.cut[i]); // 안→밖으로 나가는 점 다음 변이 잘린 면
    }
  }
  return { poly, cut };
}
function segmentCrosses(poly, a, b) {
  if (inPoly(a[0], a[1], poly) || inPoly(b[0], b[1], poly)) return true;
  for (let i = 0; i < poly.length; i++) if (segHit(a, b, poly[i], poly[(i + 1) % poly.length])) return true;
  return false;
}
function segHit(p1, p2, p3, p4) {
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
  if (Math.abs(d) < 1e-12) return false;
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
  const s = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
  return t >= 0 && t <= 1 && s >= 0 && s <= 1;
}
function inPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
}
function centroid(poly) { let x = 0, y = 0; poly.forEach((p) => { x += p[0]; y += p[1]; }); return [x / poly.length, y / poly.length]; }
function bbox(poly) { const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
const maxY = (p) => Math.max(...p.poly.map((q) => q[1])) + p.oy;
const ease = (t) => 1 - Math.pow(1 - t, 3);

function rgb(hex) { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { const x = rgb(a), y = rgb(b); const c = x.map((v, i) => Math.round(v + (y[i] - v) * t)); return `rgb(${c[0]}, ${c[1]}, ${c[2]})`; }
function shade(hex, t) { return t >= 0 ? mix(hex, '#ffffff', t) : mix(hex, '#5b4b5a', -t); }
function toRgba(s, a) { return s.replace('rgb(', 'rgba(').replace(')', `, ${a})`); }
