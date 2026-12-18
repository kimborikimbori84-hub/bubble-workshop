// 사진 위에 글씨와 스티커를 그리는 코드 (꾸미기 화면과 책 화면이 같이 써요)
//
// 위치(x, y)는 사진 크기에 대한 비율(0~1)로 저장해요.
// 그래서 사진이 작게 보이든 크게 보이든 같은 자리에 놓여요.
// size: 스티커는 "사진 너비 대비 스티커 너비", 글씨는 "사진 너비 대비 글자 크기".

import { t } from './i18n.js';
import { getStickerSVG } from './stickers.js';

export function createItemEl(item) {
  const el = document.createElement('div');
  el.className = `item item-${item.type}`;
  el.dataset.id = item.id;
  const content = document.createElement('div');
  content.className = 'item-content';
  el.append(content);
  updateItemEl(el, item);
  return el;
}

export function updateItemEl(el, item) {
  el.style.left = item.x * 100 + '%';
  el.style.top = item.y * 100 + '%';
  el.style.setProperty('--s', item.size);
  el.style.transform = `translate(-50%, -50%) rotate(${item.rotation || 0}deg)`;
  const content = el.firstChild;
  if (item.type === 'text') {
    content.textContent = item.text;
    el.style.color = item.color;
    // 흰 글씨일 때는 테두리를 진하게
    el.style.setProperty('--ol', /^#f{3,6}$/i.test(item.color) ? '#5b4b5a' : '#fff');
  } else if (el.dataset.sticker !== item.stickerId) {
    content.innerHTML = getStickerSVG(item.stickerId);
    el.dataset.sticker = item.stickerId;
  }
}

// 판(stage)을 비우고 사진 + 글씨/스티커를 다시 그려요.
export function renderStage(stage, page, photoUrl) {
  stage.innerHTML = '';
  stage.style.aspectRatio = `${page.width} / ${page.height}`;
  stage.dataset.ratio = page.width / page.height;
  const img = document.createElement('img');
  img.className = 'stage-photo';
  img.src = photoUrl;
  img.alt = page.title || t('photo.alt', '사진');
  img.draggable = false;
  stage.append(img);
  for (const item of page.items) stage.append(createItemEl(item));
}
