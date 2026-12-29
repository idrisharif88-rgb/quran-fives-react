import { SYNC_URL } from './syncConfig';
import { readAccount, authHeaders } from './syncAccount';
import { loadStoredState, saveStoredState } from './persistence';
import { canStreamSound, openSound } from './soundStream';

// «استمع» في المكتبة (server/libraryVoiceRoutes.js): القطع، ثم صوت كل قطعة بصوت Gemini.
// الخطأ يحمل kind: offline | locked | busy | unavailable | error
const KIND_BY_STATUS = { 401: 'signin', 403: 'locked', 429: 'busy', 503: 'unavailable' };
const VOICE_KEY = 'quran-fives-library-voice-v1';   // تفضيل مزامَن: الصوت المختار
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

// الجهاز يحفظ صوت القطعة سنة بعنوانها، فالعنوان يحمل بصمة نصّها: تغيّر التقسيم أو أرقام المقاطع
// لا يُسمع معه صوت نصّ آخر (كانت القراءة تقفز أسطراً، 2026-12-29)
export function textMark(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}-${h.toString(36)}`;
}
const planPath = (id) => `${id}?split=2`;
export const chunkPath = (id, n, voice, text) => `${id}/${n}?split=2&voice=${encodeURIComponent(voice)}&t=${textMark(text)}`;

export const createVoiceApi = (base) => ({
  /** يجهّز أوّل صوت المقطع التالي على السيرفر وفي ذاكرة الطلبات، فلا سكوت بين صفحتين. الخطأ يُتجاهل */
  prepareVoice: (id, voice, signal) => request(base, planPath(id), signal).then((r) => r.json())
    .then((plan) => (plan.chunks.length ? request(base, chunkPath(id, 0, voice, plan.chunks[0]), signal).then((r) => r.blob()) : null))
    .catch(() => null),
  /** { chunks: [نصّ متّصل], voices: [..] } — القطع مجتمعةً هي نصّ المقطع كما هو */
  fetchVoicePlan: (id, signal) => request(base, planPath(id), signal).then((r) => r.json()),
  /** صوت قطعة واحدة (text: نصّها) → soundStream: يُسمع وهو يصل */
  fetchVoiceChunk: (id, n, voice, text, signal) => request(base, chunkPath(id, n, voice, text) + (canStreamSound() ? '&live=1' : ''), signal)
    .then((r) => openSound(r, canStreamSound())),
});

export function readVoice() {
  const saved = loadStoredState(VOICE_KEY);
  if (saved in VOICE_NAMES) return saved;
  try {   // كان يُحفظ نصّاً مجرّداً لا JSON، فلا تراه المزامنة
    const old = localStorage.getItem(VOICE_KEY);
    if (old in VOICE_NAMES) { saveVoice(old); return old; }
  } catch { /* التخزين غير متاح */ }
  return 'Charon';
}
export const saveVoice = (v) => saveStoredState(VOICE_KEY, v);

export const VOICE_ERRORS = {
  offline: 'لا اتصال بالإنترنت',
  locked: 'الاستماع غير مفعّل لهذا الحساب',
  busy: 'استمعت كثيراً في وقت قصير — انتظر دقيقة',
  unavailable: 'الصوت غير متاح على الخادم الآن',
  signin: 'ادخل من جديد',
  error: 'تعذّر تجهيز الصوت',
};
