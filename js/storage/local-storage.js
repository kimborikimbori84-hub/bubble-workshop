import { t } from '../i18n.js';
// =============================================================
// 브라우저 안(IndexedDB)에 포토북을 저장하는 코드
//
// 다른 파일들은 아래 localStorageAdapter 의 "버튼"만 씁니다:
//
//   [앨범]
//   listAlbums()              모든 앨범 (+ pageCount 페이지 수, coverPhoto 표지 사진)
//   getAlbum(id)              앨범 하나
//   saveAlbum(album)          앨범 저장 (새로 만들기 + 이름/색 바꾸기)
//   deleteAlbum(id)           앨범 지우기 (안의 페이지도 함께 지워져요)
//
//   [페이지]
//   listPages(albumId)        그 앨범의 페이지들 (날짜 순서)
//   getPage(id)               페이지 하나
//   savePage(page)            페이지 저장 (새로 만들기 + 고치기)
//   deletePage(id)            페이지 지우기
//   movePage(pageId, albumId) 페이지를 다른 앨범으로 옮기기
//
//   [파일]
//   exportAll()               전체를 파일로 내보낼 모양으로 만들기
//   exportAlbum(albumId)      앨범 하나만
//   importData(data)          내보낸 파일 내용을 새 복사본으로 추가 (예전 파일도 OK, 원래 것은 안 건드림)
//
// 나중에 Supabase로 바꿀 때는 같은 버튼을 가진 파일을 하나 더 만들면 돼요.
//
// 앨범 모양:   { id, name, color: '#ffd6e0', createdAt, updatedAt }
// 페이지 모양: { id, albumId, title, date: '2026-12-15',
//               photo: Blob(사진), width, height,
//               items: [{ id, type: 'text'|'sticker', x, y, size, rotation, text?, color?, stickerId? }],
//               createdAt, updatedAt }
// =============================================================

// ⚠️ 아래 두 이름표는 사이트 이름이 바뀌어도 그대로 둬요.
//    바꾸면 지금까지 저장한 앨범을 못 찾고, 예전에 내보낸 파일도 못 불러와요.
const DB_NAME = 'mongle-photobook';
const DB_VERSION = 2;        // 1 = 앨범 없던 시절, 2 = 앨범 생김
const PAGES = 'pages';
const ALBUMS = 'albums';
const EXPORT_FORMAT = 'mongle-photobook';
const EXPORT_VERSION = 2;    // 내보낸 파일의 버전 (1 = 예전 파일, 앨범 정보 없음)
const DEFAULT_COLOR = '#ffd6e0';

const newId = () =>
  crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

// 페이지 순서: 날짜가 이른 것부터, 같으면 먼저 만든 것부터
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0);

let dbPromise = null;

function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => upgrade(request.result, request.transaction, event.oldVersion);
      request.onsuccess = () => {
        const db = request.result;
        // 다른 탭에서 더 새 버전이 열리면 이 탭은 연결을 놓아 줘요
        db.onversionchange = () => db.close();
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        alert(t('store.otherTab', '다른 탭에 예전 포토북이 열려 있어요.\n그 탭을 닫고 이 페이지를 새로고침해 주세요.'));
      };
    });
  }
  return dbPromise;
}

// 저장소 모양 만들기/바꾸기. 예전(버전 1) 데이터는 여기서 "내 첫 앨범"으로 옮겨요.
// 이 작업은 한 번에 통째로 처리돼서, 중간에 실패하면 아무것도 바뀌지 않아요.
function upgrade(db, tx, oldVersion) {
  const pages = db.objectStoreNames.contains(PAGES)
    ? tx.objectStore(PAGES)
    : db.createObjectStore(PAGES, { keyPath: 'id' });
  if (!pages.indexNames.contains('albumId')) pages.createIndex('albumId', 'albumId');
  const albums = db.objectStoreNames.contains(ALBUMS)
    ? tx.objectStore(ALBUMS)
    : db.createObjectStore(ALBUMS, { keyPath: 'id' });

  if (oldVersion >= 1 && oldVersion < 2) {
    let firstAlbum = null;
    pages.openCursor().onsuccess = (e) => {
      const cursor = e.target.result;
      if (!cursor) return;
      const page = cursor.value;
      if (!page.albumId) {
        if (!firstAlbum) {
          const now = Date.now();
          firstAlbum = { id: newId(), name: t('store.firstAlbum', '내 첫 앨범'), color: DEFAULT_COLOR, createdAt: now, updatedAt: now };
          albums.put(firstAlbum);
        }
        page.albumId = firstAlbum.id;
        cursor.update(page);
      }
      cursor.continue();
    };
  }
}

// IndexedDB의 옛날 방식(onsuccess)을 await로 쓸 수 있게 바꿔 주는 도우미
function wait(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function transaction(stores, mode) {
  const db = await openDB();
  return db.transaction(stores, mode);
}

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// 🍎 Safari 대비: 저장소(IndexedDB)에서 꺼낸 사진 Blob은 Safari에서
// "저장소 속 파일을 가리키는 표"일 뿐이라, 바로 쓰면 가끔 깨져요(물음표).
// 그래서 사진 내용을 한 번 통째로 읽어서(arrayBuffer) 메모리 속 새 Blob으로 바꿔 써요.
// - 저장하는 모양은 그대로라서 예전 사진과 .json 백업도 그대로 읽혀요.
// - 혹시 읽기에 실패하면 원래 Blob을 그대로 돌려줘요 (화면 쪽 photo-retry.js가 한 번 더 도와줘요).
async function freshPhoto(photo) {
  if (photo instanceof ArrayBuffer) return new Blob([photo], { type: 'image/jpeg' });
  if (!(photo instanceof Blob)) return photo;
  try {
    return new Blob([await photo.arrayBuffer()], { type: photo.type || 'image/jpeg' });
  } catch {
    return photo;
  }
}
const freshPage = async (page) => (page ? { ...page, photo: await freshPhoto(page.photo) } : page);

async function dataURLToBlob(dataURL) {
  const res = await fetch(dataURL);
  return res.blob();
}

async function buildExport(albums, pages) {
  const outPages = [];
  for (const p of pages) outPages.push({ ...p, photo: await blobToDataURL(await freshPhoto(p.photo)) });
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    albums: albums.map(({ id, name, color, createdAt, updatedAt }) => ({ id, name, color, createdAt, updatedAt })),
    pages: outPages,
  };
}

export const localStorageAdapter = {
  // ---------- 앨범 ----------
  async listAlbums() {
    const tx = await transaction([ALBUMS, PAGES], 'readonly');
    const [albums, pages] = await Promise.all([
      wait(tx.objectStore(ALBUMS).getAll()),
      wait(tx.objectStore(PAGES).getAll()),
    ]);
    albums.sort((a, b) => a.createdAt - b.createdAt);
    return Promise.all(albums.map(async (album) => {
      const mine = pages.filter((p) => p.albumId === album.id).sort(byDate);
      return { ...album, pageCount: mine.length, coverPhoto: mine[0] ? await freshPhoto(mine[0].photo) : null };
    }));
  },

  async getAlbum(id) {
    const tx = await transaction(ALBUMS, 'readonly');
    return wait(tx.objectStore(ALBUMS).get(id));
  },

  async saveAlbum(album) {
    const { id, name, color, createdAt } = album;
    const tx = await transaction(ALBUMS, 'readwrite');
    tx.objectStore(ALBUMS).put({
      id, name, color: color || DEFAULT_COLOR, createdAt: createdAt || Date.now(), updatedAt: Date.now(),
    });
    await done(tx);
  },

  async deleteAlbum(id) {
    const tx = await transaction([ALBUMS, PAGES], 'readwrite');
    const pages = tx.objectStore(PAGES);
    const keys = await wait(pages.index('albumId').getAllKeys(id));
    keys.forEach((k) => pages.delete(k));
    tx.objectStore(ALBUMS).delete(id);
    await done(tx);
  },

  // ---------- 페이지 ----------
  async listPages(albumId) {
    const tx = await transaction(PAGES, 'readonly');
    const pages = await wait(tx.objectStore(PAGES).index('albumId').getAll(albumId));
    return Promise.all(pages.sort(byDate).map(freshPage));
  },

  async getPage(id) {
    const tx = await transaction(PAGES, 'readonly');
    return freshPage(await wait(tx.objectStore(PAGES).get(id)));
  },

  async savePage(page) {
    if (!page.albumId) throw new Error(t('store.noAlbum', '페이지가 들어갈 앨범이 정해지지 않았어요.'));
    // 저장소에서 꺼냈던 사진을 다시 넣을 때도 메모리 속 새 Blob으로 넣어요 (Safari 대비)
    const photo = await freshPhoto(page.photo);
    const tx = await transaction(PAGES, 'readwrite');
    tx.objectStore(PAGES).put({ ...page, photo, updatedAt: Date.now() });
    await done(tx);
  },

  async deletePage(id) {
    const tx = await transaction(PAGES, 'readwrite');
    tx.objectStore(PAGES).delete(id);
    await done(tx);
  },

  async movePage(pageId, albumId) {
    // 1) 먼저 읽기만 해서, 사진을 메모리 속 새 Blob으로 바꿔 둬요.
    //    (Safari는 저장소에서 꺼낸 Blob을 그대로 다시 넣으면 사진이 깨질 수 있어요)
    const readTx = await transaction([PAGES, ALBUMS], 'readonly');
    const [target, original] = await Promise.all([
      wait(readTx.objectStore(ALBUMS).get(albumId)),
      wait(readTx.objectStore(PAGES).get(pageId)),
    ]);
    if (!target) throw new Error(t('store.noTarget', '옮길 앨범을 찾지 못했어요.'));
    if (!original) throw new Error(t('store.noPage', '페이지를 찾지 못했어요.'));
    const photo = await freshPhoto(original.photo);
    // 2) 그다음 앨범 이름표만 바꿔서 저장해요. 사진 내용은 그대로예요.
    const tx = await transaction(PAGES, 'readwrite');
    tx.objectStore(PAGES).put({ ...original, photo, albumId, updatedAt: Date.now() });
    await done(tx);
  },

  // ---------- 파일 내보내기 / 불러오기 ----------
  // 사진(Blob)은 파일에 그대로 넣을 수 없어서 글자(data URL)로 바꿔요.
  async exportAll() {
    const tx = await transaction([ALBUMS, PAGES], 'readonly');
    const [albums, pages] = await Promise.all([
      wait(tx.objectStore(ALBUMS).getAll()),
      wait(tx.objectStore(PAGES).getAll()),
    ]);
    return buildExport(albums, pages);
  },

  async exportAlbum(albumId) {
    const album = await this.getAlbum(albumId);
    if (!album) throw new Error(t('store.noAlbumFound', '앨범을 찾지 못했어요.'));
    return buildExport([album], await this.listPages(albumId));
  },

  // 파일 안의 앨범과 페이지를 "새 복사본"으로 추가해요.
  // - 이미 있는 앨범·페이지는 절대 덮어쓰거나 옮기지 않아요.
  // - 불러온 것에는 모두 새 이름표(id)를 붙여서, 원래 것과 완전히 따로 저장돼요.
  //   그래서 어떤 앨범을 지워도 다른 앨범의 페이지는 사라지지 않아요.
  // - 같은 파일을 두 번 불러오면 복사본이 두 번 생겨요.
  // 돌려주는 값: { albums: 추가한 앨범 수, pages: 추가한 페이지 수, isOldFile, copied: 원래 것과 겹쳐서 복사본이 된 앨범 수 }
  async importData(data) {
    if (!data || data.format !== EXPORT_FORMAT || !Array.isArray(data.pages)) {
      throw new Error(t('store.notOurFile', '방울방울 앨범 파일이 아니에요.'));
    }
    const isOldFile = !Array.isArray(data.albums);
    const now = Date.now();

    // 지금 책장에 있는 앨범의 이름표 (겹치는지 보려고)
    const readTx = await transaction(ALBUMS, 'readonly');
    const existingIds = new Set(await wait(readTx.objectStore(ALBUMS).getAllKeys()));

    const albums = [];
    const idMap = new Map(); // 파일 속 앨범 id → 새 앨범 id
    let copied = 0;
    if (isOldFile) {
      // 예전 파일(앨범 없던 시절)은 새 앨범 하나로 불러와요
      const d = new Date();
      albums.push({ id: newId(), name: t('store.importedOn', '불러온 앨범 ({m}월 {d}일)', { m: d.getMonth() + 1, d: d.getDate() }), color: '#e5dcff', createdAt: now, updatedAt: now });
    } else {
      for (const a of data.albums) {
        if (!a || !a.id || idMap.has(a.id)) continue;
        const name = String(a.name || t('store.noName', '이름 없는 앨범'));
        const already = existingIds.has(a.id);
        if (already) copied++;
        const album = {
          id: newId(),
          name: already ? `${name} ${t('store.copy', '(복사본)')}` : name,
          color: a.color || DEFAULT_COLOR,
          createdAt: now + albums.length, // 파일 속 순서대로 책장 끝에 꽂히게
          updatedAt: now,
        };
        idMap.set(a.id, album.id);
        albums.push(album);
      }
    }
    let fallback = null; // 앨범 정보가 빠진 페이지를 담을 앨범

    const pages = [];
    for (const p of data.pages) {
      if (!p || typeof p.photo !== 'string' || !p.photo.startsWith('data:image/')) continue;
      let albumId = isOldFile ? albums[0].id : idMap.get(p.albumId);
      if (!albumId) {
        if (!fallback) {
          fallback = { id: newId(), name: t('store.imported', '불러온 앨범'), color: '#e5dcff', createdAt: now, updatedAt: now };
          albums.push(fallback);
        }
        albumId = fallback.id;
      }
      pages.push({
        ...p,
        id: newId(),            // 언제나 새 이름표 = 언제나 새 복사본
        albumId,
        items: Array.isArray(p.items) ? p.items : [],
        photo: await dataURLToBlob(p.photo),
        createdAt: p.createdAt || now,
      });
    }

    // add()는 "새로 넣기만" 해요. 혹시라도 같은 이름표가 있으면 덮어쓰지 않고 전체를 취소해요.
    const tx = await transaction([ALBUMS, PAGES], 'readwrite');
    albums.forEach((a) => tx.objectStore(ALBUMS).add(a));
    pages.forEach((p) => tx.objectStore(PAGES).add(p));
    await done(tx);
    return { albums: albums.length, pages: pages.length, isOldFile, copied };
  },
};
