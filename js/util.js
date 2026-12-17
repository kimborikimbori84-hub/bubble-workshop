// 여러 파일에서 같이 쓰는 작은 도우미들

export const $ = (id) => document.getElementById(id);

export function uid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const pad = (n) => String(n).padStart(2, '0');

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// '2026-12-15' → '2026. 12. 15'
export function formatDate(str) {
  if (!str) return '';
  const [y, m, d] = str.split('-');
  return `${y}. ${m}. ${d}`;
}

let toastTimer;
export function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
