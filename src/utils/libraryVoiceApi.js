import { SYNC_URL } from './syncConfig';
import { readAccount, authHeaders } from './syncAccount';

// «استمع» في المكتبة (server/libraryVoiceRoutes.js): القطع، ثم صوت كل قطعة بصوت Gemini.
// الخطأ يحمل kind: offline | locked | busy | unavailable | error
const KIND_BY_STATUS = { 401: 'signin', 403: 'locked', 429: 'busy', 503: 'unavailable' };
const VOICE_KEY = 'quran-fives-library-voice-v1';   // إعداد جهاز: الصوت المختار
export const VOICE_NAMES = { Charon: 'صوت رجل', Kore: 'صوت امرأة' };

async function request(base, path, signal) {
  let res;
  try {
    res = await fetch(`${SYNC_URL}/api/${base}/voice/${path}`, { headers: authHeaders(readAccount()), signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw Object.assign(new Error('voice offline'), { kind: navigator.onLine === false ? 'offline' : 'error' });
  }
  if (!res.ok) throw Object.assign(new Error('voice http ' + res.status), { kind: KIND_BY_STATUS[res.status] || 'error' });
  return res;
}

export const createVoiceApi = (base) => ({
  /** يجهّز أوّل صوت المقطع التالي على السيرفر وفي ذاكرة الطلبات، فلا سكوت بين صفحتين. الخطأ يُتجاهل */
  prepareVoice: (id, voice, signal) => request(base, String(id), signal).then((r) => r.json())
    .then((plan) => (plan.chunks.length ? request(base, `${id}/0?voice=${encodeURIComponent(voice)}`, signal).then((r) => r.blob()) : null))
    .catch(() => null),
  /** { chunks: [نصّ متّصل], voices: [..] } — القطع مجتمعةً هي نصّ المقطع كما هو */
  fetchVoicePlan: (id, signal) => request(base, String(id), signal).then((r) => r.json()),
  /** صوت قطعة واحدة → رابط blob (يُحرَّر بـ URL.revokeObjectURL) */
  fetchVoiceChunk: (id, n, voice, signal) => request(base, `${id}/${n}?voice=${encodeURIComponent(voice)}`, signal)
    .then((r) => r.blob()).then((b) => URL.createObjectURL(b)),
});

export function readVoice() {
  try { return localStorage.getItem(VOICE_KEY) || 'Charon'; } catch { return 'Charon'; }
}
export function saveVoice(v) {
  try { localStorage.setItem(VOICE_KEY, v); } catch { /* تجاهل */ }
}

export const VOICE_ERRORS = {
  offline: 'لا اتصال بالإنترنت',
  locked: 'الاستماع غير مفعّل لهذا الحساب',
  busy: 'استمعت كثيراً في وقت قصير — انتظر دقيقة',
  unavailable: 'الصوت غير متاح على الخادم الآن',
  signin: 'ادخل من جديد',
  error: 'تعذّر تجهيز الصوت',
};
