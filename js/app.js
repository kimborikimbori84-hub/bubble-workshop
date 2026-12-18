// 앱의 시작점: 공방 홈 ↔ 방들 화면 전환, 앨범 관리, 내보내기/불러오기, 영구 보관 요청

import { storage, requestPersistentStorage, getStorageInfo } from './storage/index.js';
import { initEditor, openEditor, isDirty } from './editor.js';
import { initBook, showBook } from './book.js';
import { renderShelf } from './shelf.js';
import { initHome } from './home.js';
import { roomOf, roomName, ROOMS } from './rooms.js';
import { t, applyI18n, loadLangFont, openLangMenu, locale } from './i18n.js';
import { initAsmrRoom, openToy, closeToy } from './rooms/asmr/asmr-room.js';
import { bindSoundButton } from './rooms/asmr/sound.js';
import { initStarsRoom, openStars, closeStars } from './rooms/stars/stars-room.js';
import { initPotRoom, openPot } from './rooms/pot/pot-room.js';
import { initFortuneRoom, openFortune } from './rooms/fortune/fortune-room.js';
import { initClawRoom, openClaw, closeClaw } from './rooms/claw/claw-room.js';
import { initBugMail } from './bug-mail.js';
import { initHowto, setHowto } from './howto.js';
import { openPolaroid } from './polaroid.js';
import { albumDialog, chooseAlbumDialog } from './dialogs.js';
import { $, toast, todayStr, uid } from './util.js';

let currentAlbum = null; // 지금 열려 있는 앨범

const SITE_NAME = t('site.name', '방울방울 공방');

// 화면 하나만 보이게 하고, 지금 있는 방에 맞춰 위쪽 메뉴와 탭 제목을 바꿔요
function showView(name) {
  if (name !== 'toy') closeToy(); // 장난감 화면을 떠나면 장난감 정리
  if (name !== 'stars') closeStars(); // 별자리 방을 떠나면 밤하늘 멈추기
  if (name !== 'claw') closeClaw();   // 인형 뽑기 방을 떠나면 기계 멈추기
  document.querySelectorAll('main > .view').forEach((v) => { v.hidden = v.id !== 'view-' + name; });
  const room = roomOf(name);
  document.querySelectorAll('[data-room-nav]').forEach((el) => { el.hidden = !room || el.dataset.roomNav !== room.id; });
  document.title = room ? `${roomName(room)} · ${SITE_NAME}` : SITE_NAME;
  // ❓ 어떻게 놀아요? (장난감 화면은 장난감을 열 때 정해요)
  if (name !== 'toy') setHowto(room?.howto ? { key: room.id, title: `${room.emoji} ${roomName(room)}`, lines: room.howto } : null);
  document.querySelectorAll('.nav [data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === name));
  window.scrollTo(0, 0);
}

function confirmLeave() {
  return $('view-editor').hidden || !isDirty() || confirm(t('editor.leave', '저장하지 않은 내용이 있어요. 그래도 나갈까요?'));
}

// ---------- 화면 이동 ----------
function goHome() {
  currentAlbum = null;
  showView('home');
}

async function goShelf() {
  currentAlbum = null;
  await renderShelf({ onOpen: (id) => goAlbum(id), onCreate: createAlbum });
  showView('shelf');
  updateStorageStatus();
}

async function goAlbum(albumId, focusPageId) {
  const album = await storage.getAlbum(albumId);
  if (!album) return goShelf();
  currentAlbum = album;
  await showBook(album, focusPageId);
  showView('book');
}

function goEditor(page) {
  openEditor(page, currentAlbum.id);
  showView('editor');
}

// 🎧 ASMR 방
function goClaw() {
  showView('claw');
  openClaw();
}

function goFortune() {
  showView('fortune');
  openFortune();
}

function goPot() {
  showView('pot');
  openPot();
}

function goStars() {
  showView('stars');  // 화면을 먼저 보여 줘야 하늘 크기를 잴 수 있어요
  openStars();
}

function goAsmr() {
  showView('asmr');
}

async function goToy(id) {
  showView('toy');      // 화면을 먼저 보여 줘야 무대 크기를 잴 수 있어요
  await openToy(id);
}

// ---------- 앨범 ----------
async function createAlbum() {
  const r = await albumDialog({ title: t('albumDlg.newTitle', '➕ 새 앨범 만들기'), okLabel: t('albumDlg.create', '만들기') });
  if (!r) return;
  const album = { id: uid(), name: r.name, color: r.color, createdAt: Date.now() };
  await storage.saveAlbum(album);
  toast(t('album.created', '"{name}" 앨범을 만들었어요 📚', { name: album.name }));
  await goAlbum(album.id);
}

async function editAlbum() {
  const r = await albumDialog({
    title: t('albumDlg.editTitle', '✏️ 앨범 이름·색 바꾸기'), okLabel: t('albumDlg.change', '바꾸기'),
    name: currentAlbum.name, color: currentAlbum.color,
  });
  if (!r) return;
  await storage.saveAlbum({ ...currentAlbum, ...r });
  toast(t('album.changed', '앨범을 바꿨어요 ✨'));
  await goAlbum(currentAlbum.id);
}

async function deleteAlbum() {
  const n = (await storage.listPages(currentAlbum.id)).length;
  const msg = t('album.deleteConfirm', '정말 지울까요?\n\n"{name}" 앨범과 그 안의 페이지 {n}장이 함께 지워지고, 되돌릴 수 없어요.', { name: currentAlbum.name, n })
    + (n ? t('album.deleteTip', '\n\n남기고 싶은 페이지가 있으면 먼저 📦 다른 앨범으로 옮기거나 💾 이 앨범 내보내기로 백업해 주세요.') : '');
  if (!confirm(msg)) return;
  await storage.deleteAlbum(currentAlbum.id);
  toast(t('album.deleted', '앨범을 지웠어요.'));
  await goShelf();
}

async function movePage(page) {
  const others = (await storage.listAlbums()).filter((a) => a.id !== page.albumId);
  if (!others.length) {
    toast(t('move.none', '옮길 다른 앨범이 없어요. 책장에서 ➕ 새 앨범을 먼저 만들어 주세요.'));
    return;
  }
  const targetId = await chooseAlbumDialog(others);
  if (!targetId) return;
  await storage.movePage(page.id, targetId);
  toast(t('move.done', '"{name}" 앨범으로 옮겼어요 📦', { name: others.find((a) => a.id === targetId).name }));
  await goAlbum(currentAlbum.id);
}

// ---------- 아래쪽 저장 상태 표시 ----------
async function updateStorageStatus() {
  const info = await getStorageInfo();
  const mb = (n) => (n / 1024 / 1024).toFixed(1);
  const used = info.quota ? t('storage.used', ' · 사용 {u}MB / 약 {q}MB', { u: mb(info.usage), q: mb(info.quota) }) : '';
  $('storageStatus').textContent = (info.persisted
    ? t('storage.on', '🔒 영구 보관 켜짐: 브라우저가 공간이 부족해도 마음대로 지우지 않아요')
    : t('storage.off', '⚠️ 영구 보관이 아직 허락되지 않았어요. 가끔 "내보내기"로 백업해 주세요')) + used;
}

// 영구 보관 요청 (브라우저에 따라 자동 허락, 팝업 질문, 또는 조용히 거절)
async function askPersist() {
  await requestPersistentStorage();
  updateStorageStatus();
}

// ---------- 내보내기 / 불러오기 ----------
function download(data, filename) {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 파일 이름에 쓸 수 없는 글자 빼기
const safeName = (s) => s.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 30);

async function exportEverything() {
  try {
    const data = await storage.exportAll();
    if (!data.albums.length) { toast(t('io.nothing', '내보낼 앨범이 없어요.')); return; }
    download(data, `photobook-all-${todayStr()}.json`);
    toast(t('io.exported', '앨범 {a}개, 페이지 {p}장을 내보냈어요 💾', { a: data.albums.length, p: data.pages.length }));
  } catch (err) {
    toast(t('io.exportFail', '내보내지 못했어요: ') + err.message);
  }
}

async function exportCurrentAlbum() {
  try {
    const data = await storage.exportAlbum(currentAlbum.id);
    download(data, `album-${safeName(currentAlbum.name)}-${todayStr()}.json`);
    toast(t('io.exportedOne', '"{name}" 앨범(페이지 {p}장)을 내보냈어요 💾', { name: currentAlbum.name, p: data.pages.length }));
  } catch (err) {
    toast(t('io.exportFail', '내보내지 못했어요: ') + err.message);
  }
}

async function importFile(file) {
  try {
    const data = JSON.parse(await file.text());
    const pageCount = Array.isArray(data.pages) ? data.pages.length : 0;
    const question = Array.isArray(data.albums)
      ? t('io.confirm', '파일 안의 앨범 {a}개(페이지 {p}장)를 책장에 넣을까요?\n(지금 있는 앨범과 페이지는 그대로 두고, 새 복사본으로 따로 추가해요)', { a: data.albums.length, p: pageCount })
      : t('io.confirmOld', '예전 방식으로 내보낸 파일이에요.\n페이지 {p}장을 새 앨범으로 불러올까요?\n(지금 있는 페이지는 그대로 두고, 새 복사본으로 따로 추가해요)', { p: pageCount });
    if (!confirm(question)) return;
    const r = await storage.importData(data);
    toast(r.isOldFile
      ? t('io.importedOld', '예전 파일의 페이지 {p}장을 새 앨범으로 불러왔어요 📂', { p: r.pages })
      : t('io.imported', '앨범 {a}개, 페이지 {p}장을 불러왔어요 📂', { a: r.albums, p: r.pages }) + (r.copied ? t('io.copied', ' (이미 있던 앨범 {n}개는 "(복사본)"으로)', { n: r.copied }) : ''));
    if (confirmLeave()) await goShelf();
  } catch (err) {
    toast(err instanceof SyntaxError ? t('io.badFile', '파일을 읽을 수 없어요. 포토북 .json 파일인지 확인해 주세요.') : err.message);
  }
}

// ---------- 시작 ----------
function init() {
  loadLangFont();
  applyI18n();   // 🌐 화면 글씨를 고른 언어로 (가장 먼저)
  initEditor({
    onSaved: async (page) => {
      toast(t('editor.saved', '페이지를 저장했어요 💖'));
      askPersist(); // 저장 버튼을 누른 순간에 다시 요청 (일부 브라우저는 이때만 허락해요)
      await goAlbum(page.albumId, page.id);
    },
    onCancel: () => { if (confirmLeave()) goAlbum(currentAlbum.id); },
  });

  initBook({
    onEdit: (page) => goEditor(page),
    onMove: movePage,
    onPolaroid: (page) => openPolaroid(page),
    onDelete: async (page) => {
      if (!confirm(t('album.pageDeleteConfirm', '"{title}" 페이지를 지울까요? 되돌릴 수 없어요.', { title: page.title }))) return;
      await storage.deletePage(page.id);
      toast(t('album.pageDeleted', '페이지를 지웠어요.'));
      await goAlbum(currentAlbum.id);
      updateStorageStatus();
    },
  });

  document.querySelectorAll('[data-nav="shelf"]').forEach((btn) => {
    btn.addEventListener('click', () => { if (confirmLeave()) goShelf(); });
  });
  document.querySelectorAll('[data-nav="home"]').forEach((btn) => {
    btn.addEventListener('click', () => { if (confirmLeave()) goHome(); });
  });
  $('backToShelfBtn').addEventListener('click', goShelf);
  $('newPageBtn').addEventListener('click', () => goEditor(null));
  $('emptyNewPageBtn').addEventListener('click', () => goEditor(null));
  $('editAlbumBtn').addEventListener('click', editAlbum);
  $('exportAlbumBtn').addEventListener('click', exportCurrentAlbum);
  $('deleteAlbumBtn').addEventListener('click', deleteAlbum);

  $('exportBtn').addEventListener('click', exportEverything);
  $('importInput').addEventListener('change', (e) => {
    if (e.target.files[0]) importFile(e.target.files[0]);
    e.target.value = '';
  });

  // 저장 안 하고 창을 닫으려 하면 물어보기
  window.addEventListener('beforeunload', (e) => {
    if (!$('view-editor').hidden && isDirty()) e.preventDefault();
  });

  initAsmrRoom({ onOpenToy: goToy });
  bindSoundButton($('soundBtn'));
  bindSoundButton($('starSoundBtn'));
  initStarsRoom();
  bindSoundButton($('potSoundBtn'));
  initPotRoom();
  bindSoundButton($('fortuneSoundBtn'));
  initFortuneRoom();
  bindSoundButton($('clawSoundBtn'));
  initClawRoom();
  document.querySelectorAll('[data-nav="asmr"]').forEach((btn) => btn.addEventListener('click', goAsmr));
  $('backToToysBtn').addEventListener('click', goAsmr);

  initBugMail();
  initHowto();
  $('langBtn').addEventListener('click', openLangMenu);
  $('langNavBtn').addEventListener('click', openLangMenu);
  // 위쪽 메뉴의 방 이름표도 지금 언어로
  document.querySelectorAll('[data-room-chip]').forEach((el) => {
    const room = ROOMS.find((r) => r.id === el.dataset.roomChip);
    if (room) el.textContent = `${room.emoji} ${roomName(room)}`;
  });
  initHome({ onEnter: (roomId) => ROOM_ENTRANCES[roomId]?.() });
  askPersist();
  goHome(); // 사이트를 열면 항상 공방 홈부터
}

// 방에 들어가면 할 일 (새 방을 만들면 여기에 한 줄 추가)
const ROOM_ENTRANCES = {
  album: () => goShelf(),
  asmr: () => goAsmr(),
  stars: () => goStars(),
  pot: () => goPot(),
  fortune: () => goFortune(),
  claw: () => goClaw(),
};

init();
