// =============================================================
// 🍡 말랑이
// - 꾹 누르면 누른 자리가 쑥 들어가고, 몸이 납작하게 퍼져요  → "푸슉"
// - 계속 꽉 누르면 끝까지 눌려요                              → "뿌직"
// - 손을 떼면 천천히(약 2초) 원래 모양으로 부풀어 올라요
// - 여러 손가락으로 동시에 눌러도 돼요
// 그림은 캔버스(canvas)에 매 순간 다시 그려요.
// =============================================================

import { puff, squelch, sigh } from './sound.js';
import { found, celebrate } from '../../secrets.js';

const N = 96;              // 테두리 점 개수 (많을수록 매끈해요)
const PRESS_SPEED = 2.6;   // 누를 때 들어가는 빠르기
const SQUELCH_AT = 0.9;    // 이만큼 눌리면 "뿌직"

export function mount(stage, { color, onSquelch }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'toy-canvas';
  canvas.setAttribute('aria-label', '말랑이. 눌러 보세요');
  stage.append(canvas);
  const g = canvas.getContext('2d');

  let W = 0, H = 0, dpr = 1;
  let fill = color;
  const presses = new Map(); // 손가락마다 { x, y, p(눌린 정도 0~1), held, popped }
  let burst = 0;             // "뿌직" 순간 표정 타이머
  let shy = 0;               // 🥚 비밀: 3초 꾹 누르면 부끄러워서 볼이 빨개져요
  let squeezeT = 0;          // 🥚 꾹 누르고 있는 시간 (손가락이 바뀌거나 살짝 떨어져도 이어서 세요)
  let gapT = 0;              // 🥚 손을 뗀 시간: 0.6초 안에 다시 누르면 이어서 세요
  let shyDone = false;
  let blink = 0, nextBlink = 2;
  let raf = 0;
  let last = performance.now();

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // ---------- 모양 계산 ----------
  const maxP = () => { let m = 0; presses.forEach((s) => { m = Math.max(m, s.p); }); return m; };

  function shape() {
    const P = maxP();
    const R = Math.min(W * 0.34, H * 0.36);
    const sx = 1 + 0.16 * P;         // 옆으로 퍼지고
    const sy = 1 - 0.22 * P;         // 위아래로 납작
    const rx = R * 1.15 * sx;
    const ryTop = R * 0.92 * sy;
    const ryBottom = R * 0.62 * sy;  // 아래는 찹쌀떡처럼 평평하게
    const ground = H * 0.8;
    const cx = W / 2;
    const cy = ground - ryBottom;
    return { P, R, rx, ryTop, ryBottom, cx, cy, ground };
  }

  // 점 (x, y)가 말랑이 중심에서 얼마나 떨어져 있는지 (1 = 테두리)
  function reach(s, x, y) {
    const dx = (x - s.cx) / s.rx;
    const dy = (y - s.cy) / (y < s.cy ? s.ryTop : s.ryBottom);
    return Math.hypot(dx, dy);
  }

  function outline(s) {
    const pts = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      const c = Math.cos(th), sn = Math.sin(th);
      let x = c * s.rx;
      let y = sn * (sn < 0 ? s.ryTop : s.ryBottom);
      // 테두리 가까이를 누르면 그 자리가 안쪽으로 쏙 들어가요
      let dent = 0;
      presses.forEach((pr) => {
        const q = reach(s, pr.x, pr.y);
        const edge = Math.min(1, Math.max(0, (q - 0.45) / 0.6));
        const phi = Math.atan2((pr.y - s.cy) / (pr.y < s.cy ? s.ryTop : s.ryBottom), (pr.x - s.cx) / s.rx);
        let d = Math.abs(th - phi) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        dent += pr.p * edge * Math.exp(-(d * d) / (2 * 0.3 * 0.3));
      });
      const k = 1 - Math.min(0.35, dent * 0.24);
      pts.push([s.cx + x * k, s.cy + y * k]);
    }
    return pts;
  }

  // ---------- 그리기 ----------
  function draw() {
    const s = shape();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    // 바닥 그림자
    g.fillStyle = 'rgba(91, 75, 90, 0.13)';
    g.beginPath();
    g.ellipse(s.cx, s.ground + 4, s.rx * 0.92, Math.max(6, s.R * 0.09), 0, 0, Math.PI * 2);
    g.fill();

    // 몸통 (부드러운 곡선)
    const pts = outline(s);
    const path = new Path2D();
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let m = mid(pts[N - 1], pts[0]);
    path.moveTo(m[0], m[1]);
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      m = mid(a, b);
      path.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    }
    path.closePath();

    const body = g.createRadialGradient(s.cx - s.rx * 0.3, s.cy - s.ryTop * 0.5, s.R * 0.05, s.cx, s.cy, s.rx * 1.1);
    body.addColorStop(0, mix(fill, '#ffffff', 0.85));
    body.addColorStop(0.45, mix(fill, '#ffffff', 0.35));
    body.addColorStop(1, mix(fill, '#5b4b5a', 0.12));
    g.fillStyle = body;
    g.fill(path);

    g.save();
    g.clip(path);
    // 아래쪽 은은한 그늘 (위에서 아래로 부드럽게 진해져요)
    const under = g.createLinearGradient(0, s.cy - s.ryTop * 0.4, 0, s.ground);
    under.addColorStop(0, toRgba(mix(fill, '#5b4b5a', 0.25), 0));
    under.addColorStop(1, toRgba(mix(fill, '#5b4b5a', 0.25), 0.35));
    g.fillStyle = under;
    g.fillRect(0, 0, W, H);
    // 손가락으로 눌린 자국 (오목한 그늘 + 테두리 반짝)
    presses.forEach((pr) => {
      if (pr.p < 0.01) return;
      const r = s.R * (0.22 + 0.3 * pr.p);
      const dentG = g.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, r);
      dentG.addColorStop(0, toRgba(mix(fill, '#5b4b5a', 0.35), 0.5 * pr.p));
      dentG.addColorStop(0.7, toRgba(mix(fill, '#5b4b5a', 0.2), 0.18 * pr.p));
      dentG.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = dentG;
      g.beginPath(); g.arc(pr.x, pr.y, r, 0, Math.PI * 2); g.fill();
      // 오목한 자국 안쪽 아래 벽에 비치는 짧은 빛
      g.strokeStyle = `rgba(255,255,255,${0.4 * pr.p})`;
      g.lineWidth = Math.max(2, s.R * 0.02);
      g.beginPath(); g.arc(pr.x, pr.y, r * 0.75, Math.PI * 0.12, Math.PI * 0.42); g.stroke();
    });
    g.restore();

    // 반짝이 하이라이트
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.ellipse(s.cx - s.rx * 0.42, s.cy - s.ryTop * 0.5, s.R * 0.2, s.R * 0.09, -0.5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(s.cx - s.rx * 0.2, s.cy - s.ryTop * 0.68, s.R * 0.035, 0, Math.PI * 2);
    g.fill();

    drawFace(s);
  }

  function drawFace(s) {
    // 누른 쪽 반대로 얼굴이 살짝 밀려나요
    let shift = 0;
    presses.forEach((pr) => { shift -= (pr.x - s.cx) * 0.12 * pr.p; });
    const fx = s.cx + shift;
    const fy = s.cy + s.ryBottom * 0.05;
    const u = s.R;
    const ink = '#5b4b5a';
    const squint = s.P > 0.5 || burst > 0;

    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = ink;
    g.fillStyle = ink;
    const ex = u * 0.3 * (1 + 0.16 * s.P);
    if (squint) {
      // > < 찡긋
      g.lineWidth = Math.max(2.5, u * 0.04);
      for (const side of [-1, 1]) {
        const x = fx + side * ex, y = fy - u * 0.05, w = u * 0.08;
        g.beginPath();
        g.moveTo(x - side * w, y - w * 0.8);
        g.lineTo(x + side * w * 0.6, y);
        g.lineTo(x - side * w, y + w * 0.8);
        g.stroke();
      }
    } else {
      const open = blink > 0 ? 0.15 : 1;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.ellipse(fx + side * ex, fy - u * 0.05, u * 0.05, u * 0.06 * open, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // 입: 평소엔 ᴗ, "뿌직" 순간엔 물결
    g.lineWidth = Math.max(2, u * 0.03);
    g.beginPath();
    if (burst > 0) {
      const w = u * 0.12;
      g.moveTo(fx - w, fy + u * 0.1);
      g.quadraticCurveTo(fx - w / 2, fy + u * 0.17, fx, fy + u * 0.1);
      g.quadraticCurveTo(fx + w / 2, fy + u * 0.17, fx + w, fy + u * 0.1);
    } else {
      g.arc(fx, fy + u * 0.06, u * 0.06, Math.PI * 0.15, Math.PI * 0.85);
    }
    g.stroke();
    // 볼터치 (누를수록 진하게)
    const blush = Math.min(1, shy); // 부끄러우면 볼이 더 빨갛고 커져요
    g.fillStyle = `rgba(255, ${143 - 50 * blush}, ${171 - 50 * blush}, ${Math.min(0.95, 0.35 + 0.35 * s.P + 0.5 * blush)})`;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(fx + side * ex * 1.45, fy + u * 0.08, u * 0.09 * (1 + 0.2 * s.P + 0.4 * blush), u * 0.05 * (1 + 0.5 * blush), 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  // ---------- 움직임 ----------
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    presses.forEach((pr, id) => {
      if (pr.held) {
        pr.p += (1 - pr.p) * PRESS_SPEED * dt;
        if (pr.p > SQUELCH_AT && !pr.popped) {
          pr.popped = true;
          burst = 0.5;
          squelch(1);
          navigator.vibrate?.(25);
          onSquelch?.();
        }
      } else {
        pr.p -= dt * (0.18 + 0.5 * pr.p); // 천천히 부풀어 오르기
        if (pr.p <= 0.005) presses.delete(id);
      }
    });
    // 🥚 3초 동안 꾹: 누르는 동안 시간을 세요. 손이 움직여도 괜찮아요
    let holding = false;
    presses.forEach((pr) => { if (pr.held) holding = true; });
    if (holding) { squeezeT += dt; gapT = 0; }
    else if ((gapT += dt) > 0.6) { squeezeT = 0; shyDone = false; }
    if (squeezeT >= 3 && !shyDone) {
      shyDone = true;
      shy = 2.6;
      found('malang-shy');
      celebrate(stage, { text: '히잉~ 부끄러워 💗', emojis: ['💗', '💕', '♥'] });
    }
    burst = Math.max(0, burst - dt);
    shy = Math.max(0, shy - dt);
    nextBlink -= dt;
    if (nextBlink < 0) { blink = 0.12; nextBlink = 2.5 + Math.random() * 3; }
    blink = Math.max(0, blink - dt);
    stage.dataset.press = maxP().toFixed(2); // 테스트용
    draw();
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  // ---------- 손가락/마우스 ----------
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function down(e) {
    const [x, y] = local(e);
    const s = shape();
    if (reach(s, x, y) > 1.15) return; // 말랑이 밖은 무시
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    // 아직 덜 부푼 자국 근처를 다시 누르면 그 자국을 이어서 눌러요
    let prev = null;
    presses.forEach((pr, id) => {
      if (!pr.held && Math.hypot(pr.x - x, pr.y - y) < s.R * 0.4) { prev = pr; presses.delete(id); }
    });
    presses.set(e.pointerId, { x, y, p: prev ? prev.p : 0, held: true, popped: false });
    puff(0.6);
    navigator.vibrate?.(8);
  }
  function move(e) {
    const pr = presses.get(e.pointerId);
    if (!pr || !pr.held) return;
    [pr.x, pr.y] = local(e);
  }
  function up(e) {
    const pr = presses.get(e.pointerId);
    if (!pr || !pr.held) return;
    pr.held = false;
    if (pr.p > 0.25) sigh(pr.p);
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault()); // 길게 눌러도 메뉴가 안 뜨게

  return {
    setColor(c) { fill = c; },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.remove();
      delete stage.dataset.press;
    },
  };
}

// ---------- 색 섞기 도우미 ----------
function rgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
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
