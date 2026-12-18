import { t } from './i18n.js';
// 사진 크기 줄이기: 긴 쪽이 1600px보다 크면 1600px로 줄이고 JPEG로 압축해요.

export const MAX_SIDE = 1600;
const QUALITY = 0.85; // 0~1, 클수록 선명하지만 파일이 커져요

export async function resizeImage(file, maxSide = MAX_SIDE, quality = QUALITY) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error(t('photo.onlyImage', '사진 파일만 올릴 수 있어요.'));
  }
  const img = await loadImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const width = Math.round(w * scale);
  const height = Math.round(h * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // 투명한 PNG도 흰 배경으로
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(t('photo.convertFail', '사진을 바꾸지 못했어요.')))), 'image/jpeg', quality);
  });
  return { blob, width, height };
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(t('photo.openFail', '사진을 열 수 없어요. (아이폰 HEIC 사진이면 JPG로 바꿔서 올려 주세요)')));
    };
    img.src = url;
  });
}
