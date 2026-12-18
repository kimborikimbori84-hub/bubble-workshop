// =============================================================
// 🌱 화분 방: 씨앗을 심고 하루에 한 번 물을 주면 꽃이 펴요
//
// - 5단계: 씨앗 → 새싹 → 잎 → 꽃봉오리 → 꽃 (물을 4번 주면 꽃)
// - 물은 하루(날짜)에 한 번. 2일 넘게 안 주면 시무룩해지지만 죽지 않아요
// - 꽃이 피면 🌼 꽃 기념 도감에 남고, 앨범 꾸미기 스티커 "🌼 내꽃" 탭에도 생겨요
// - 꽃 종류는 stickers.js의 POT_FLOWERS (그림도 거기 있어요)
// 저장: 이 브라우저의 작은 메모장(localStorage)의 POT_KEY. 앨범 저장소와는 따로예요.
// =============================================================

import { $, toast, todayStr, uid } from '../../util.js';
import { water as waterSound, chime, puff } from '../asmr/sound.js';
import { found, celebrate } from '../../secrets.js';
import { POT_KEY, POT_FLOWERS, flowerHead, getStickerSVG } from '../../stickers.js';

const STAGES = ['씨앗', '새싹', '잎', '꽃봉오리', '꽃'];
const STAGE_EMOJI = ['🌰', '🌱', '🌿', '🌷', '🌼'];
const SAD_AFTER = 3;   // 마지막 물 준 날부터 이만큼(3일째) 지나면 시무룩 (= 2일 넘게 안 줌)
const BEE_TAPS = 5;    // 🥚 핀 꽃을 이만큼 톡톡 누르면 꿀벌 친구!

const TALK = {
  seed: ['흙 속에서 꼼지락꼼지락…', '물을 주면 눈을 뜰 거예요 💧', '두근두근, 곧 만나요!'],
  happy: ['물 줘서 고마워요 💧', '쑥쑥 자랄게요!', '오늘도 햇살 가득 ☀️', '간질간질~ 헤헤', '초록초록 기분 좋아요 💚'],
  sad: ['목말라요… 💧', '물 한 모금만 주세요 🥺', '조금 시무룩해요…', '보고 싶었어요…'],
  done: ['오늘은 배불러요! 내일 또 만나요 💤', '물 충분히 마셨어요 😌'],
  flower: ['활짝 폈어요! 🌸', '예쁘게 봐 줘서 고마워요 💖', '향기 맡아 보세요 ~♪', '사진 찍어 주세요 📷'],
};

let data = { plant: null, blooms: [] };
let testDay = null;     // 테스트용: 오늘 날짜 바꾸기
let beeTaps = 0, beeOn = false, talkTimer = 0;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = () => testDay || todayStr();
const flowerOf = (kind) => POT_FLOWERS.find((f) => f.kind === kind) || POT_FLOWERS[0];

// 날짜 두 개('2026-12-18') 사이가 며칠인지
function daysBetween(a, b) {
  const t = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86400000);
}

// ---------- 저장 ----------
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(POT_KEY)) || {};
    data = {
      plant: d.plant && POT_FLOWERS.some((f) => f.kind === d.plant.kind) ? d.plant : null,
      blooms: Array.isArray(d.blooms) ? d.blooms : [],
    };
  } catch { data = { plant: null, blooms: [] }; }
}
function save() {
  try { localStorage.setItem(POT_KEY, JSON.stringify(data)); }
  catch { toast('저장 공간이 모자라서 저장하지 못했어요 😢'); }
}

// ---------- 상태 ----------
const p = () => data.plant;
const bloomed = () => p()?.stage >= 4;
const wateredToday = () => p()?.lastWater === today();
const isSad = () => !!p() && !bloomed() && daysBetween(p().lastWater || p().planted, today()) >= SAD_AFTER;

// ---------- 그리기 (SVG) ----------
function leaf(x, y, dir, size, droop) {
  // dir: -1 왼쪽, 1 오른쪽 / droop: 시무룩하면 잎이 아래로
  const s = size, d = droop ? 14 : 0;
  const tx = x + dir * 30 * s, ty = y - (12 - d) * s;
  return `<path d="M${x} ${y} C${x + dir * 8 * s} ${y - (18 - d) * s} ${tx - dir * 4 * s} ${ty - 6 * s} ${tx} ${ty} C${tx - dir * 6 * s} ${ty + 12 * s} ${x + dir * 10 * s} ${y + 4 * s} ${x} ${y}Z"
    fill="#b5ead7" stroke="#5b4b5a" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M${x} ${y} Q${x + dir * 16 * s} ${y - (10 - d * 0.6) * s} ${tx - dir * 3 * s} ${ty}" fill="none" stroke="#7bbf8e" stroke-width="1.8" stroke-linecap="round"/>`;
}

function plantSVG() {
  const pl = p();
  const sad = isSad();
  let g = '';
  if (pl) {
    const st = pl.stage;
    const top = [168, 138, 112, 84, 84][st];
    if (st === 0) {
      g += `<ellipse cx="100" cy="166" rx="9" ry="6.5" fill="#c79a6b" stroke="#5b4b5a" stroke-width="2.4"/>
        <path d="M96 163 q4 -3 8 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7" stroke-linecap="round"/>`;
    } else {
      g += `<path d="M100 172 C${sad ? 106 : 100} ${(172 + top) / 2} ${sad ? 110 : 100} ${top + 10} ${sad ? 108 : 100} ${top}" fill="none" stroke="#7bbf8e" stroke-width="5" stroke-linecap="round"/>`;
      const lx = sad ? 104 : 100;
      if (st === 1) g += leaf(lx, top + 4, -1, 0.55, sad) + leaf(lx, top + 4, 1, 0.55, sad);
      else {
        g += leaf(lx, 152, -1, 0.9, sad) + leaf(lx, 140, 1, 0.9, sad);
        if (st >= 2) g += leaf(lx, 124, -1, 0.7, sad);
      }
      const hx = sad ? 108 : 100;
      if (st === 3) {
        const col = { tulip: '#ffb3c7', sunflower: '#ffe58f', cherry: '#ffd6e0', lavender: '#cdb4ff' }[pl.kind];
        g += `<path d="M${hx} ${top - 26} C${hx + 12} ${top - 18} ${hx + 12} ${top - 2} ${hx} ${top} C${hx - 12} ${top - 2} ${hx - 12} ${top - 18} ${hx} ${top - 26}Z" fill="${col}" stroke="#5b4b5a" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M${hx - 9} ${top - 6} L${hx} ${top + 2} L${hx + 9} ${top - 6}" fill="#b5ead7" stroke="#5b4b5a" stroke-width="2.4" stroke-linejoin="round"/>`;
      }
      if (st === 4) g += flowerHead(pl.kind, hx, top - 20, 1.7);
    }
  }
  // 화분 얼굴: 기본 웃음 / 시무룩 / 꽃 피면 반달눈
  const face = !pl ? 'calm' : sad ? 'sad' : bloomed() ? 'joy' : 'happy';
  const eyes = face === 'sad'
    ? '<path d="M78 210 q6 4 12 0 M110 210 q6 4 12 0" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/>'
    : face === 'joy'
      ? '<path d="M78 212 q6 -7 12 0 M110 212 q6 -7 12 0" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/>'
      : '<circle cx="84" cy="210" r="4" fill="#5b4b5a"/><circle cx="116" cy="210" r="4" fill="#5b4b5a"/>';
  const mouth = face === 'sad'
    ? '<path d="M93 224 q7 -6 14 0" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/>'
    : '<path d="M93 220 q7 7 14 0" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/>';
  const tear = face === 'sad' ? '<path d="M126 214 q4 7 0 10 q-4 -3 0 -10Z" fill="#a8d8ff" stroke="#5b4b5a" stroke-width="1.5"/>' : '';
  return `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="100" cy="252" rx="64" ry="7" fill="#5b4b5a" opacity=".08"/>
    <g class="plant-g${sad ? ' sad' : ''}">${g}</g>
    <path d="M50 178 H150 L140 238 Q138 248 128 248 H72 Q62 248 60 238Z" fill="#ffc9a8" stroke="#5b4b5a" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="100" cy="172" rx="48" ry="7" fill="#8f6e5e"/>
    <rect x="42" y="164" width="116" height="22" rx="11" fill="#ffb38f" stroke="#5b4b5a" stroke-width="3.5"/>
    ${eyes}${mouth}${tear}
    <circle cx="72" cy="222" r="6" fill="#ff8fab" opacity=".45"/><circle cx="128" cy="222" r="6" fill="#ff8fab" opacity=".45"/>
  </svg>`;
}

// ---------- 화면 칠하기 ----------
function render() {
  const pl = p();
  $('potPlant').innerHTML = plantSVG();
  $('potPlant').classList.toggle('is-sad', isSad());
  const status = $('potStatus');
  const actions = $('potActions');
  actions.innerHTML = '';
  if (!pl) {
    status.textContent = '🪴 빈 화분이에요';
    const title = document.createElement('p');
    title.className = 'pot-ask';
    title.textContent = '어떤 씨앗을 심을까요?';
    actions.append(title);
    const row = document.createElement('div');
    row.className = 'pot-seeds';
    for (const f of POT_FLOWERS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pot-seed';
      b.dataset.kind = f.kind;
      b.innerHTML = `<span class="pot-seed-art">${getStickerSVG('bloom-' + f.kind)}</span><span>${f.emoji} ${f.name}</span>`;
      b.addEventListener('click', () => plant(f.kind));
      row.append(b);
    }
    actions.append(row);
    $('potHint').textContent = '🌰 씨앗을 골라 심어 보세요. 하루에 한 번 물을 주면 4일 만에 꽃이 펴요!';
  } else {
    const f = flowerOf(pl.kind);
    status.textContent = `${f.emoji} ${f.name} · ${STAGE_EMOJI[pl.stage]} ${STAGES[pl.stage]} (${pl.stage + 1}/5)${isSad() ? ' · 조금 시무룩해요 🥺' : ''}`;
    if (bloomed()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-pink';
      b.id = 'potNewBtn';
      b.textContent = '🌱 새 씨앗 심기';
      b.addEventListener('click', () => { data.plant = null; beeTaps = 0; save(); render(); });
      actions.append(b);
      $('potHint').textContent = `🎉 ${f.name}이(가) 활짝 폈어요! 앨범 꾸미기 스티커 "🌼 내꽃" 탭에서 붙일 수 있어요.`;
    } else {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-pink pot-water-btn';
      b.id = 'potWaterBtn';
      const done = wateredToday();
      b.disabled = done;
      b.textContent = done ? '💤 오늘은 물을 줬어요. 내일 또 만나요' : '💧 물 주기';
      b.addEventListener('click', giveWater);
      actions.append(b);
      $('potHint').textContent = '💧 물은 하루에 한 번 줄 수 있어요. 며칠 잊어도 시무룩해질 뿐 괜찮아요. 화분을 톡 누르면 말을 해요!';
    }
  }
  renderDex();
  $('potStage').dataset.stage = pl ? String(pl.stage) : '-';   // 테스트용
  $('potStage').dataset.sad = isSad() ? '1' : '0';
}

function renderDex() {
  const box = $('potDex');
  box.innerHTML = '';
  $('potDexCount').textContent = data.blooms.length ? `(${data.blooms.length})` : '';
  if (!data.blooms.length) {
    box.innerHTML = '<p class="star-empty">아직 핀 꽃이 없어요. 첫 꽃을 피워 봐요! 🌱</p>';
    return;
  }
  for (const bl of [...data.blooms].reverse()) {
    const f = flowerOf(bl.kind);
    const item = document.createElement('div');
    item.className = 'pot-dex-item';
    item.innerHTML = `<span class="pot-dex-art">${getStickerSVG('bloom-' + bl.kind)}</span><b></b><small></small>`;
    item.querySelector('b').textContent = `${f.emoji} ${f.name}`;
    item.querySelector('small').textContent = bl.date;
    box.append(item);
  }
}

// ---------- 하기 ----------
function plant(kind) {
  data.plant = { kind, stage: 0, planted: today(), lastWater: null };
  beeTaps = 0;
  save();
  puff(0.4);
  render();
  say(`${flowerOf(kind).emoji} 씨앗을 심었어요! 물을 주세요 💧`);
}

function giveWater() {
  const pl = p();
  if (!pl || bloomed() || wateredToday()) return;
  const wasSad = isSad();
  pl.stage = Math.min(4, pl.stage + 1);
  pl.lastWater = today();
  waterSound();
  rain();
  navigator.vibrate?.(12);
  if (pl.stage === 4) {
    const f = flowerOf(pl.kind);
    data.blooms.push({ id: uid(), kind: pl.kind, date: today(), planted: pl.planted });
    save();
    setTimeout(() => {
      render();
      chime();
      celebrate($('potStage'), { text: `${f.emoji} ${f.name}이(가) 활짝 폈어요!`, emojis: [f.emoji, '✨', '💖'] });
      toast(`🌼 앨범 꾸미기 스티커 "내꽃" 탭에 ${f.name} 스티커가 생겼어요!`);
    }, reduce() ? 0 : 700);
    return;
  }
  save();
  setTimeout(() => { render(); say(wasSad ? '살았다! 고마워요 💚' : pick(TALK.happy)); }, reduce() ? 0 : 700);
}

function rain() {
  const stage = $('potStage');
  const n = reduce() ? 3 : 10;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('span');
    d.className = 'pot-drop';
    d.textContent = '💧';
    d.style.left = 40 + Math.random() * 20 + '%';
    d.style.animationDelay = Math.random() * 0.4 + 's';
    stage.append(d);
    setTimeout(() => d.remove(), 1400);
  }
}

const pick = (a) => a[Math.floor(Math.random() * a.length)];
function say(text) {
  const b = $('potBubble');
  b.textContent = text;
  b.hidden = false;
  clearTimeout(talkTimer);
  talkTimer = setTimeout(() => { b.hidden = true; }, 2600);
}

function tapPot() {
  const el = $('potPlant');
  el.classList.remove('wiggle');
  void el.offsetWidth; // 애니메이션 다시 시작
  el.classList.add('wiggle');
  puff(0.3);
  const pl = p();
  if (!pl) return say('씨앗을 심어 주세요 🌱');
  if (bloomed()) {
    say(pick(TALK.flower));
    if (++beeTaps >= BEE_TAPS && !beeOn) bee();
    return;
  }
  if (isSad()) return say(pick(TALK.sad));
  if (wateredToday()) return say(pick(TALK.done));
  say(pl.stage === 0 ? pick(TALK.seed) : pick(TALK.happy));
}

// 🥚 꿀벌 친구: 핀 꽃을 5번 톡톡
function bee() {
  beeOn = true;
  const stage = $('potStage');
  const b = document.createElement('span');
  b.className = 'pot-bee';
  b.textContent = '🐝';
  stage.append(b);
  found('pot-bee');
  celebrate(stage, { text: '🐝 붕붕~ 꿀벌 친구가 놀러 왔어요!', emojis: ['🐝', '🍯', '🌼'] });
  setTimeout(() => { b.remove(); beeOn = false; beeTaps = 0; }, 6000);
}

// ---------- 방 열기 ----------
export function initPotRoom() {
  $('potPlant').addEventListener('click', tapPot);
  const stage = $('potStage');
  stage.potSetToday = (d) => { testDay = d; render(); };   // 테스트용 손잡이
  // 화면을 켜 둔 채 날짜가 바뀌어도, 다시 볼 때 새로 그려요
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !$('view-pot').hidden) { load(); render(); }
  });
}

export function openPot() {
  load();
  render();
}
