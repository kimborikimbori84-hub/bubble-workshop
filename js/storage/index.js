// =============================================================
// 저장소 스위치: "지금 어떤 저장소를 쓸지" 여기서 한 번만 정해요.
//
// 나중에 Supabase를 붙일 때:
//   1) supabase-storage.js 를 만들고 local-storage.js 와 똑같은 함수를 만들어요.
//      앨범: listAlbums, getAlbum, saveAlbum, deleteAlbum
//      페이지: listPages, getPage, savePage, deletePage, movePage
//      파일: exportAll, exportAlbum, importData
//   2) 아래 두 줄을 바꿔요.
//        import { supabaseAdapter } from './supabase-storage.js';
//        export const storage = supabaseAdapter;
//   다른 파일은 고치지 않아도 돼요.
// =============================================================

import { localStorageAdapter } from './local-storage.js';

export const storage = localStorageAdapter;

// -------------------------------------------------------------
// 영구 보관(persistent storage) 요청
// 브라우저는 저장 공간이 모자라면 사이트 데이터를 지울 수 있어요.
// "영구 보관"이 허락되면 사용자가 직접 지우기 전에는 지우지 않아요.
// 돌려주는 값: 'granted'(허락됨) | 'denied'(거절됨) | 'unsupported'(지원 안 함)
// -------------------------------------------------------------
export async function requestPersistentStorage() {
  if (!navigator.storage || !navigator.storage.persist) return 'unsupported';
  try {
    if (await navigator.storage.persisted()) return 'granted';
    return (await navigator.storage.persist()) ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

export async function getStorageInfo() {
  const info = { persisted: false, usage: 0, quota: 0 };
  if (navigator.storage) {
    if (navigator.storage.persisted) info.persisted = await navigator.storage.persisted();
    if (navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      info.usage = est.usage || 0;
      info.quota = est.quota || 0;
    }
  }
  return info;
}
