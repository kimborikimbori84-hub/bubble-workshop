// =============================================================
// 🔊 ASMR 소리 만들기 (소리 파일 없이 브라우저가 직접 만들어요: Web Audio)
//
// 재료는 두 가지예요.
//   - 잡음(쉬이익): 거르는 정도를 바꾸면 바람 소리, 물기 소리, 바삭 소리가 돼요
//   - 낮은 음(뿡): 높이를 빠르게 내리면 말랑한 "뿌" 소리가 돼요
// 브라우저 규칙 때문에, 화면을 한 번 누른 뒤부터 소리가 나요.
// =============================================================

import { t } from '../../i18n.js';

const SAVE_KEY = 'bubble-asmr-sound'; // 소리 켜짐/꺼짐 기억 (사진 저장소와는 상관없어요)

let ac = null;        // 소리 공장 (AudioContext)
let master = null;    // 전체 볼륨
let noiseBuf = null;
let muted = localStorage.getItem(SAVE_KEY) === 'off';
const listeners = new Set();

// 테스트용: 소리를 몇 번 냈는지 세어 둬요
export const stats = { puff: 0, squelch: 0, sigh: 0, stretch: 0, chak: 0, pop: 0, crack: 0, tok: 0, land: 0, pour: 0, bbok: 0, bbuk: 0, bbak: 0, swish: 0, keyDown: 0, keyUp: 0, sandCut: 0, sandPress: 0, sandCrumble: 0, sandPack: 0, chime: 0, ting: 0, water: 0, clawMove: 0, clawDown: 0, clawGrab: 0, clawDrop: 0, fanfare: 0 };

function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(ac.destination);
    // 1초짜리 잡음 만들어 두기
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

export const isMuted = () => muted;

export function setMuted(m) {
  muted = m;
  localStorage.setItem(SAVE_KEY, m ? 'off' : 'on');
  listeners.forEach((fn) => fn(m));
}

// 🔊/🔇 버튼 연결
export function bindSoundButton(btn) {
  const paint = (m) => {
    btn.textContent = m ? t('sound.off', '🔇 소리 꺼짐') : t('sound.on', '🔊 소리 켜짐');
    btn.setAttribute('aria-pressed', String(!m));
  };
  paint(muted);
  listeners.add(paint);
  btn.addEventListener('click', () => {
    setMuted(!muted);
    if (!muted) audio(); // 켤 때 소리 공장도 깨워 둬요
  });
}

// ---------- 소리 재료 ----------
function noise(t, dur, { type = 'lowpass', from = 1000, to = from, q = 1, gain = 0.3, attack = 0.01 }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

function tone(t, dur, { wave = 'sine', from = 200, to = 80, gain = 0.25, attack = 0.005 }) {
  const o = ac.createOscillator();
  o.type = wave;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const ready = () => !muted && audio();

// ---------- 말랑이 소리 ----------
// "푸슉": 살짝 누를 때. 공기가 부드럽게 빠지는 소리
export function puff(strength = 0.6) {
  stats.puff++;
  if (!ready()) return;
  const t = ac.currentTime;
  const s = 0.4 + 0.6 * strength;
  noise(t, 0.38, { from: 2400, to: 350, q: 0.8, gain: 0.45 * s, attack: 0.015 });
  tone(t, 0.16, { from: 170, to: 70, gain: 0.22 * s });
}

// "뿌직": 끝까지 꽉 눌렀을 때. 말랑한 "뿌" + 찌걱찌걱 물기 소리
export function squelch(strength = 1) {
  stats.squelch++;
  if (!ready()) return;
  const t = ac.currentTime;
  const s = 0.5 + 0.5 * strength;
  tone(t, 0.14, { wave: 'triangle', from: 280, to: 90, gain: 0.32 * s });
  noise(t, 0.12, { type: 'bandpass', from: 600, to: 1700, q: 5, gain: 0.35 * s });
  for (let i = 0; i < 6; i++) {
    const tt = t + 0.02 + i * 0.022 + Math.random() * 0.012;
    noise(tt, 0.03 + Math.random() * 0.02, {
      type: 'bandpass', from: 900 + Math.random() * 2000, q: 4 + Math.random() * 3, gain: (0.18 + Math.random() * 0.2) * s, attack: 0.003,
    });
  }
}

// 손을 떼고 천천히 부풀 때의 아주 작은 "스으" 소리
export function sigh(strength = 0.5) {
  stats.sigh++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 1.2, { from: 300, to: 700, q: 0.6, gain: 0.05 * strength, attack: 0.25 });
}

// ---------- 슬랑이 소리 ----------
// "쫀득쫀득": 늘리는 동안 계속 나는 소리. update(빠르기 0~1)를 매 순간 불러 줘요.
// 끈적한 "찌이익"(좁게 거른 잡음) + 가끔 "톡톡"(아주 짧은 잡음)
export function createStretchSound() {
  let src = null, band = null, gain = null;
  function start() {
    if (src || !ready()) return;
    src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 7;
    band.frequency.value = 700;
    const low = ac.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 2200;
    gain = ac.createGain();
    gain.gain.value = 0;
    src.connect(band).connect(low).connect(gain).connect(master);
    src.start();
  }
  return {
    update(speed, dt) {
      if (muted) { if (gain) gain.gain.setTargetAtTime(0, ac.currentTime, 0.03); return; }
      if (speed > 0.02) start();
      if (!src) return;
      const t = ac.currentTime;
      const v = Math.min(1, speed);
      gain.gain.setTargetAtTime(v * 0.5, t, 0.05);
      band.frequency.setTargetAtTime(500 + v * 900 + Math.random() * 250, t, 0.04);
      // 쫀득한 "톡톡": 빠를수록 자주
      if (Math.random() < v * 26 * dt) {
        stats.stretch++;
        noise(t, 0.018 + Math.random() * 0.02, {
          type: 'bandpass', from: 1600 + Math.random() * 2600, q: 6 + Math.random() * 4,
          gain: 0.08 + v * 0.22, attack: 0.002,
        });
      }
    },
    stop() {
      if (!src) return;
      try { gain.gain.setTargetAtTime(0, ac.currentTime, 0.03); src.stop(ac.currentTime + 0.2); } catch { /* 이미 멈춤 */ }
      src = null;
    },
  };
}

// "착": 늘어난 부분이 몸통에 돌아가 붙을 때
export function chak(strength = 1) {
  stats.chak++;
  if (!ready()) return;
  const t = ac.currentTime;
  const s = 0.4 + 0.6 * Math.min(1, strength);
  noise(t, 0.13, { from: 3200, to: 500, q: 0.9, gain: 0.5 * s, attack: 0.004 });
  tone(t, 0.1, { from: 210, to: 60, gain: 0.25 * s });
  for (let i = 0; i < 3; i++) {
    noise(t + 0.03 + i * 0.025 + Math.random() * 0.01, 0.025, { type: 'bandpass', from: 1500 + Math.random() * 1500, q: 5, gain: 0.15 * s, attack: 0.002 });
  }
}

// "뽀각": 슬라임 속 공기방울이 터질 때
export function pop(size = 0.5) {
  stats.pop++;
  if (!ready()) return;
  const t = ac.currentTime;
  const base = 1100 - size * 500;
  tone(t, 0.05, { from: base, to: base * 0.35, gain: 0.22 });
  noise(t, 0.035, { type: 'bandpass', from: 2600, to: 1400, q: 3, gain: 0.28, attack: 0.002 });
  noise(t + 0.012, 0.02, { type: 'highpass', from: 3500, q: 1, gain: 0.12, attack: 0.002 });
}

// ---------- 왁뿌볼 소리 ----------
// "바삭": 왁스에 금이 갈 때. 아주 짧고 높은 "따닥" 여러 개 + 가벼운 "빠직"
export function crack(strength = 0.6) {
  stats.crack++;
  if (!ready()) return;
  const t = ac.currentTime;
  const s = 0.35 + 0.65 * Math.min(1, strength);
  const n = 7 + Math.round(s * 8);
  for (let i = 0; i < n; i++) {
    const tt = t + Math.random() * (0.05 + 0.06 * s);
    noise(tt, 0.006 + Math.random() * 0.012, {
      type: 'highpass', from: 2500 + Math.random() * 4500, q: 0.8, gain: (0.12 + Math.random() * 0.3) * s, attack: 0.001,
    });
  }
  noise(t, 0.045, { type: 'bandpass', from: 2000, to: 1200, q: 2, gain: 0.3 * s, attack: 0.002 });
  tone(t, 0.03, { wave: 'triangle', from: 1300, to: 450, gain: 0.07 * s, attack: 0.002 });
}

// "톡": 조각이 떨어져 나올 때
export function tok(size = 0.5) {
  stats.tok++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.035, { type: 'bandpass', from: 1500 - size * 500, q: 3, gain: 0.3, attack: 0.002 });
  tone(t, 0.045, { from: 700 - size * 250, to: 260, gain: 0.14, attack: 0.002 });
}

// "또각": 조각이 바닥에 닿을 때 (아주 작게)
export function land() {
  stats.land++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.018, { type: 'bandpass', from: 2600 + Math.random() * 1500, q: 4, gain: 0.09, attack: 0.001 });
}

// "주르륵": 새 공에 왁스를 한 겹 입힐 때. 촉촉한 흐름 + 뽀글뽀글
export function pour() {
  stats.pour++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.55, { from: 1100, to: 380, q: 0.7, gain: 0.22, attack: 0.08 });
  for (let i = 0; i < 5; i++) {
    const tt = t + 0.05 + i * 0.09 + Math.random() * 0.04;
    const f = 280 + Math.random() * 320;
    tone(tt, 0.06, { from: f, to: f * 1.8, gain: 0.07 });
  }
}

// ---------- 뽁뽁이 소리 ----------
// "뽁!": 방울 하나가 터질 때. 짧은 공기 터짐 + 높은 "똑". 매번 살짝 다르게
export function bbok(size = 0.5) {
  stats.bbok++;
  if (!ready()) return;
  const t = ac.currentTime;
  const v = 0.85 + Math.random() * 0.3;
  noise(t, 0.03, { type: 'bandpass', from: (2200 - size * 600) * v, to: 900, q: 2.5, gain: 0.42, attack: 0.001 });
  tone(t, 0.04, { from: (900 - size * 250) * v, to: 220, gain: 0.2, attack: 0.001 });
  noise(t + 0.008, 0.015, { type: 'highpass', from: 4200, q: 1, gain: 0.12, attack: 0.001 });
}

// "뿍": 단단한 방울이 버틸 때 (낮고 둔한 소리)
export function bbuk() {
  stats.bbuk++;
  if (!ready()) return;
  const t = ac.currentTime;
  tone(t, 0.07, { from: 220, to: 120, gain: 0.2, attack: 0.004 });
  noise(t, 0.04, { type: 'lowpass', from: 700, q: 1, gain: 0.15, attack: 0.003 });
}

// "빠악!": 단단한 방울이 꾹 눌려 터질 때 (더 크고 시원하게)
export function bbak() {
  stats.bbak++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.06, { type: 'bandpass', from: 1700, to: 600, q: 1.8, gain: 0.6, attack: 0.001 });
  tone(t, 0.08, { from: 600, to: 110, gain: 0.3, attack: 0.001 });
  noise(t + 0.01, 0.03, { type: 'highpass', from: 3500, q: 1, gain: 0.18, attack: 0.001 });
}

// "쓱": 새 판이 밀려 들어올 때
export function swish() {
  stats.swish++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.35, { type: 'bandpass', from: 600, to: 2400, q: 1.2, gain: 0.16, attack: 0.12 });
}

// ---------- 키캡 딸깍 소리 ----------
// kind: 'clicky'(🔵 딸깍, 경쾌) / 'thock'(🟤 도각, 묵직) / 'silent'(⚪ 톡톡, 조용)
// phase: 'down'(누를 때) / 'up'(뗄 때, 더 작게)
// 누를 때마다 높이와 크기를 아주 살짝 바꿔서 자연스럽게 들려요.
export function keyClick(kind = 'clicky', phase = 'down') {
  stats[phase === 'down' ? 'keyDown' : 'keyUp']++;
  if (!ready()) return;
  const t = ac.currentTime;
  const v = 0.92 + Math.random() * 0.16;
  const up = phase === 'up';
  if (kind === 'clicky') {
    // 높고 또렷한 "딸깍": 짧은 고음 딸깍 두 번 + 바닥 닿는 소리
    noise(t, 0.012, { type: 'bandpass', from: 5200 * v, q: 4, gain: up ? 0.16 : 0.32, attack: 0.001 });
    noise(t + 0.008, 0.014, { type: 'bandpass', from: 3600 * v, q: 5, gain: up ? 0.12 : 0.26, attack: 0.001 });
    if (!up) tone(t + 0.004, 0.035, { wave: 'triangle', from: 1800 * v, to: 900, gain: 0.08, attack: 0.001 });
  } else if (kind === 'thock') {
    // 낮고 둥근 "도각"
    tone(t, up ? 0.04 : 0.07, { from: (up ? 380 : 300) * v, to: 140, gain: up ? 0.12 : 0.26, attack: 0.002 });
    noise(t, 0.03, { type: 'lowpass', from: 1400 * v, q: 1.2, gain: up ? 0.1 : 0.24, attack: 0.001 });
  } else {
    // 조용한 "톡톡": 부드럽고 작게
    noise(t, 0.025, { type: 'lowpass', from: 900 * v, q: 0.8, gain: up ? 0.05 : 0.12, attack: 0.003 });
    tone(t, 0.035, { from: 260 * v, to: 160, gain: up ? 0.03 : 0.07, attack: 0.003 });
  }
}

// ---------- 키네틱 샌드 소리 ----------
// "사각": 자를 때. 고운 모래 알갱이가 스치는 짧은 소리를 여러 번 (빠를수록 크게)
export function sandCut(speed = 0.5) {
  stats.sandCut++;
  if (!ready()) return;
  const t = ac.currentTime;
  const v = Math.min(1, speed);
  for (let i = 0; i < 3; i++) {
    noise(t + i * 0.012 + Math.random() * 0.006, 0.02 + Math.random() * 0.015, {
      type: 'bandpass', from: 2600 + Math.random() * 2600, q: 1.5, gain: 0.05 + v * 0.12, attack: 0.002,
    });
  }
}

// "사박": 꾹 누를 때. 부드럽게 눌리는 모래
export function sandPress(strength = 0.6) {
  stats.sandPress++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.16, { type: 'lowpass', from: 2400, to: 700, q: 0.7, gain: 0.12 + strength * 0.12, attack: 0.02 });
  noise(t + 0.02, 0.1, { type: 'bandpass', from: 3800, q: 1.2, gain: 0.05, attack: 0.01 });
}

// "사르르": 조각이 무너질 때. 점점 작아지는 모래 흐르는 소리 + 알갱이 톡톡
export function sandCrumble(size = 0.5) {
  stats.sandCrumble++;
  if (!ready()) return;
  const t = ac.currentTime;
  const dur = 0.4 + size * 0.4;
  noise(t, dur, { type: 'bandpass', from: 3200, to: 1400, q: 0.8, gain: 0.16 + size * 0.1, attack: 0.03 });
  for (let i = 0; i < 10; i++) {
    noise(t + Math.random() * dur, 0.012, { type: 'highpass', from: 4000 + Math.random() * 2000, q: 1, gain: 0.05, attack: 0.001 });
  }
}

// "꾹꾹": 다시 뭉칠 때 (낮은 소리 두 번)
export function sandPack() {
  stats.sandPack++;
  if (!ready()) return;
  const t = ac.currentTime;
  for (const d of [0, 0.22]) {
    noise(t + d, 0.12, { type: 'lowpass', from: 900, to: 300, q: 0.8, gain: 0.22, attack: 0.01 });
    tone(t + d, 0.1, { from: 160, to: 90, gain: 0.12, attack: 0.005 });
  }
}

// "띠리링~": 비밀 암호를 찾았을 때. 오르골처럼 올라가는 반짝 소리
export function chime() {
  stats.chime++;
  if (!ready()) return;
  const t = ac.currentTime;
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
    tone(t + i * 0.09, 0.5, { wave: 'sine', from: f, to: f, gain: 0.13, attack: 0.005 });
    tone(t + i * 0.09, 0.3, { wave: 'triangle', from: f * 2, to: f * 2, gain: 0.03, attack: 0.005 });
  });
}

// ---------- 🌌 별자리 방 소리 ----------
// "띵": 별을 누를 때. 누를수록 맑은 음이 한 칸씩 올라가요 (도레미솔라)
const STAR_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];
export function ting(step = 0) {
  stats.ting++;
  if (!ready()) return;
  const t = ac.currentTime;
  const f = STAR_NOTES[((step % STAR_NOTES.length) + STAR_NOTES.length) % STAR_NOTES.length];
  tone(t, 1.3, { wave: 'sine', from: f, to: f, gain: 0.15, attack: 0.004 });
  tone(t, 0.45, { wave: 'triangle', from: f * 2, to: f * 2, gain: 0.03, attack: 0.004 });
  tone(t, 0.25, { wave: 'sine', from: f * 3, to: f * 3, gain: 0.015, attack: 0.003 });
}

// ---------- 🌱 화분 방 소리 ----------
// "쪼르르": 물뿌리개로 물 주기. 부드러운 물소리 + 동글동글 물방울
export function water() {
  stats.water++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 1.1, { type: 'bandpass', from: 2400, to: 1200, q: 0.9, gain: 0.12, attack: 0.15 });
  for (let i = 0; i < 9; i++) {
    const tt = t + 0.1 + i * 0.1 + Math.random() * 0.05;
    const f = 700 + Math.random() * 700;
    tone(tt, 0.08, { from: f, to: f * 1.6, gain: 0.05 });
  }
}

// ---------- 🧸 인형 뽑기 소리 ----------
// "위잉": 집게가 옆으로 움직일 때 (짧게, 꾹 누르는 동안 여러 번)
export function clawMove() {
  stats.clawMove++;
  if (!ready()) return;
  const t = ac.currentTime;
  tone(t, 0.16, { wave: 'triangle', from: 210, to: 230, gain: 0.04, attack: 0.02 });
  noise(t, 0.16, { type: 'bandpass', from: 900, to: 950, q: 3, gain: 0.03, attack: 0.02 });
}
// "지이잉": 집게가 내려갈 때 (음이 내려가요)
export function clawDown(dur = 0.9) {
  stats.clawDown++;
  if (!ready()) return;
  const t = ac.currentTime;
  tone(t, dur, { wave: 'triangle', from: 320, to: 170, gain: 0.05, attack: 0.05 });
  noise(t, dur, { type: 'bandpass', from: 1200, to: 700, q: 2.5, gain: 0.03, attack: 0.05 });
}
// "철컥": 집게가 오므라들 때
export function clawGrab() {
  stats.clawGrab++;
  if (!ready()) return;
  const t = ac.currentTime;
  noise(t, 0.05, { type: 'highpass', from: 3000, to: 2000, q: 1, gain: 0.25, attack: 0.002 });
  tone(t, 0.08, { wave: 'square', from: 900, to: 500, gain: 0.05, attack: 0.002 });
  noise(t + 0.07, 0.04, { type: 'highpass', from: 2500, to: 1800, q: 1, gain: 0.16, attack: 0.002 });
}
// "뚝… 퐁": 인형이 떨어질 때 (폭신하게)
export function clawDrop() {
  stats.clawDrop++;
  if (!ready()) return;
  const t = ac.currentTime;
  tone(t, 0.18, { from: 180, to: 70, gain: 0.22, attack: 0.004 });
  noise(t, 0.12, { type: 'lowpass', from: 700, to: 200, q: 0.8, gain: 0.15, attack: 0.004 });
}
// "빰빠밤~": 뽑았을 때. 등급(0 일반 ~ 4 신화)이 높을수록 길고 화려해요
const FANFARES = [
  [[523.25, 0], [659.25, 0.1], [783.99, 0.2]],
  [[523.25, 0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.32]],
  [[392, 0], [523.25, 0.1], [659.25, 0.2], [783.99, 0.3], [1046.5, 0.42], [1318.5, 0.54]],
  [[523.25, 0], [523.25, 0.12], [523.25, 0.24], [659.25, 0.4], [783.99, 0.52], [1046.5, 0.68], [1318.5, 0.8], [1568, 0.92]],
  [[392, 0], [523.25, 0.12], [659.25, 0.24], [783.99, 0.36], [1046.5, 0.5], [1318.5, 0.64], [1568, 0.78], [2093, 0.95], [1568, 1.15], [2093, 1.3], [2637, 1.5]],
];
export function fanfare(tier = 0) {
  stats.fanfare++;
  if (!ready()) return;
  const t = ac.currentTime;
  const notes = FANFARES[Math.max(0, Math.min(4, tier))];
  notes.forEach(([f, d], i) => {
    const last = i === notes.length - 1;
    tone(t + d, last ? 0.9 + tier * 0.25 : 0.25, { wave: 'triangle', from: f, to: f, gain: 0.1, attack: 0.005 });
    tone(t + d, last ? 0.7 : 0.2, { wave: 'sine', from: f * 2, to: f * 2, gain: 0.03, attack: 0.005 });
  });
  if (tier >= 3) { // 레전더리 이상: 반짝반짝 종소리 비
    for (let i = 0; i < 8 + tier * 4; i++) {
      const f = 1800 + Math.random() * 1800;
      tone(t + 0.6 + i * 0.07, 0.3, { wave: 'sine', from: f, to: f, gain: 0.025, attack: 0.003 });
    }
  }
  if (tier >= 4) { // 신화: 깊은 울림 + 반짝 쓸어내림
    tone(t, 2.2, { wave: 'sine', from: 130.8, to: 130.8, gain: 0.12, attack: 0.3 });
    noise(t + 0.4, 1.6, { type: 'bandpass', from: 6000, to: 1500, q: 2, gain: 0.05, attack: 0.3 });
  }
}
