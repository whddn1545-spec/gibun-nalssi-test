// 옛 시험 주소의 이사 안내 (2026-12-02). 기분날씨는 https://moodweather.pages.dev/ 로 옮겼다.
// - 이 브라우저에 기록이 없으면: 새 주소로 바로 넘긴다.
// - 기록이 있으면: '기록 가지고 이사하기' → 기록을 옮기기 코드(move.js, 앱과 같은 형식)로 만들어
//   새 주소 '#move=<코드>'로 연다. '#' 뒤는 서버로 가지 않고, 새 주소는 읽자마자 주소창에서 지운 뒤
//   기록이 없으면 바로 들이고 있으면 합칠지 묻는다.
// - 코드가 너무 길거나 링크로 안 넘어갈 때를 위해 '코드 복사로 옮기기'도 둔다.
// - 여기 기록은 지우지 않는다(다시 열면 언제든 다시 옮길 수 있게). 바깥으로 아무것도 보내지 않는다.
import { makeCode } from './move.js';

const NEW = 'https://moodweather.pages.dev/';
const KEY = 'kibun-weather:v1';
const MAX_LINK = 60000; // 주소에 담을 코드 길이 한도(이보다 길면 코드 복사로)
const $ = (s) => document.querySelector(s);

// 옛 앱의 서비스 워커·오프라인 사본 정리(새 sw.js도 같은 일을 하지만, 여기서 한 번 더)
try {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => {
      if (new URL(r.scope).pathname.startsWith(new URL('./', location.href).pathname)) r.unregister();
    })).catch(() => {});
  }
  if (self.caches) caches.keys().then((ks) => ks.filter((k) => k.startsWith('kibun-weather-')).forEach((k) => caches.delete(k))).catch(() => {});
} catch { /* 없어도 그만 */ }

function readOld() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    const es = d && d.entries && typeof d.entries === 'object' && !Array.isArray(d.entries) ? d.entries : null;
    if (!es) return null;
    const n = Object.keys(es).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && es[k] && typeof es[k] === 'object' && es[k].w).length;
    return n ? { d, n } : null;
  } catch { return null; }
}

const old = readOld();
if (!old) {
  location.replace(NEW);
} else {
  $('#wait').hidden = true;
  $('#moved').hidden = false;
  $('#n').textContent = `기록 ${old.n}일`;
  // 앱의 백업 파일(store.exportJSON)과 같은 모양
  const json = () => JSON.stringify({ app: '기분날씨', exportedAt: new Date().toISOString(), ...old.d });
  let codeP = null;
  const code = () => (codeP ||= makeCode(json()));

  $('#go').addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    try {
      const c = await code();
      if (c.length > MAX_LINK) {
        $('#msg').textContent = '기록이 많아 링크에 다 담기지 않아요. 아래 코드 복사로 옮겨 주세요';
        openManual();
        return;
      }
      location.href = `${NEW}#move=${c}`;
    } catch {
      $('#msg').textContent = '이 브라우저에서는 링크로 옮기지 못했어요. 아래 코드 복사로 옮겨 주세요';
      openManual();
    } finally {
      setTimeout(() => { btn.disabled = false; }, 1500);
    }
  });

  function openManual() {
    $('#manual').hidden = false;
    $('#more').setAttribute('aria-expanded', 'true');
  }
  $('#more').addEventListener('click', () => {
    const open = $('#manual').hidden;
    $('#manual').hidden = !open;
    $('#more').setAttribute('aria-expanded', String(open));
  });
  $('#copy').addEventListener('click', async () => {
    const c = await code();
    try {
      await navigator.clipboard.writeText(c);
      $('#copy').textContent = '복사했어요! 이제 새 주소를 열어 주세요';
      return;
    } catch { /* 복사를 막는 브라우저: 직접 고르게 */ }
    const box = $('#code');
    box.value = c;
    box.hidden = false;
    box.focus();
    box.select();
    $('#copy').textContent = '아래 코드를 길게 눌러 모두 선택 → 복사해 주세요';
  });
}
