// 📚 책장 화면: 앨범을 책등이 보이게 나무 선반에 꽂아요.
//
// - 책 두께: 페이지 수가 많을수록 조금씩 두꺼워져요 (한도 있음)
// - 책 높이, 제목 띠 색, 장식 무늬: 앨범 이름표(id)로 정해서 늘 같은 모습이에요
// - 아래층일수록 책이 조금 더 커요
// - 화면 너비를 재서 한 층에 들어갈 만큼 꽂고, 넘치면 다음 층으로 넘겨요

import { t } from './i18n.js';
import { storage } from './storage/index.js';
import { $ } from './util.js';
import { retryPhoto } from './photo-retry.js';
import { found } from './secrets.js';

const BAND_COLORS = ['#ff8fa3', '#7aa7ff', '#6b5a6e']; // 귀여운 빨강, 파랑, 검정 제목 띠
const DECOS = ['✿', '♥', '★', '❀', '♣', '✦'];
const MIN_ROWS = 3;          // 앨범이 적어도 선반은 3층 이상 보여요
const ADD_WIDTH = 56;        // "➕ 새 앨범" 빈 자리 너비

let albums = [];
let handlers = {};
let photoUrls = new Map();   // 앨범 id → 표지 사진 주소
let observer = null;
let lastWidth = 0;
let opening = false;

// 글자를 숫자로 바꾸는 도우미: 같은 id면 언제나 같은 숫자가 나와요
function hash(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const pick = (id, salt, list) => list[hash(id + salt) % list.length];
const frac = (id, salt) => (hash(id + salt) % 1000) / 1000; // 0 ~ 1

// 화면 크기에 따른 책 크기
function sizes() {
  const small = window.innerWidth < 640;
  return { s: small ? 0.72 : 1, base: small ? 180 : 240, gap: small ? 3 : 4 };
}
const spineWidth = (album, s) => Math.round((36 + Math.min(album.pageCount, 30) * 1.7) * s);

export async function renderShelf(h) {
  handlers = h;
  albums = await storage.listAlbums();

  photoUrls.forEach((u) => URL.revokeObjectURL(u));
  photoUrls = new Map();
  for (const a of albums) if (a.coverPhoto) photoUrls.set(a.id, URL.createObjectURL(a.coverPhoto));

  $('shelfHint').hidden = albums.length > 0;

  const shelf = $('shelf');
  if (!observer) {
    // 창 크기가 바뀌거나, 책장 화면이 다시 보일 때 다시 꽂기
    observer = new ResizeObserver(() => {
      const w = shelf.clientWidth;
      if (w && w !== lastWidth) layout();
    });
    observer.observe(shelf);

    // 🥚 비밀: 책장 빈 곳(책이 아닌 곳)을 5번 톡톡 → 생쥐가 쏙 지나가요
    let taps = 0, tapTimer = 0;
    shelf.addEventListener('click', (e) => {
      if (e.target.closest('.spine')) return; // 책을 누른 건 세지 않아요
      taps++;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => { taps = 0; }, 2500); // 천천히 누르면 처음부터
      if (taps >= 5) { taps = 0; runMouse(shelf); found('shelf-mouse'); }
    });
  }
  lastWidth = 0;
  layout();
}

function makeRow(i) {
  const row = document.createElement('div');
  row.className = 'shelf-row';
  const books = document.createElement('div');
  books.className = 'shelf-books';
  const board = document.createElement('div');
  board.className = 'shelf-board';
  board.innerHTML = `<span class="shelf-no">${i + 1}</span>`;
  row.append(books, board);
  return { row, books };
}

function layout() {
  const shelf = $('shelf');
  if (!shelf.clientWidth) return; // 화면에 안 보이면 나중에(보일 때) 해요
  lastWidth = shelf.clientWidth;
  const { s, base, gap } = sizes();

  // 한 층에 쓸 수 있는 너비 재기
  shelf.innerHTML = '';
  const probe = makeRow(0);
  shelf.append(probe.row);
  const cs = getComputedStyle(probe.books);
  const avail = probe.books.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  shelf.innerHTML = '';

  // 책을 층별로 나누기 (마지막에 "새 앨범" 빈 자리)
  const items = [...albums.map((a) => ({ album: a, w: spineWidth(a, s) })), { add: true, w: Math.round(ADD_WIDTH * s) }];
  const rows = [];
  let cur = [];
  let used = 0;
  for (const it of items) {
    if (cur.length && used + it.w > avail) { rows.push(cur); cur = []; used = 0; }
    cur.push(it);
    used += it.w + gap;
  }
  rows.push(cur);
  while (rows.length < MIN_ROWS) rows.push([]);

  let volume = 0;
  rows.forEach((list, i) => {
    const { row, books } = makeRow(i);
    const rowH = Math.round(base * (1 + i * 0.04)); // 아래층일수록 조금 더 큰 책
    books.style.height = rowH + 'px';
    books.style.gap = gap + 'px';
    for (const it of list) {
      books.append(it.add ? makeAddSlot(it.w, rowH, s) : makeSpine(it.album, volume++, it.w, rowH, s));
    }
    shelf.append(row);
  });
  fitNames();
}

// 제목 띠에 이름이 다 안 들어가면, 들어갈 때까지 뒤에서부터 줄이고 "…"를 붙여요
function fitNames() {
  $('shelf').querySelectorAll('.spine:not(.spine-add) .spine-name').forEach((el) => {
    const chars = [...el.dataset.full];
    let n = chars.length;
    while (n > 1 && el.scrollHeight > el.clientHeight + 1) {
      n--;
      el.textContent = chars.slice(0, n).join('').trimEnd() + '…';
    }
  });
}

// 표지 사진 그리기 (깨지면 저장소에서 다시 꺼내요)
function coverPhoto(img, albumId) {
  retryPhoto(img, async () => (await storage.listPages(albumId))[0]?.photo, (url) => {
    // 새 주소로 바꿔 두면, 다른 곳(날아오는 책)도 새 주소를 써요
    const old = photoUrls.get(albumId);
    photoUrls.set(albumId, url);
    if (old) setTimeout(() => URL.revokeObjectURL(old), 0);
  });
  img.src = photoUrls.get(albumId);
}

function makeSpine(album, index, w, rowH, s) {
  const h = Math.round(rowH * (0.8 + frac(album.id, 'h') * 0.17)); // 높이 살짝씩 다르게
  const b = document.createElement('button');
  b.className = 'spine';
  b.style.cssText = `--cover:${album.color};--band:${pick(album.id, 'band', BAND_COLORS)};--s:${s};width:${w}px;height:${h}px`;
  b.setAttribute('aria-label', t('shelf.bookLabel', '{name} 앨범, {n}페이지', { name: album.name, n: album.pageCount }));
  b.title = t('shelf.bookTitle', '{name} · 📄 {n}페이지', { name: album.name, n: album.pageCount });

  const photo = photoUrls.get(album.id);
  b.innerHTML = `
    <span class="spine-cap"></span>
    ${photo ? '<span class="spine-photo"><img alt=""></span>' : ''}
    <span class="spine-band"><span class="spine-name"></span><span class="spine-vol">${t('shelf.vol', '{n}권', { n: index + 1 })}</span></span>
    <span class="spine-pattern"><span class="spine-deco">${pick(album.id, 'deco', DECOS)}</span></span>
    <span class="spine-count">${album.pageCount}p</span>
    <span class="spine-cap"></span>`;
  if (photo) coverPhoto(b.querySelector('img'), album.id);

  const name = b.querySelector('.spine-name');
  name.textContent = album.name;
  name.dataset.full = album.name;

  b.addEventListener('click', () => pullOut(b, album));
  return b;
}

function makeAddSlot(w, rowH, s) {
  const b = document.createElement('button');
  b.className = 'spine spine-add';
  b.style.cssText = `--s:${s};width:${w}px;height:${Math.round(rowH * 0.86)}px`;
  b.setAttribute('aria-label', t('shelf.addLabel', '새 앨범 만들기'));
  b.innerHTML = `<span class="add-plus">➕</span><span class="spine-name">${t('album.newAlbum', '새 앨범')}</span>`;
  b.addEventListener('click', () => handlers.onCreate());
  return b;
}

// 책을 꺼내서 → 가운데로 날아와 → 표지가 펼쳐지고 → 앨범 열기
async function pullOut(spine, album) {
  if (opening) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { await handlers.onOpen(album.id); return; }
  opening = true;
  let fly = null;
  try {
    await spine.animate(
      [{ transform: 'translateY(-12px)' }, { transform: 'translateY(-34px) scale(1.04)' }],
      { duration: 220, easing: 'ease-out', fill: 'forwards' },
    ).finished;

    const r = spine.getBoundingClientRect();
    const W = Math.min(240, window.innerWidth * 0.6);
    const H = W * 4 / 3;
    const left = (window.innerWidth - W) / 2;
    const top = (window.innerHeight - H) / 2;

    fly = document.createElement('div');
    fly.className = 'flying-book';
    fly.style.cssText = `left:${left}px;top:${top}px;width:${W}px;height:${H}px;--cover:${album.color}`;
    fly.innerHTML = `
      <div class="fly-page">📖</div>
      <div class="fly-cover"><span class="fly-photo"></span><span class="fly-name"></span></div>`;
    fly.querySelector('.fly-name').textContent = album.name;
    const photo = photoUrls.get(album.id);
    const photoBox = fly.querySelector('.fly-photo');
    if (photo) { const img = document.createElement('img'); img.alt = ''; photoBox.append(img); coverPhoto(img, album.id); }
    else photoBox.textContent = '🧸';
    document.body.append(fly);
    spine.style.visibility = 'hidden';

    // 책등 자리에서 가운데로 커지며 날아오기
    const from = `translate(${r.left - left}px, ${r.top - top}px) scale(${r.width / W}, ${r.height / H})`;
    await fly.animate([{ transform: from }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished;
    // 표지 펼치기
    await fly.querySelector('.fly-cover').animate(
      [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-160deg)' }],
      { duration: 420, easing: 'ease-in-out', fill: 'forwards' },
    ).finished;

    await handlers.onOpen(album.id);
  } finally {
    opening = false;
    spine.style.visibility = '';
    spine.getAnimations().forEach((a) => a.cancel());
    if (fly) {
      const f = fly;
      f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(() => f.remove());
    }
  }
}

// 🐭 책장 맨 아래층을 생쥐가 오른쪽에서 왼쪽으로 쏙 지나가요
function runMouse(shelf) {
  const rows = shelf.querySelectorAll('.shelf-books');
  const last = rows[rows.length - 1];
  if (!last) return;
  const r = last.getBoundingClientRect();
  const m = document.createElement('span');
  m.className = 'shelf-mouse';
  m.textContent = '🐭';
  m.setAttribute('aria-hidden', 'true');
  m.style.left = r.left + 'px';
  m.style.top = r.bottom - 34 + 'px';
  m.style.setProperty('--run', r.width + 'px');
  document.body.append(m);
  m.addEventListener('animationend', () => m.remove());
}
