import { t } from './i18n.js';
// =============================================================
// 🖼️ 사진이 깨지면 다시 불러오기
// Safari는 저장소(IndexedDB)에서 꺼낸 사진을 처음에 가끔 못 읽어요(물음표).
// 그럴 때 저장소에서 사진을 한 번 더 꺼내 새 주소로 다시 그려요.
// - 다시 시도는 최대 2번 (무한 반복 없음)
// - 그래도 안 되면 물음표 대신 "사진을 불러오는 중이야 🫧" 표시
// =============================================================

const MAX_RETRY = 2;

// img: 사진 그림, getBlob: 저장소에서 사진(Blob)을 다시 꺼내는 함수
// onNewUrl(url): 새로 만든 주소를 알려 줘요 (나중에 지울 수 있게)
export function retryPhoto(img, getBlob, onNewUrl) {
  let tries = 0;
  const fail = async () => {
    if (tries >= MAX_RETRY) { showFallback(img); return; }
    tries++;
    try {
      const blob = await getBlob();
      if (!blob) throw new Error('사진이 없어요');
      const url = URL.createObjectURL(blob);
      onNewUrl?.(url);
      img.src = url; // 또 깨지면 error가 다시 와서 다음 시도
    } catch {
      fail();
    }
  };
  img.addEventListener('error', fail);
  img.addEventListener('load', () => hideFallback(img));
}

function showFallback(img) {
  img.classList.add('photo-broken');
  const box = img.parentElement;
  if (!box || box.querySelector(':scope > .photo-fallback')) return;
  const note = document.createElement('span');
  note.className = 'photo-fallback';
  note.setAttribute('role', 'img');
  const loadingText = t('photo.loading', '사진을 불러오는 중이야');
  note.setAttribute('aria-label', loadingText);
  note.innerHTML = `<span class="pf-bubble">🫧</span><span class="pf-text">${loadingText}</span>`;
  box.append(note);
}

function hideFallback(img) {
  img.classList.remove('photo-broken');
  img.parentElement?.querySelector(':scope > .photo-fallback')?.remove();
}
