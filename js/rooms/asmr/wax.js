// =============================================================
// 🔮 왁뿌볼 (왁스 뿌시기 볼)
// - 왁스가 여러 겹(기본 3겹) 덮인 공. 맨 안에는 말랑한 속공이 있어요.
// - 누르면 금이 가요                                   → "바삭"
// - 금이 많이 간 조각은 저절로 떨어지고 바닥에 쌓여요   → "톡", "또각"
// - 금 간 조각은 손가락으로 끌어서 떼어 낼 수도 있어요
// - 한 겹을 다 깨면 다음 색이 나오고, 마지막엔 말랑한 속공!
//   속공은 누르면 말랑하게 찌그러져요                   → "푸슉"
// - 🔁 새 공 만들기: 겹 수와 겹마다 색을 골라 왁스를 다시 입혀요 → "주르륵"
//
// 조각 나누기: 공 안에 점 14개를 흩뿌리고, 가장 가까운 점끼리 묶어
// 조각을 만들어요. 그래서 공마다 깨지는 모양이 달라요.
// =============================================================

import { crack, tok, land, pour, puff, sigh } from './sound.js';
import { found, celebrate } from '../../secrets.js';

const SHARDS = 14;         // 한 겹의 조각 수
const PEEL_READY = 0.35;   // 이만큼 금이 가면 끌어서 떼어 낼 수 있어요
const PEEL_OFF = 0.16;     // 이만큼(공 크기 대비) 끌면 떨어져 나와요
const LAYER_STEP = 0.07;   // 겹마다 줄어드는 크기
const RECIPE_KEY = 'bubble-wax-recipe';
const DEFAULT_RECIPE = { layers: ['#ffc8d6', '#cfe6ff', '#fff0a8'], core: '#dccfff' };

export function mount(stage, { colors, controls }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'toy-canvas';
  canvas.setAttribute('aria-label', '왁뿌볼. 눌러서 왁스를 깨 보세요');
  stage.append(canvas);
  const g = canvas.getContext('2d');

  let W = 0, H = 0, dpr = 1, Rb = 100, cx = 0, cy = 0, floorY = 0;
  let recipe = loadRecipe();
  let layers = [];         // 0 = 겉 ... 마지막 = 가장 안쪽 겹
  let top = 0;             // 지금 가장 바깥에 남아 있는 겹 번호 (layers.length면 속공만 남음)
  const pieces = [];       // 떨어지는/잡힌/쌓인 조각
  const sparks = [];       // 반짝 효과
  const labels = [];       // "다음 색!" 글씨
  const hands = new Map(); // 손가락마다 하는 일
  const core = { p: 0, held: false };
  let golden = false;      // 🥚 비밀: 5겹 공을 다 깨면 황금 속공
  let build = null;        // 새 공 만드는 중 { k, t }
  let raf = 0, last = performance.now(), landSoundAt = 0;
  const timers = new Set(); // 나중에 떨어질 조각 (장난감을 떠나면 취소)

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    Rb = Math.min(W * 0.27, H * 0.3);
    cx = W / 2; cy = H * 0.46;
    floorY = Math.min(H - 12, cy + Rb * 1.5);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const layerR = (k) => Rb * (1 - LAYER_STEP * k);
  const coreR = () => Rb * (1 - LAYER_STEP * layers.length) * 0.97;

  // ---------- 공 만들기 ----------
  function makeLayers() {
    layers = recipe.layers.map((color) => ({ color, shards: makeShards(), cracks: [] }));
    top = 0;
  }

  // 조각 지도: 단위 원(반지름 1) 안의 다각형들
  function makeShards() {
    const seeds = [];
    while (seeds.length < SHARDS) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.95;
      const s = [Math.cos(a) * d, Math.sin(a) * d];
      if (seeds.every((o) => Math.hypot(o[0] - s[0], o[1] - s[1]) > 0.28)) seeds.push(s);
    }
    const circle = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; circle.push([Math.cos(a), Math.sin(a)]); }
    return seeds.map((si, i) => {
      let poly = circle;
      seeds.forEach((sj, j) => { if (i !== j) poly = clipHalf(poly, si, sj); });
      return { poly, c: centroid(poly), crack: 0, state: 'on', off: null };
    });
  }

  makeLayers();

  // ---------- 금 가기 / 떨어지기 ----------
  function crackAt(k, nx, ny, strength = 0.6) {
    const L = layers[k];
    L.shards.forEach((s) => {
      if (s.state !== 'on') return;
      if (pointInPoly(nx, ny, s.poly)) s.crack += 0.42 * (0.7 + strength * 0.6);
      else {
        const d = Math.hypot(s.c[0] - nx, s.c[1] - ny);
        if (d < 0.5) s.crack += 0.18 * (1 - d / 0.5);
      }
    });
    // 거미줄 금 그리기
    const rays = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < rays; i++) {
      let a = Math.random() * Math.PI * 2, x = nx, y = ny;
      const line = [[x, y]];
      const segs = 3 + Math.floor(Math.random() * 3);
      for (let j = 0; j < segs; j++) {
        a += (Math.random() - 0.5) * 1.0;
        const len = 0.06 + Math.random() * 0.07;
        x += Math.cos(a) * len; y += Math.sin(a) * len;
        line.push([x, y]);
      }
      L.cracks.push(line);
    }
    if (L.cracks.length > 160) L.cracks.splice(0, L.cracks.length - 160);
    crack(strength);
    navigator.vibrate?.(10);
    // 금이 다 간 조각은 떨어져요
    let delay = 0;
    L.shards.forEach((s) => {
      if (s.state === 'on' && s.crack >= 1) {
        s.state = 'leaving';
        const id = setTimeout(() => { timers.delete(id); if (s.state === 'leaving') dropShard(k, s); }, delay);
        timers.add(id);
        delay += 70;
      }
    });
  }

  // 조각을 공에서 떼어 "조각 물체"로 바꿔요
  function detach(k, s, extra = { x: 0, y: 0 }) {
    const r = layerR(k);
    s.state = 'gone';
    const pts = s.poly.map(([x, y]) => [(x - s.c[0]) * r, (y - s.c[1]) * r]);
    const piece = {
      pts, color: layers[k].color, rr: r * 0.22,
      x: cx + s.c[0] * r + extra.x, y: cy + s.c[1] * r + extra.y,
      vx: 0, vy: 0, rot: 0, vr: 0, state: 'fall', fade: 1,
    };
    pieces.push(piece);
    if (pieces.length > 90) pieces.splice(0, pieces.length - 90);
    checkLayers();
    return piece;
  }

  function dropShard(k, s) {
    const p = detach(k, s);
    const len = Math.hypot(s.c[0], s.c[1]) || 1;
    p.vx = (s.c[0] / len) * (80 + Math.random() * 120);
    p.vy = -120 - Math.random() * 120;
    p.vr = (Math.random() - 0.5) * 8;
    tok(Math.random());
  }

  function checkLayers() {
    const before = top;
    while (top < layers.length && !layers[top].shards.some((s) => s.state === 'on' || s.state === 'leaving')) top++;
    if (top > before) {
      burst(top < layers.length ? layers[top].color : recipe.core);
      if (top >= layers.length && layers.length >= 5) {
        // 🥚 가장 두꺼운 5겹 공을 끝까지 다 깼어요!
        golden = true;
        found('wax-golden');
        celebrate(stage, { text: '🌟 전설의 황금 속공!', emojis: ['🌟', '✨', '💛'] });
      } else {
        labels.push({ text: top < layers.length ? '✨ 다음 색!' : '🎉 말랑한 속공 등장!', t: 0 });
      }
      updateControls();
    }
  }

  function burst(color) {
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 200;
      sparks.push({ x: cx + Math.cos(a) * Rb * 0.8, y: cy + Math.sin(a) * Rb * 0.8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: 0, life: 0.6 + Math.random() * 0.4, color: Math.random() < 0.5 ? '#ffffff' : color });
    }
  }

  // ---------- 새 공 만들기 (왁스 주르륵) ----------
  function rebuild() {
    golden = false;
    makeLayers();
    pieces.forEach((p) => { p.state = 'clear'; });
    build = { k: layers.length - 1, t: 0 };
    core.p = 0;
    pour();
    updateControls();
  }

  // ---------- 움직임 ----------
  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    if (build) {
      build.t += dt / 0.5;
      if (build.t >= 1) {
        build.k--; build.t = 0;
        if (build.k < 0) build = null; else pour();
      }
    }

    // 속공 말랑
    if (core.held) core.p += (1 - core.p) * 3 * dt;
    else core.p = Math.max(0, core.p - dt * (0.25 + 0.6 * core.p));

    // 조각 물리
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      if (p.state === 'clear') { p.fade -= dt * 3; if (p.fade <= 0) pieces.splice(i, 1); continue; }
      if (p.state !== 'fall') continue;
      p.vy += 1500 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.x < p.rr) { p.x = p.rr; p.vx = Math.abs(p.vx) * 0.4; }
      if (p.x > W - p.rr) { p.x = W - p.rr; p.vx = -Math.abs(p.vx) * 0.4; }
      const bottom = floorY - p.rr * 0.35;
      if (p.y > bottom) {
        p.y = bottom;
        if (Math.abs(p.vy) > 160) {
          p.vy = -p.vy * 0.25; p.vx *= 0.5; p.vr *= 0.5;
          if (now - landSoundAt > 40) { land(); landSoundAt = now; }
        } else { p.state = 'rest'; p.vy = 0; }
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.t += dt; s.vy += 400 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.t > s.life) sparks.splice(i, 1);
    }
    for (let i = labels.length - 1; i >= 0; i--) { labels[i].t += dt; if (labels[i].t > 1.6) labels.splice(i, 1); }

    stage.dataset.top = String(top);                       // 테스트용
    stage.dataset.left = String(layers.reduce((n, L) => n + L.shards.filter((s) => s.state === 'on').length, 0));
    stage.dataset.building = build ? '1' : '0';
    draw();
    raf = requestAnimationFrame(tick);
  }

  // ---------- 그리기 ----------
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    // 바닥 그림자
    g.fillStyle = 'rgba(91, 75, 90, 0.12)';
    g.beginPath(); g.ellipse(cx, cy + Rb + 8, Rb * 0.8, Rb * 0.1, 0, 0, Math.PI * 2); g.fill();

    drawCore();
    // 안쪽 겹부터 바깥 겹 순서로 (바깥 겹이 위에 그려져요)
    for (let k = layers.length - 1; k >= 0; k--) {
      if (build && k < build.k) continue;           // 아직 안 입힌 겹
      drawLayer(k, build && k === build.k ? build.t : 1);
    }
    pieces.forEach(drawPiece);
    sparks.forEach((s) => {
      g.globalAlpha = 1 - s.t / s.life;
      g.fillStyle = s.color;
      g.beginPath(); g.arc(s.x, s.y, 3, 0, Math.PI * 2); g.fill();
    });
    g.globalAlpha = 1;
    labels.forEach((l) => {
      const a = l.t < 0.2 ? l.t / 0.2 : Math.max(0, 1 - (l.t - 1.1) / 0.5);
      g.globalAlpha = a;
      g.font = `${Math.round(Rb * 0.2)}px Jua, sans-serif`;
      g.textAlign = 'center';
      g.lineWidth = 6; g.strokeStyle = '#fff';
      g.strokeText(l.text, cx, cy - Rb * 1.15 - l.t * 20);
      g.fillStyle = '#ff7aa2';
      g.fillText(l.text, cx, cy - Rb * 1.15 - l.t * 20);
    });
    g.globalAlpha = 1;
  }

  function ballGradient(color, r) {
    const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r * 1.05);
    gr.addColorStop(0, mix(color, '#ffffff', 0.8));
    gr.addColorStop(0.5, mix(color, '#ffffff', 0.2));
    gr.addColorStop(1, mix(color, '#5b4b5a', 0.15));
    return gr;
  }

  function drawCore() {
    const r = coreR();
    const sx = 1 + 0.14 * core.p, sy = 1 - 0.18 * core.p;
    g.save();
    g.translate(cx, cy + r * (1 - sy));
    g.scale(sx, sy);
    g.translate(-cx, -cy);
    g.fillStyle = ballGradient(golden ? '#ffd86b' : recipe.core, r);
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    shine(r);
    drawFace(r, core.p > 0.4);
    g.restore();
  }

  function drawLayer(k, pourT) {
    const L = layers[k];
    const r = layerR(k);
    const path = new Path2D();
    L.shards.forEach((s) => { if ((s.state === 'on' || s.state === 'leaving') && !s.off) addPoly(path, s.poly, r, 0, 0); });
    g.save();
    if (pourT < 1) {
      // 왁스가 위에서부터 주르륵 덮여요 (아래 끝은 물결 모양)
      const clip = new Path2D();
      const yEdge = cy - r + 2.2 * r * pourT;
      clip.moveTo(cx - r - 4, cy - r - 4);
      clip.lineTo(cx + r + 4, cy - r - 4);
      for (let x = cx + r + 4; x >= cx - r - 4; x -= 6) {
        clip.lineTo(x, yEdge + Math.sin(x * 0.08 + pourT * 6) * r * 0.06);
      }
      clip.closePath();
      g.clip(clip);
    }
    g.fillStyle = ballGradient(L.color, r);
    g.fill(path);
    g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke(path); // 조각 사이 틈 메우기
    g.clip(path);
    // 금
    const dark = mix(L.color, '#5b4b5a', 0.5);
    L.shards.forEach((s) => {
      if (s.state !== 'on' || s.crack < 0.05) return;
      g.strokeStyle = toRgba(dark, Math.min(0.85, s.crack));
      g.lineWidth = 1.6;
      g.beginPath(); polyPath(g, s.poly, r, 0, 0); g.stroke();
    });
    g.lineCap = 'round';
    L.cracks.forEach((line) => {
      g.strokeStyle = toRgba(dark, 0.75); g.lineWidth = 1.6;
      g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(cx + x * r, cy + y * r) : g.moveTo(cx + x * r, cy + y * r))); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1;
      g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(cx + x * r + 1, cy + y * r + 1) : g.moveTo(cx + x * r + 1, cy + y * r + 1))); g.stroke();
    });
    shine(r);
    drawFace(r, pressingNow());
    g.restore();
    // 테두리(두께감)
    g.strokeStyle = toRgba(mix(L.color, '#5b4b5a', 0.35), 0.35);
    g.lineWidth = 1.5;
    g.stroke(path);
    // 끌어서 떼어 내는 중인 조각
    L.shards.forEach((s) => {
      if (!s.off || s.state !== 'on') return;
      const p = new Path2D(); addPoly(p, s.poly, r, s.off.x, s.off.y);
      g.fillStyle = ballGradient(L.color, r);
      g.save(); g.translate(s.off.x, s.off.y); g.fill(p); g.restore();
      g.fillStyle = 'rgba(0,0,0,0)';
      g.strokeStyle = toRgba(dark, 0.8); g.lineWidth = 1.6; g.stroke(p);
    });
  }

  function drawPiece(p) {
    g.save();
    g.globalAlpha = p.fade;
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.beginPath();
    p.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    const gr = g.createLinearGradient(-p.rr, -p.rr, p.rr, p.rr);
    gr.addColorStop(0, mix(p.color, '#ffffff', 0.5));
    gr.addColorStop(1, mix(p.color, '#5b4b5a', 0.12));
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = toRgba(mix(p.color, '#5b4b5a', 0.45), 0.6);
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

  function shine(r) {
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath(); g.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.2, r * 0.09, -0.6, 0, Math.PI * 2); g.fill();
  }

  function drawFace(r, squint) {
    const u = Rb, fx = cx, fy = cy + u * 0.08, ink = '#5b4b5a';
    const ex = u * 0.26;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(2.5, u * 0.035);
    if (squint) {
      for (const side of [-1, 1]) {
        const x = fx + side * ex, y = fy - u * 0.04, w = u * 0.07;
        g.beginPath(); g.moveTo(x - side * w, y - w * 0.8); g.lineTo(x + side * w * 0.6, y); g.lineTo(x - side * w, y + w * 0.8); g.stroke();
      }
    } else {
      for (const side of [-1, 1]) { g.beginPath(); g.ellipse(fx + side * ex, fy - u * 0.04, u * 0.045, u * 0.055, 0, 0, Math.PI * 2); g.fill(); }
    }
    g.beginPath(); g.arc(fx, fy + u * 0.05, u * 0.05, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    g.fillStyle = 'rgba(255, 143, 171, 0.45)';
    for (const side of [-1, 1]) { g.beginPath(); g.ellipse(fx + side * ex * 1.5, fy + u * 0.06, u * 0.08, u * 0.045, 0, 0, Math.PI * 2); g.fill(); }
  }

  function pressingNow() {
    let any = false;
    hands.forEach((h) => { if (h.mode !== 'core') any = true; });
    return any;
  }

  function addPoly(path, poly, r, ox, oy) {
    poly.forEach(([x, y], i) => (i ? path.lineTo(cx + x * r + ox, cy + y * r + oy) : path.moveTo(cx + x * r + ox, cy + y * r + oy)));
    path.closePath();
  }
  function polyPath(ctx, poly, r, ox, oy) {
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * r + ox, cy + y * r + oy) : ctx.moveTo(cx + x * r + ox, cy + y * r + oy)));
    ctx.closePath();
  }

  // ---------- 손가락/마우스 ----------
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  // 그 자리에서 가장 바깥에 보이는 조각 찾기
  function hitShard(x, y) {
    for (let k = top; k < layers.length; k++) {
      const r = layerR(k), nx = (x - cx) / r, ny = (y - cy) / r;
      const s = layers[k].shards.find((sh) => sh.state === 'on' && pointInPoly(nx, ny, sh.poly));
      if (s) return { k, s, nx, ny };
    }
    return null;
  }

  function down(e) {
    if (build) return;
    const { x, y } = local(e);
    const hit = hitShard(x, y);
    const onCore = !hit && Math.hypot(x - cx, y - cy) < coreR() * 1.05;
    if (!hit && !onCore) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (onCore) {
      hands.set(e.pointerId, { mode: 'core' });
      core.held = true;
      puff(0.6);
      navigator.vibrate?.(8);
      return;
    }
    if (hit.s.crack >= PEEL_READY) {
      // 금 간 조각: 톡 누르면 금이 더 가고, 끌면 떼어 내요
      hands.set(e.pointerId, { mode: 'pending', ...hit, sx: x, sy: y, x, y, t: performance.now() });
    } else {
      hands.set(e.pointerId, { mode: 'press', ...hit });
      crackAt(hit.k, hit.nx, hit.ny, 0.6);
    }
  }

  function move(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    const { x, y } = local(e);
    const now = performance.now();
    if (h.mode === 'pending' || h.mode === 'peel') {
      if (h.s.state !== 'on') { hands.delete(e.pointerId); return; }
      const dx = x - h.sx, dy = y - h.sy;
      if (h.mode === 'pending' && Math.hypot(dx, dy) > 8) h.mode = 'peel';
      if (h.mode === 'peel') {
        h.s.off = { x: dx * 0.35, y: dy * 0.35 }; // 왁스가 버티면서 조금만 따라와요
        if (Math.random() < 0.08) crack(0.15);     // 빠지직거리는 작은 소리
        if (Math.hypot(dx, dy) > layerR(h.k) * PEEL_OFF / 0.35) {
          // 똑! 떨어져 나와서 손가락에 붙어요
          const off = h.s.off;
          h.s.off = null;
          const piece = detach(h.k, h.s, off);
          piece.state = 'held';
          h.mode = 'hold';
          h.piece = piece;
          h.gx = piece.x - x; h.gy = piece.y - y;
          crack(0.9); tok(0.5);
          navigator.vibrate?.(18);
        }
      }
    }
    if (h.mode === 'hold') {
      const p = h.piece;
      const nx = x + h.gx, ny = y + h.gy;
      const dtm = Math.max(1, now - (h.t || now)) / 1000;
      p.vx = (nx - p.x) / Math.max(0.016, dtm);
      p.vy = (ny - p.y) / Math.max(0.016, dtm);
      p.x = nx; p.y = ny;
      p.rot += (x - (h.lx ?? x)) * 0.01;
    }
    h.lx = x; h.t = now;
  }

  function up(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    hands.delete(e.pointerId);
    if (h.mode === 'core') {
      if (![...hands.values()].some((o) => o.mode === 'core')) { core.held = false; if (core.p > 0.25) sigh(core.p); }
    } else if (h.mode === 'pending') {
      if (h.s.state === 'on') crackAt(h.k, h.nx, h.ny, 0.7);
    } else if (h.mode === 'peel') {
      h.s.off = null; // 덜 떨어졌으면 제자리로
    } else if (h.mode === 'hold') {
      const p = h.piece;
      p.state = 'fall';
      p.vx = clampV(p.vx); p.vy = clampV(p.vy);
      p.vr = (Math.random() - 0.5) * 6;
    }
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- 아래쪽 버튼과 새 공 창 ----------
  controls.innerHTML = '';
  const newBtn = document.createElement('button');
  newBtn.className = 'btn btn-yellow';
  newBtn.id = 'waxNewBtn';
  newBtn.textContent = '🔁 새 공 만들기';
  const recipeBox = document.createElement('span');
  recipeBox.className = 'wax-recipe';
  const status = document.createElement('span');
  status.className = 'wax-status';
  controls.append(recipeBox, status, newBtn);

  const dialog = buildDialog();
  newBtn.addEventListener('click', () => openDialog());

  function updateControls() {
    recipeBox.style.background = crossSection(recipe);
    recipeBox.title = '겉 → 속 색';
    status.textContent = top >= layers.length ? '🎉 다 깼어요!' : `남은 겹 ${layers.length - top}`;
    newBtn.classList.toggle('glow', top >= layers.length && !build);
  }
  updateControls();

  function buildDialog() {
    const d = document.createElement('dialog');
    d.className = 'soft-dialog wax-dialog';
    d.innerHTML = `
      <h3>🔁 새 왁뿌볼 만들기</h3>
      <div class="wax-top">
        <span class="wax-preview"></span>
        <div class="wax-count"><span class="field-label">겹 수</span><span class="wax-count-btns"></span></div>
      </div>
      <div class="wax-rows"></div>
      <div class="cam-row dialog-buttons">
        <button type="button" class="btn" data-act="random">🎲 랜덤</button>
        <button type="button" class="btn" data-act="cancel">취소</button>
        <button type="button" class="btn btn-pink" data-act="ok">만들기</button>
      </div>`;
    document.body.append(d);
    return d;
  }

  function openDialog() {
    let draft = { layers: [...recipe.layers], core: recipe.core };
    const rows = dialog.querySelector('.wax-rows');
    const countBtns = dialog.querySelector('.wax-count-btns');
    const preview = dialog.querySelector('.wax-preview');

    const render = () => {
      preview.style.background = crossSection(draft);
      countBtns.innerHTML = '';
      for (const n of [3, 4, 5]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn small' + (draft.layers.length === n ? ' active' : '');
        b.textContent = `${n}겹`;
        b.addEventListener('click', () => {
          while (draft.layers.length < n) draft.layers.push(randomColor(draft.layers));
          draft.layers.length = n;
          render();
        });
        countBtns.append(b);
      }
      rows.innerHTML = '';
      const all = [...draft.layers.map((c, i) => ({ label: i === 0 ? '1겹 (겉)' : `${i + 1}겹`, value: c, set: (v) => { draft.layers[i] = v; } })),
        { label: '말랑 속공', value: draft.core, set: (v) => { draft.core = v; } }];
      for (const row of all) {
        const line = document.createElement('div');
        line.className = 'wax-row';
        line.innerHTML = `<span class="wax-row-label">${row.label}</span>`;
        for (const c of colors) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'cover-color small-swatch' + (c.value === row.value ? ' active' : '');
          b.style.background = c.value;
          b.title = c.name;
          b.setAttribute('aria-label', `${row.label} ${c.name}`);
          b.addEventListener('click', () => { row.set(c.value); render(); });
          line.append(b);
        }
        rows.append(line);
      }
    };

    const stop = new AbortController();
    dialog.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'random') {
        const n = draft.layers.length;
        const pool = shuffle(colors.map((c) => c.value));
        draft = { layers: pool.slice(0, n), core: pool[n % pool.length] };
        render();
      } else if (act === 'cancel') dialog.close();
      else if (act === 'ok') {
        recipe = draft;
        localStorage.setItem(RECIPE_KEY, JSON.stringify(recipe));
        dialog.close();
        rebuild();
      }
    }, { signal: stop.signal });
    dialog.addEventListener('close', () => stop.abort(), { signal: stop.signal });
    render();
    dialog.showModal();
  }

  function randomColor(used) {
    const free = colors.map((c) => c.value).filter((v) => !used.includes(v));
    const list = free.length ? free : colors.map((c) => c.value);
    return list[Math.floor(Math.random() * list.length)];
  }

  raf = requestAnimationFrame(tick);

  return {
    setColor() {},
    destroy() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      ro.disconnect();
      canvas.remove();
      dialog.remove();
      controls.innerHTML = '';
      ['top', 'left', 'building'].forEach((k) => delete stage.dataset[k]);
    },
    rebuild, // 테스트용
  };
}

// ---------- 도우미 ----------
function loadRecipe() {
  try {
    const r = JSON.parse(localStorage.getItem(RECIPE_KEY));
    if (r && Array.isArray(r.layers) && r.layers.length >= 1 && r.core) return r;
  } catch { /* 저장된 게 없으면 기본값 */ }
  return { layers: [...DEFAULT_RECIPE.layers], core: DEFAULT_RECIPE.core };
}

// 공을 반으로 자른 모양 (겉 → 속)
function crossSection(r) {
  const n = r.layers.length;
  const stops = [`${r.core} 0 40%`];
  const ring = 60 / n;
  for (let i = n - 1; i >= 0; i--) {
    const from = 40 + (n - 1 - i) * ring, to = from + ring;
    stops.push(`${r.layers[i]} ${from}% ${to}%`);
  }
  return `radial-gradient(circle closest-side, ${stops.join(', ')}, transparent 100%)`;
}

// 다각형을 "si에 더 가까운 쪽"만 남기고 자르기
function clipHalf(poly, si, sj) {
  const mx = (si[0] + sj[0]) / 2, my = (si[1] + sj[1]) / 2;
  const nx = sj[0] - si[0], ny = sj[1] - si[1];
  const side = (p) => (p[0] - mx) * nx + (p[1] - my) * ny; // <= 0 이면 남겨요
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const sa = side(a), sb = side(b);
    if (sa <= 0) out.push(a);
    if ((sa <= 0) !== (sb <= 0)) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
function centroid(poly) {
  let x = 0, y = 0;
  poly.forEach((p) => { x += p[0]; y += p[1]; });
  return [x / poly.length, y / poly.length];
}
function pointInPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const clampV = (v) => Math.max(-900, Math.min(900, v));
function rgb(hex) { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { const x = rgb(a), y = rgb(b); const c = x.map((v, i) => Math.round(v + (y[i] - v) * t)); return `rgb(${c[0]}, ${c[1]}, ${c[2]})`; }
function toRgba(s, a) { return s.replace('rgb(', 'rgba(').replace(')', `, ${a})`); }
