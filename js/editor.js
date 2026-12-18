// 꾸미기 화면: 사진 올리기, 글씨/스티커 붙이기, 옮기기, 크기·방향 바꾸기, 저장

import { t } from './i18n.js';
import { storage } from './storage/index.js';
import { resizeImage } from './image.js';
import { getStickerSVG, STICKER_TABS, seasonOf, stickerIdsOf } from './stickers.js';
import { renderStage, createItemEl, updateItemEl } from './render.js';
import { $, uid, clamp, todayStr, toast } from './util.js';
import { initCamera, openCamera } from './camera.js';

const COLORS = ['#5b4b5a', '#ff7aa2', '#ff9f68', '#f5c518', '#5cc8a8', '#6aa9ff', '#a78bfa', '#ffffff'];
const SIZE_LIMIT = { sticker: [0.05, 0.9], text: [0.02, 0.35] };

let page = null;         // 지금 꾸미고 있는 페이지
let photoUrl = null;
let selectedId = null;
let currentColor = COLORS[1];
let dirty = false;       // 저장 안 한 변경이 있는지
let callbacks = {};

export const isDirty = () => dirty;

export function initEditor(cb) {
  callbacks = cb;

  // 색깔 버튼
  for (const c of COLORS) {
    const b = document.createElement('button');
    b.className = 'swatch' + (c === currentColor ? ' active' : '');
    b.style.background = c;
    b.title = c;
    b.addEventListener('click', () => setColor(c));
    $('colorRow').append(b);
  }

  // 스티커 탭 (⭐ 기본 / 🌸 봄 / 🍉 여름 / 🍁 가을 / ⛄ 겨울 / 🌼 내꽃)
  for (const tab of STICKER_TABS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sticker-tab';
    b.dataset.tab = tab.id;
    b.setAttribute('role', 'tab');
    const [emoji, ...words] = t(`editor.tab.${tab.id}`, tab.label).split(' ');
    b.innerHTML = `<span class="st-emoji" aria-hidden="true">${emoji}</span><span class="st-name">${words.join(' ')}</span>`;
    b.title = words.join(' ');
    b.setAttribute('aria-label', words.join(' '));
    b.addEventListener('click', () => showStickerTab(tab.id));
    $('stickerTabs').append(b);
  }
  showStickerTab(seasonOf());

  // 사진 고르기 / 끌어다 놓기
  $('photoInput').addEventListener('change', (e) => {
    if (e.target.files[0]) loadPhoto(e.target.files[0]);
    e.target.value = '';
  });
  const dz = $('dropZone');
  // 사진 칸의 빈 곳이나 "사진 고르기"를 누르면 파일 고르기, "사진 찍기"는 카메라
  dz.addEventListener('click', (e) => {
    if (!e.target.closest('#takePhotoBtn')) $('photoInput').click();
  });
  $('takePhotoBtn').addEventListener('click', openCamera);
  $('retakePhotoBtn').addEventListener('click', openCamera);
  initCamera({
    onPhoto: (blob) => loadPhoto(blob),       // 찍은 사진도 업로드와 똑같이 줄여서 사용
    onPickFile: () => $('photoInput').click(),
  });
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('over');
    if (e.dataTransfer.files[0]) loadPhoto(e.dataTransfer.files[0]);
  });
  $('changePhotoBtn').addEventListener('click', () => $('photoInput').click());

  // 글씨
  $('addTextBtn').addEventListener('click', addText);
  $('textInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && !selectedText()) addText();
  });
  $('textInput').addEventListener('input', () => {
    const item = selectedText();
    if (item) { item.text = $('textInput').value || ' '; refreshItem(item); }
  });

  $('titleInput').addEventListener('input', () => { dirty = true; });
  $('dateInput').addEventListener('input', () => { dirty = true; });

  $('deleteItemBtn').addEventListener('click', () => selectedId && removeItem(selectedId));
  $('frontBtn').addEventListener('click', bringToFront);
  $('savePageBtn').addEventListener('click', save);
  $('cancelEditBtn').addEventListener('click', () => callbacks.onCancel());

  // 키보드 Delete 키로 지우기 (글자 입력 중일 때는 제외)
  document.addEventListener('keydown', (e) => {
    if ($('view-editor').hidden || !selectedId) return;
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeItem(selectedId); }
  });

  setupPointer($('stage'));
}

// existing이 없으면 albumId 앨범에 새 페이지, 있으면 그 페이지 고치기
// 탭 하나의 스티커만 보여 줘요
function showStickerTab(tabId) {
  $('stickerTabs').querySelectorAll('.sticker-tab').forEach((b) => {
    const on = b.dataset.tab === tabId;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  const tray = $('stickerTray');
  tray.innerHTML = '';
  tray.dataset.tab = tabId;
  for (const id of stickerIdsOf(tabId)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sticker-btn';
    b.dataset.sticker = id;
    b.innerHTML = getStickerSVG(id);
    b.addEventListener('click', () => addSticker(id));
    tray.append(b);
  }
  if (tabId === 'bloom' && !tray.children.length) {
    tray.innerHTML = `<p class="sticker-empty">${t('editor.bloomEmpty', '🌱 화분 방에서 꽃을 피우면 여기에 꽃 스티커가 생겨요!')}</p>`;
  }
  tray.scrollTop = 0;
}

export function openEditor(existing, albumId) {
  showStickerTab(seasonOf()); // 꾸미기를 열 때마다 지금 계절 탭부터
  page = existing
    ? structuredClone(existing)
    : { id: uid(), albumId, title: '', date: todayStr(), photo: null, width: 0, height: 0, items: [], createdAt: Date.now() };
  $('titleInput').value = page.title;
  $('dateInput').value = page.date;
  $('textInput').value = '';
  selectedId = null;
  dirty = false;
  renderEditor();
}

async function loadPhoto(file) {
  try {
    toast(t('editor.shrinking', '사진을 줄이는 중이에요… ⏳'));
    const { blob, width, height } = await resizeImage(file);
    page.photo = blob;
    page.width = width;
    page.height = height;
    dirty = true;
    renderEditor();
    toast(t('editor.uploaded', '사진을 올렸어요! ({w}×{h}, {kb}KB)', { w: width, h: height, kb: Math.round(blob.size / 1024) }));
  } catch (err) {
    toast(err.message);
  }
}

function renderEditor() {
  const hasPhoto = !!page.photo;
  $('dropZone').hidden = hasPhoto;
  $('stageWrap').hidden = !hasPhoto;
  $('photoChangeRow').hidden = !hasPhoto;
  if (!hasPhoto) { updateSelectionUI(); return; }

  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = URL.createObjectURL(page.photo);
  const stage = $('stage');
  renderStage(stage, page, photoUrl);
  stage.style.width = `min(100%, calc(62vh * ${page.width / page.height}))`;
  stage.querySelectorAll('.item').forEach(addHandles);
  updateSelectionUI();
}

function addHandles(el) {
  el.insertAdjacentHTML('beforeend',
    '<button class="handle handle-delete" data-handle="delete" title="' + t('editor.deleteHandle', '지우기') + '">×</button>' +
    '<button class="handle handle-resize" data-handle="resize" title="' + t('editor.resize', '크기/방향') + '">↻</button>');
}

const findItem = (id) => page.items.find((i) => i.id === id);
const itemEl = (id) => $('stage').querySelector(`.item[data-id="${id}"]`);
function selectedText() {
  const item = selectedId && findItem(selectedId);
  return item && item.type === 'text' ? item : null;
}

function refreshItem(item) {
  const el = itemEl(item.id);
  if (el) updateItemEl(el, item);
  dirty = true;
}

function appendItem(item) {
  if (!page.photo) { toast(t('editor.needPhoto', '먼저 사진을 골라 주세요 🖼️')); return; }
  page.items.push(item);
  const el = createItemEl(item);
  addHandles(el);
  $('stage').append(el);
  dirty = true;
  select(item.id);
}

function addText() {
  const text = $('textInput').value.trim() || t('editor.defaultText', '안녕!');
  appendItem({ id: uid(), type: 'text', text, color: currentColor, x: 0.5, y: 0.5, size: 0.08, rotation: 0 });
}

function addSticker(stickerId) {
  const jitter = () => (Math.random() - 0.5) * 0.2;
  appendItem({ id: uid(), type: 'sticker', stickerId, x: 0.5 + jitter(), y: 0.5 + jitter(), size: 0.22, rotation: jitter() * 60 });
}

function setColor(c) {
  currentColor = c;
  document.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s.title === c));
  const item = selectedText();
  if (item) { item.color = c; refreshItem(item); }
}

function removeItem(id) {
  page.items = page.items.filter((i) => i.id !== id);
  itemEl(id)?.remove();
  dirty = true;
  select(null);
}

function bringToFront() {
  const item = selectedId && findItem(selectedId);
  if (!item) return;
  page.items = page.items.filter((i) => i !== item).concat(item);
  $('stage').append(itemEl(item.id));
  dirty = true;
}

function select(id) {
  selectedId = id;
  updateSelectionUI();
}

function updateSelectionUI() {
  $('stage').querySelectorAll('.item').forEach((el) => el.classList.toggle('selected', el.dataset.id === selectedId));
  $('selectedTools').hidden = !selectedId;
  const sel = selectedText();
  if (sel) {
    $('textInput').value = sel.text;
    $('textHint').textContent = t('editor.editingText', '✏️ 고른 글씨를 고치는 중이에요. (빈 곳을 누르면 새 글씨 모드)');
  } else {
    if ($('textHint').textContent.startsWith('✏️')) $('textInput').value = '';
    $('textHint').textContent = t('editor.textHint', '글씨를 고르면 여기서 바로 고칠 수 있어요.');
  }
}

// 끌어서 옮기기, 손잡이로 크기/방향 바꾸기 (마우스, 손가락 모두)
function setupPointer(stage) {
  stage.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.item');
    if (!el) { select(null); return; }
    e.preventDefault();
    const item = findItem(el.dataset.id);
    select(item.id);

    const handle = e.target.dataset.handle;
    if (handle === 'delete') { removeItem(item.id); return; }

    const rect = stage.getBoundingClientRect();
    const start = { px: e.clientX, py: e.clientY, x: item.x, y: item.y, size: item.size, rot: item.rotation || 0 };
    const mode = handle === 'resize' ? 'resize' : 'drag';
    if (mode === 'resize') {
      start.cx = rect.left + item.x * rect.width;
      start.cy = rect.top + item.y * rect.height;
      start.dist = Math.hypot(e.clientX - start.cx, e.clientY - start.cy) || 1;
      start.angle = Math.atan2(e.clientY - start.cy, e.clientX - start.cx);
    }
    el.setPointerCapture(e.pointerId);

    const move = (ev) => {
      if (mode === 'drag') {
        item.x = clamp(start.x + (ev.clientX - start.px) / rect.width, 0, 1);
        item.y = clamp(start.y + (ev.clientY - start.py) / rect.height, 0, 1);
      } else {
        const [min, max] = SIZE_LIMIT[item.type];
        const dist = Math.hypot(ev.clientX - start.cx, ev.clientY - start.cy);
        const angle = Math.atan2(ev.clientY - start.cy, ev.clientX - start.cx);
        item.size = clamp(start.size * (dist / start.dist), min, max);
        item.rotation = start.rot + ((angle - start.angle) * 180) / Math.PI;
      }
      refreshItem(item);
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

async function save() {
  if (!page.photo) { toast(t('editor.needPhoto', '먼저 사진을 골라 주세요 🖼️')); return; }
  page.title = $('titleInput').value.trim() || t('editor.untitled', '제목 없는 하루');
  page.date = $('dateInput').value || todayStr();
  const btn = $('savePageBtn');
  btn.disabled = true;
  try {
    await storage.savePage(page);
    dirty = false;
    callbacks.onSaved(page);
  } catch (err) {
    console.error(err);
    toast(err.name === 'QuotaExceededError'
      ? t('editor.full', '저장 공간이 꽉 찼어요 😢 내보내기로 백업하고 페이지를 정리해 주세요.')
      : t('editor.saveFail', '저장하지 못했어요: ') + err.message);
  } finally {
    btn.disabled = false;
  }
}
