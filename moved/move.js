// 기록 옮기기 코드: 웹 → 앱, 옛 휴대폰 → 새 휴대폰, 옛 주소 → 새 주소.
// 백업 파일(store.exportJSON)과 같은 내용을 글자 한 줄로 바꿔, 복사 → 받는 쪽에 붙여 넣기로 옮긴다.
// 파일을 찾고 고르는 단계가 없고, 파일 저장이 안 되는 카톡 안 브라우저에서도 된다.
//   'KW1z.' + base64url(gzip(JSON))   (압축을 못 하는 브라우저는 'KW1.' + base64url(JSON))
// 코드는 이 기기 안에서만 만들고 읽는다(어디로도 보내지 않음).

const PRE_Z = 'KW1z.';
const PRE = 'KW1.';

function b64u(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64u(str) {
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function through(bytes, Stream) {
  const s = new Blob([bytes]).stream().pipeThrough(new Stream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** 백업 JSON 글 → 옮기기 코드 */
export async function makeCode(json) {
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'function') {
    try { return PRE_Z + b64u(await through(raw, CompressionStream)); } catch { /* 압축 없이 */ }
  }
  return PRE + b64u(raw);
}

/**
 * 붙여 넣은 글에서 옮기기 코드를 찾아 백업 JSON 글로 되돌린다.
 * 앞뒤 설명 글·줄바꿈이 섞여 있어도 되고, 백업 파일 내용({ … })을 그대로 붙여 넣어도 된다.
 * 반환 { ok: true, json } | { ok: false, reason: 'none' | 'broken' | 'unsupported' }
 */
export async function readCode(text) {
  const raw = String(text || '').trim();
  if (raw.startsWith('{')) return { ok: true, json: raw };
  const m = raw.replace(/\s+/g, '').match(/KW1(z?)\.([A-Za-z0-9_-]{8,})/);
  if (!m) return { ok: false, reason: 'none' };
  try {
    let bytes = unb64u(m[2]);
    if (m[1]) {
      if (typeof DecompressionStream !== 'function') return { ok: false, reason: 'unsupported' };
      bytes = await through(bytes, DecompressionStream);
    }
    return { ok: true, json: new TextDecoder().decode(bytes) };
  } catch {
    return { ok: false, reason: 'broken' };
  }
}
