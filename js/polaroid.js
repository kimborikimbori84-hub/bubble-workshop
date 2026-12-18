// =============================================================
// 🖼️ 폴라로이드 인화
// 꾸민 페이지(사진 + 글씨 + 스티커)를 폴라로이드 모양 PNG로 만들어요.
// - 화면을 찍는 게 아니라 캔버스에 하나씩 직접 그려요 (Safari에서도 똑같이 나와요)
// - 사진은 자르지 않고 원래 비율 그대로
// - 아래 흰 여백: 날짜 + 제목 + 작은 "🫧 방울방울 공방"
// - 저장 데이터는 절대 바꾸지 않아요 (읽기만 해요)
// =============================================================

import { t, CANVAS_FONT, CANVAS_FONT_NAME } from './i18n.js';
import { storage } from './storage/index.js';
import { getStickerSVG } from './stickers.js';
import { toast, formatDate } from './util.js';

const FRAME_KEY = 'bubble-polaroid-frame';
const FRAMES = [
  { id: 'white', name: '흰색', value: '#ffffff' },
  { id: 'milk', name: '딸기우유', value: '#ffd6e0' },
  { id: 'mint', name: '민트', value: '#c9f2e0' },
  { id: 'banana', name: '바나나', value: '#fff3b8' },
  { id: 'lavender', name: '라벤더', value: '#e4dbff' },
  { id: 'soda', name: '소다', value: '#d6ebff' },
  { id: 'peach', name: '복숭아', value: '#ffe0cc' },
];
const INK = '#5b4b5a';
const PHOTO_SHORT = 1600; // 사진 짧은 쪽 크기
const PHOTO_LONG_MAX = 2400;

let dlg = null;

export async function openPolaroid(pageRef) {
  // 사진은 저장소에서 새로 꺼내요 (Safari 대비 처리된 사진)
  const page = (await storage.getPage(pageRef.id)) || pageRef;
  if (!dlg) dlg = buildDialog();
  let frame = localStorage.getItem(FRAME_KEY);
  if (!FRAMES.some((f) => f.value === frame)) frame = FRAMES[0].value;

  const preview = dlg.querySelector('.polaroid-preview');
  const colors = dlg.querySelector('.polaroid-colors');
  const saveBtn = dlg.querySelector('[data-act=save]');
  const shareBtn = dlg.querySelector('[data-act=share]');
  let blob = null, url = null, token = 0;

  const render = async () => {
    const my = ++token;
    blob = null;
    saveBtn.disabled = shareBtn.disabled = true;
    preview.classList.add('loading');
    try {
      const made = await makePolaroid(page, frame);
      if (my !== token) return;
      blob = made;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      preview.src = url;
      saveBtn.disabled = shareBtn.disabled = false;
    } catch (e) {
      console.error(e);
      toast(t('polaroid.fail', '앗, 인화하다가 문제가 생겼어요 😢'));
    } finally {
      if (my === token) preview.classList.remove('loading');
    }
  };

  colors.innerHTML = '';
  for (const f of FRAMES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cover-color' + (f.value === frame ? ' active' : '');
    b.style.background = f.value;
    const fname = t(`polaroid.frame.${f.id}`, f.name);
    b.title = fname;
    b.setAttribute('aria-label', t('polaroid.frameLabel', '테두리 {name}', { name: fname }));
    b.addEventListener('click', () => {
      frame = f.value;
      localStorage.setItem(FRAME_KEY, frame);
      colors.querySelectorAll('.cover-color').forEach((x) => x.classList.toggle('active', x === b));
      render();
    });
    colors.append(b);
  }

  const name = fileName(page);
  const file = () => new File([blob], name, { type: 'image/png' });
  const canShare = !!navigator.canShare && (() => { try { return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; } })();
  shareBtn.hidden = !canShare;

  const stop = new AbortController();
  saveBtn.addEventListener('click', () => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    toast(t('polaroid.saved', '🖼️ 폴라로이드를 저장했어요!'));
  }, { signal: stop.signal });
  shareBtn.addEventListener('click', async () => {
    if (!blob) return;
    try {
      await navigator.share({ files: [file()], title: page.title || t('polaroid.shareTitle', '방울방울 폴라로이드') });
    } catch (e) {
      if (e.name !== 'AbortError') toast(t('polaroid.shareFail', '공유가 안 됐어요. 💾 저장하기로 저장해 주세요'));
    }
  }, { signal: stop.signal });
  dlg.querySelector('[data-act=close]').addEventListener('click', () => dlg.close(), { signal: stop.signal });
  dlg.addEventListener('close', () => {
    stop.abort();
    token++;
    preview.removeAttribute('src');
    if (url) URL.revokeObjectURL(url);
  }, { signal: stop.signal });

  dlg.showModal();
  render();
}

function buildDialog() {
  const d = document.createElement('dialog');
  d.className = 'soft-dialog polaroid-dialog';
  d.id = 'polaroidDialog';
  d.innerHTML = `
    <h3>${t('polaroid.title', '🖼️ 폴라로이드 인화')}</h3>
    <div class="polaroid-stage"><img class="polaroid-preview loading" alt="${t('polaroid.previewAlt', '폴라로이드 미리 보기')}"></div>
    <span class="field-label">${t('polaroid.frameColor', '테두리 색')}</span>
    <div class="polaroid-colors cover-colors"></div>
    <p class="polaroid-tip">${t('polaroid.tip', '📱 휴대폰에서는 사진을 길게 눌러 저장할 수도 있어요')}</p>
    <div class="cam-row dialog-buttons">
      <button type="button" class="btn" data-act="close">${t('common.close', '닫기')}</button>
      <button type="button" class="btn btn-yellow" data-act="share" hidden>${t('polaroid.share', '📤 공유하기')}</button>
      <button type="button" class="btn btn-pink" data-act="save">${t('polaroid.save', '💾 저장하기')}</button>
    </div>`;
  document.body.append(d);
  return d;
}

function fileName(page) {
  const safe = (page.title || t('polaroid.file', '폴라로이드')).replace(/[\\/:*?"<>|\n\r]+/g, ' ').trim().slice(0, 40) || '폴라로이드';
  return `${page.date || 'photo'}_${safe}.png`;
}

// ---------- 그리기 ----------
export async function makePolaroid(page, frame) {
  // Jua 글씨체가 준비될 때까지 기다려요 (안 그러면 다른 글씨체로 그려져요)
  try { await Promise.all([document.fonts.load('40px Jua', '방울가A1'), document.fonts.load(`40px "${CANVAS_FONT_NAME}"`, '방울あ泡A1'), document.fonts.ready]); } catch { /* 없으면 기본 글씨체 */ }

  const photo = await loadImage(page.photo);
  const ratio = (page.width && page.height) ? page.width / page.height : photo.naturalWidth / photo.naturalHeight;
  let PW, PH;
  if (ratio >= 1) { PH = PHOTO_SHORT; PW = Math.min(PHOTO_LONG_MAX, Math.round(PH * ratio)); PH = Math.round(PW / ratio); }
  else { PW = PHOTO_SHORT; PH = Math.min(PHOTO_LONG_MAX, Math.round(PW / ratio)); PW = Math.round(PH * ratio); }

  const B = Math.min(PW, PH);
  const side = Math.round(B * 0.06);
  const bottom = Math.round(B * 0.3);
  const W = PW + side * 2, H = PH + side + bottom;

  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // 종이 (살짝 그라데이션으로 인화지 느낌)
  g.fillStyle = frame;
  g.fillRect(0, 0, W, H);
  const sheen = g.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0, 'rgba(255,255,255,.35)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, W, H);

  // 사진 (자리를 꽉 채우게, 화면과 같은 방식)
  g.save();
  g.translate(side, side);
  g.beginPath(); g.rect(0, 0, PW, PH); g.clip();
  drawCover(g, photo, PW, PH);
  // 사진 안쪽 아주 옅은 그림자 (사진이 종이에 붙은 느낌)
  g.strokeStyle = 'rgba(91,75,90,.12)'; g.lineWidth = Math.max(2, B * 0.003); g.strokeRect(0, 0, PW, PH);
  for (const item of page.items || []) {
    if (item.type === 'text') drawText(g, item, PW, PH);
    else await drawSticker(g, item, PW, PH);
  }
  g.restore();

  // 아래 여백: 날짜, 제목, 공방 이름
  const ink = isDark(frame) ? '#fff' : INK;
  const cx = W / 2;
  const top = side + PH;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = ink;
  const title = page.title || '';
  let fs = Math.round(bottom * 0.26);
  g.font = `${fs}px ${CANVAS_FONT}`;
  while (fs > 10 && g.measureText(title).width > PW * 0.92) { fs -= 2; g.font = `${fs}px ${CANVAS_FONT}`; }
  g.fillText(title, cx, top + bottom * 0.42);
  if (page.date) {
    g.globalAlpha = 0.65;
    g.font = `${Math.round(bottom * 0.13)}px ${CANVAS_FONT}`;
    g.fillText(formatDate(page.date), cx, top + bottom * 0.17);
  }
  g.globalAlpha = 0.5;
  g.textAlign = 'right';
  g.font = `${Math.round(bottom * 0.1)}px ${CANVAS_FONT}`;
  g.fillText('🫧 ' + t('site.name', '방울방울 공방'), W - side, top + bottom * 0.8);
  g.globalAlpha = 1;

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG를 못 만들었어요'))), 'image/png'));
}

function drawCover(g, img, w, h) {
  const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * r, dh = img.naturalHeight * r;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

// 글씨: 화면처럼 가운데 기준, 크기는 사진 너비 대비, 흰(또는 진한) 테두리
function drawText(g, item, PW, PH) {
  const fs = item.size * PW;
  const lines = String(item.text || '').split('\n');
  const lh = fs * 1.15;
  g.save();
  g.translate(item.x * PW, item.y * PH);
  g.rotate(((item.rotation || 0) * Math.PI) / 180);
  g.font = `${fs}px ${CANVAS_FONT}`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const boxW = Math.max(...lines.map((l) => g.measureText(l).width));
  const outline = /^#f{3,6}$/i.test(item.color || '') ? INK : '#fff';
  lines.forEach((line, i) => {
    const x = -boxW / 2, y = -((lines.length - 1) * lh) / 2 + i * lh;
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = fs * 0.15; g.shadowOffsetY = fs * 0.1;
    g.strokeStyle = outline; g.lineWidth = fs * 0.12;
    g.strokeText(line, x, y);
    g.shadowColor = 'transparent';
    g.fillStyle = item.color || INK;
    g.fillText(line, x, y);
  });
  g.restore();
}

// 스티커: 그림(SVG)은 그림으로, 이모지는 글자로 그려요 (Safari에서 더 확실해요)
async function drawSticker(g, item, PW, PH) {
  const size = item.size * PW;
  g.save();
  g.translate(item.x * PW, item.y * PH);
  g.rotate(((item.rotation || 0) * Math.PI) / 180);
  g.shadowColor = 'rgba(0,0,0,.15)'; g.shadowBlur = size * 0.03; g.shadowOffsetY = size * 0.02;
  if (item.stickerId?.startsWith('emoji:')) {
    g.font = `${size * 0.78}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(item.stickerId.slice(6), 0, size * 0.04);
  } else {
    try {
      // 그림 속 글씨(예: LOVE)는 그림으로 그리면 Jua 글씨체를 못 써요.
      // 그래서 글씨만 빼서 그림을 그린 다음, 글씨는 캔버스에 Jua로 따로 써요.
      const doc = new DOMParser().parseFromString(getStickerSVG(item.stickerId), 'image/svg+xml');
      const svgEl = doc.documentElement;
      const texts = [...svgEl.querySelectorAll('text')].map((t) => {
        t.remove();
        return { text: t.textContent, x: +t.getAttribute('x') || 0, y: +t.getAttribute('y') || 0, fs: +t.getAttribute('font-size') || 16, fill: t.getAttribute('fill') || INK };
      });
      svgEl.setAttribute('width', Math.round(size));
      svgEl.setAttribute('height', Math.round(size));
      const svg = new XMLSerializer().serializeToString(svgEl);
      const img = await loadImage(new Blob([svg], { type: 'image/svg+xml' }));
      g.drawImage(img, -size / 2, -size / 2, size, size);
      g.shadowColor = 'transparent';
      const k = size / 100; // 스티커 그림판(100×100) → 실제 크기
      for (const t of texts) {
        g.font = `${t.fs * k}px ${CANVAS_FONT}`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = t.fill;
        g.fillText(t.text, (t.x - 50) * k, (t.y - 50) * k);
      }
    } catch { /* 스티커 하나가 안 그려져도 나머지는 계속 */ }
  }
  g.restore();
}

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('그림을 못 읽었어요')); };
    img.src = url;
  });
}

function isDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 120;
}
