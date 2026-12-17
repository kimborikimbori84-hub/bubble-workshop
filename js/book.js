// 앨범 화면: 앨범 하나의 페이지를 책처럼 넘겨 봐요.

import { storage } from './storage/index.js';
import { renderStage } from './render.js';
import { retryPhoto } from './photo-retry.js';
import { $, formatDate } from './util.js';

let album = null;    // 지금 보고 있는 앨범
let pages = [];
let index = 0;
let animating = false;
let callbacks = {};
const FLIP_MS = 750;

export function initBook(cb) {
  callbacks = cb;
  $('prevBtn').addEventListener('click', () => go(-1));
  $('nextBtn').addEventListener('click', () => go(1));
  $('editPageBtn').addEventListener('click', () => pages[index] && callbacks.onEdit(pages[index]));
  $('deletePageBtn').addEventListener('click', () => pages[index] && callbacks.onDelete(pages[index]));
  $('polaroidBtn').addEventListener('click', () => pages[index] && callbacks.onPolaroid(pages[index]));
  $('movePageBtn').addEventListener('click', () => pages[index] && callbacks.onMove(pages[index]));

  // 키보드 ← → 로 넘기기
  document.addEventListener('keydown', (e) => {
    if ($('view-book').hidden || e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  });

  // 화면을 옆으로 밀어서 넘기기
  const book = $('book');
  let startX = null;
  book.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  book.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  // 창 크기가 바뀌면 사진 크기도 다시 맞추기
  new ResizeObserver(fitPhotos).observe(book);
}

// 앨범의 페이지를 저장소에서 다시 읽어 책을 그려요. focusId가 있으면 그 페이지를 펼쳐요.
export async function showBook(alb, focusId) {
  if (!album || album.id !== alb.id) index = 0; // 다른 앨범을 열면 첫 장부터
  album = alb;
  $('albumTitle').textContent = alb.name;
  $('albumBar').style.setProperty('--cover', alb.color);

  pages = await storage.listPages(alb.id); // 날짜 순서로 와요

  if (focusId) {
    const i = pages.findIndex((p) => p.id === focusId);
    if (i >= 0) index = i;
  }
  index = Math.max(0, Math.min(index, pages.length - 1));

  const book = $('book');
  book.querySelectorAll('.sheet').forEach(removeSheet);
  $('bookEmpty').hidden = pages.length > 0;
  $('bookWrap').hidden = pages.length === 0;
  $('book').style.setProperty('--cover', alb.color);
  if (pages.length) {
    book.append(makeSheet(index));
    fitPhotos();
  }
  updateControls();
}

function makeSheet(i) {
  const p = pages[i];
  const sheet = document.createElement('article');
  sheet.className = 'sheet';
  sheet.innerHTML = `
    <div class="sheet-head"><span class="sheet-date"></span><h2 class="sheet-title"></h2></div>
    <div class="sheet-photo"><div class="photo-frame"><div class="stage"></div></div></div>
    <div class="sheet-no">— ${i + 1} —</div>`;
  sheet.querySelector('.sheet-date').textContent = '📅 ' + formatDate(p.date);
  sheet.querySelector('.sheet-title').textContent = p.title;
  sheet._urls = [URL.createObjectURL(p.photo)];
  const stage = sheet.querySelector('.stage');
  renderStage(stage, p, sheet._urls[0]);
  // Safari에서 사진이 깨지면 저장소에서 다시 꺼내 그려요
  retryPhoto(stage.querySelector('.stage-photo'),
    async () => (await storage.getPage(p.id))?.photo,
    (url) => sheet._urls.push(url));
  return sheet;
}

function removeSheet(sheet) {
  sheet._urls?.forEach((u) => URL.revokeObjectURL(u));
  sheet.remove();
}

// 사진이 페이지 칸 안에 꼭 맞게 너비를 계산해요.
function fitPhotos() {
  $('book').querySelectorAll('.sheet').forEach((sheet) => {
    const box = sheet.querySelector('.sheet-photo');
    const frame = sheet.querySelector('.photo-frame');
    const ratio = Number(frame.firstChild.dataset.ratio) || 1;
    const pad = 16; // 흰 테두리 여유
    const w = Math.max(0, Math.min(box.clientWidth - pad, (box.clientHeight - pad) * ratio));
    frame.style.width = w + 'px';
  });
}

async function go(dir) {
  const target = index + dir;
  if (animating || target < 0 || target >= pages.length) return;
  animating = true;

  const book = $('book');
  const current = book.querySelector('.sheet');
  const next = makeSheet(target);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const opts = { duration: reduce ? 0 : FLIP_MS, easing: 'cubic-bezier(.45,.05,.35,1)' };

  if (dir > 0) {
    // 다음 장: 새 페이지를 아래에 깔고, 지금 페이지를 왼쪽으로 넘겨요.
    book.prepend(next);
    fitPhotos();
    await current.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }], opts).finished;
  } else {
    // 이전 장: 이전 페이지가 왼쪽에서 넘어와 위에 덮여요.
    book.append(next);
    fitPhotos();
    await next.animate([{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)' }], opts).finished;
  }
  removeSheet(current);
  index = target;
  animating = false;
  updateControls();
}

function updateControls() {
  $('pageNum').textContent = pages.length ? `${index + 1} / ${pages.length}` : '';
  $('prevBtn').disabled = index <= 0;
  $('nextBtn').disabled = index >= pages.length - 1;
}
