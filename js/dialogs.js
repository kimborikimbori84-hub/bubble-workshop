// 앨범 만들기/바꾸기 창, 페이지 옮기기 창

import { t } from './i18n.js';
import { $, toast } from './util.js';

// 고를 수 있는 표지 색
export const COVER_COLORS = [
  { id: 'pink', name: '분홍', value: '#ffd6e0' },
  { id: 'mint', name: '민트', value: '#c9f2e0' },
  { id: 'yellow', name: '노랑', value: '#fff3b8' },
  { id: 'lavender', name: '라벤더', value: '#e5dcff' },
  { id: 'sky', name: '하늘', value: '#d8ecff' },
  { id: 'apricot', name: '살구', value: '#ffe0cc' },
];

// 앨범 창을 열고, "만들기/바꾸기"를 누르면 { name, color }, 취소하면 null 을 돌려줘요.
export function albumDialog({ title, okLabel, name = '', color = COVER_COLORS[0].value }) {
  const dialog = $('albumDialog');
  const input = $('albumNameInput');
  const row = $('albumColorRow');
  let chosen = color;

  $('albumDialogTitle').textContent = title;
  $('albumOkBtn').textContent = okLabel;
  input.value = name;

  const preview = () => {
    $('albumPreview').style.setProperty('--cover', chosen);
    $('albumPreviewName').textContent = input.value.trim() || t('album.newAlbum', '새 앨범');
  };

  row.innerHTML = '';
  for (const c of COVER_COLORS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cover-color' + (c.value === chosen ? ' active' : '');
    b.style.background = c.value;
    const cname = t(`albumDlg.colorName.${c.id}`, c.name);
    b.title = cname;
    b.setAttribute('aria-label', cname);
    b.addEventListener('click', () => {
      chosen = c.value;
      row.querySelectorAll('.cover-color').forEach((x) => x.classList.toggle('active', x === b));
      preview();
    });
    row.append(b);
  }
  preview();

  return new Promise((resolve) => {
    const stop = new AbortController(); // 창이 닫히면 이번에 붙인 이벤트를 모두 떼어내요
    const { signal } = stop;
    let result = null;

    const ok = () => {
      const n = input.value.trim();
      if (!n) { toast(t('albumDlg.needName', '앨범 이름을 적어 주세요 ✏️')); input.focus(); return; }
      result = { name: n, color: chosen };
      dialog.close();
    };
    input.addEventListener('input', preview, { signal });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) ok(); }, { signal });
    $('albumOkBtn').addEventListener('click', ok, { signal });
    $('albumCancelBtn').addEventListener('click', () => dialog.close(), { signal });
    dialog.addEventListener('close', () => { stop.abort(); resolve(result); }, { signal });

    dialog.showModal();
    input.focus();
  });
}

// 옮길 앨범을 고르면 그 앨범 id, 취소하면 null 을 돌려줘요.
export function chooseAlbumDialog(albums) {
  const dialog = $('moveDialog');
  const list = $('moveList');
  list.innerHTML = '';

  return new Promise((resolve) => {
    const stop = new AbortController();
    const { signal } = stop;
    let result = null;

    for (const a of albums) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'move-item';
      b.style.setProperty('--cover', a.color);
      b.innerHTML = '<span class="move-swatch"></span><span class="move-name"></span><span class="move-count"></span>';
      b.querySelector('.move-name').textContent = a.name;
      b.querySelector('.move-count').textContent = `📄 ${a.pageCount}`;
      b.addEventListener('click', () => { result = a.id; dialog.close(); }, { signal });
      list.append(b);
    }
    $('moveCancelBtn').addEventListener('click', () => dialog.close(), { signal });
    dialog.addEventListener('close', () => { stop.abort(); resolve(result); }, { signal });
    dialog.showModal();
  });
}
