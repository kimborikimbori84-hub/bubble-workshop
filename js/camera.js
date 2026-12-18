// =============================================================
// 📷 카메라로 사진 찍기
//
// 흐름: 창 열기 → 카메라 켜기(미리보기) → 3,2,1 → 찰칵(반짝) → 확인 화면
//       → "이 사진 쓰기"면 사진을 꾸미기 화면으로 넘기기
//
// 카메라는 다음 경우에 꼭 꺼요:
//   창을 닫을 때(✕, Esc), 사진을 쓸 때, 찍은 사진을 확인할 때, 다른 탭으로 갈 때
// =============================================================

import { t } from './i18n.js';
import { $ } from './util.js';

let stream = null;          // 지금 켜져 있는 카메라
let facing = 'user';        // 'user' = 앞(셀카) 카메라, 'environment' = 뒤 카메라
let mode = 'idle';          // 'live'(미리보기) | 'counting'(카운트다운) | 'review'(확인) | 'error'
let shotBlob = null;        // 찍은 사진
let shotUrl = null;
let token = 0;              // 창을 닫거나 다시 시작하면 바뀌어서, 진행 중이던 작업을 멈추게 해요
let callbacks = {};

const dialog = () => $('cameraDialog');
const video = () => $('camVideo');

export function initCamera(cb) {
  callbacks = cb;
  $('camCloseBtn').addEventListener('click', () => dialog().close());
  $('camShootBtn').addEventListener('click', shoot);
  $('camSwitchBtn').addEventListener('click', switchCamera);
  $('camRetakeBtn').addEventListener('click', startCamera);
  $('camRetryBtn').addEventListener('click', startCamera);
  $('camUseBtn').addEventListener('click', usePhoto);
  $('camPickBtn').addEventListener('click', () => {
    dialog().close();
    callbacks.onPickFile();
  });

  // 창이 어떤 방법으로든 닫히면(✕, Esc 키 포함) 카메라 끄기
  dialog().addEventListener('close', () => {
    token++;
    stopCamera();
    clearShot();
    mode = 'idle';
  });

  // 다른 탭/앱으로 가면 카메라를 끄고, 돌아오면 다시 켜기
  document.addEventListener('visibilitychange', () => {
    if (!dialog().open) return;
    if (document.hidden) {
      if (mode === 'live' || mode === 'counting') {
        token++;
        stopCamera();
        mode = 'paused';
      }
    } else if (mode === 'paused') {
      startCamera();
    }
  });
}

export function openCamera() {
  dialog().showModal();
  startCamera();
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop()); // 이 줄이 실제로 카메라(표시등)를 꺼요
    stream = null;
  }
  video().srcObject = null;
}

function clearShot() {
  if (shotUrl) URL.revokeObjectURL(shotUrl);
  shotUrl = null;
  shotBlob = null;
}

// 화면 상태 바꾸기: 어떤 버튼 묶음을 보여줄지 정해요
function setMode(m) {
  mode = m;
  $('camLiveActions').hidden = !(m === 'live' || m === 'counting' || m === 'starting');
  $('camReviewActions').hidden = m !== 'review';
  $('camErrorActions').hidden = m !== 'error';
  $('camShootBtn').disabled = m !== 'live';
  $('camSwitchBtn').disabled = m !== 'live';
  video().hidden = m === 'review' || m === 'error';
  $('camShot').hidden = m !== 'review';
  if (m !== 'error') $('camMessage').hidden = true;
}

async function startCamera() {
  const my = ++token;
  stopCamera();
  clearShot();
  setMode('starting');
  showMessage(t('cam.starting', '카메라를 켜는 중이에요… 📷'), '', false);

  if (!window.isSecureContext) return showError('insecure');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return showError('unsupported');

  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
    // 기다리는 동안 창이 닫혔으면 바로 끄기
    if (my !== token || !dialog().open) { s.getTracks().forEach((t) => t.stop()); return; }
    stream = s;
    const v = video();
    v.srcObject = s;
    v.classList.toggle('mirror', isMirrored());
    await v.play().catch(() => {});
    if (my !== token) return;
    setMode('live');
    updateSwitchButton();
  } catch (err) {
    if (my !== token) return;
    console.warn('camera error', err);
    showError(err.name);
  }
}

// 앞 카메라(셀카)일 때만 거울처럼 뒤집어요
function isMirrored() {
  const settings = stream?.getVideoTracks()[0]?.getSettings?.() || {};
  const actual = settings.facingMode || facing; // 컴퓨터 웹캠은 facingMode를 안 알려줘서 → 'user'로 봐요
  return actual !== 'environment';
}

// 카메라가 2개 이상일 때만 "카메라 바꾸기" 버튼 보이기
async function updateSwitchButton() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter((d) => d.kind === 'videoinput');
    $('camSwitchBtn').hidden = cams.length < 2;
  } catch {
    $('camSwitchBtn').hidden = true;
  }
}

function switchCamera() {
  facing = facing === 'user' ? 'environment' : 'user';
  startCamera();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shoot() {
  if (mode !== 'live') return;
  const my = token;
  setMode('counting');

  const cd = $('camCountdown');
  for (const n of [3, 2, 1]) {
    cd.textContent = n;
    cd.animate(
      [
        { transform: 'scale(.3)', opacity: 0 },
        { transform: 'scale(1.2)', opacity: 1, offset: 0.3 },
        { transform: 'scale(1)', opacity: 1, offset: 0.75 },
        { transform: 'scale(1)', opacity: 0 },
      ],
      { duration: 1000, easing: 'ease-out' },
    );
    await sleep(1000);
    if (my !== token) { cd.textContent = ''; return; } // 중간에 창을 닫았거나 탭을 바꿨으면 멈추기
  }
  cd.textContent = '';

  // 찰칵! 지금 화면을 그림으로 옮기기
  const v = video();
  const w = v.videoWidth;
  const h = v.videoHeight;
  if (!w || !h) { showError('NotReadableError'); return; }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (v.classList.contains('mirror')) {
    // 셀카는 화면에서 본 그대로(좌우 뒤집힌 채) 저장
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, 0, 0, w, h);

  $('camFlash').animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });

  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
  if (my !== token) return;
  if (!blob) { showError('NotReadableError'); return; }

  // 확인 화면에서는 카메라 끄기
  stopCamera();
  shotBlob = blob;
  shotUrl = URL.createObjectURL(blob);
  $('camShot').src = shotUrl;
  setMode('review');
}

function usePhoto() {
  if (!shotBlob) return;
  const blob = shotBlob;
  shotBlob = null;    // close 이벤트에서 지워지지 않게 먼저 빼 두기
  dialog().close();   // 창 닫기 = 카메라 끄기
  callbacks.onPhoto(blob);
}

// ----- 문제가 생겼을 때 쉬운 말 안내 -----
const ERRORS = {
  NotAllowedError: {
    title: t('cam.err.denied', '🙈 카메라 사용을 허락하지 않았어요'),
    fix: [
      t('cam.err.denied.0', '주소창 왼쪽의 🔒(또는 카메라 모양) 아이콘을 눌러요.'),
      t('cam.err.denied.1', '"카메라"를 <b>허용</b>으로 바꾼 뒤 [다시 시도]를 눌러요.'),
      t('cam.err.denied.2', 'Mac이라면: 시스템 설정 → 개인정보 보호 및 보안 → 카메라에서 사용하는 브라우저를 켜 주세요.'),
    ],
  },
  NotFoundError: {
    title: t('cam.err.none', '🔍 카메라를 찾지 못했어요'),
    fix: [
      t('cam.err.none.0', '카메라가 달린 기기인지, 외장 웹캠이면 잘 꽂혀 있는지 확인해요.'),
      t('cam.err.none.1', '카메라가 없다면 [대신 사진 고르기]로 사진 파일을 올려 주세요.'),
    ],
  },
  NotReadableError: {
    title: t('cam.err.busy', '😵 카메라를 켤 수 없어요'),
    fix: [
      t('cam.err.busy.0', '다른 앱(Zoom, FaceTime, 다른 브라우저 탭 등)이 카메라를 쓰고 있을 수 있어요. 그 앱을 끄고 [다시 시도]를 눌러요.'),
      t('cam.err.busy.1', '그래도 안 되면 브라우저를 껐다 켜 보세요.'),
    ],
  },
  insecure: {
    title: t('cam.err.insecure', '🔐 안전한 주소에서만 카메라를 쓸 수 있어요'),
    fix: [
      t('cam.err.insecure.0', 'index.html을 더블클릭해서 열면 카메라가 막혀요.'),
      t('cam.err.insecure.1', 'VS Code의 Live Server(http://127.0.0.1…)나 GitHub Pages(https://…) 주소로 열어 주세요.'),
    ],
  },
  unsupported: {
    title: t('cam.err.unsupported', '🧩 이 브라우저는 카메라 기능을 지원하지 않아요'),
    fix: [t('cam.err.unsupported.0', '크롬, 사파리, 엣지, 파이어폭스 최신 버전으로 열어 주세요.')],
  },
};
ERRORS.SecurityError = ERRORS.NotAllowedError;
ERRORS.PermissionDeniedError = ERRORS.NotAllowedError;
ERRORS.OverconstrainedError = ERRORS.NotFoundError;
ERRORS.DevicesNotFoundError = ERRORS.NotFoundError;
ERRORS.AbortError = ERRORS.NotReadableError;
ERRORS.TrackStartError = ERRORS.NotReadableError;

function showError(name) {
  stopCamera();
  const e = ERRORS[name] || {
    title: t('cam.err.other', '😢 카메라에 문제가 생겼어요'),
    fix: [t('cam.err.other.0', '[다시 시도]를 눌러 보거나, 페이지를 새로고침해 주세요.')],
  };
  setMode('error');
  showMessage(e.title, '<ol>' + e.fix.map((f) => `<li>${f}</li>`).join('') + '</ol>', true);
}

function showMessage(title, html, isError) {
  const m = $('camMessage');
  m.innerHTML = `<strong>${title}</strong>${html}`;
  m.classList.toggle('error', isError);
  m.hidden = false;
}
