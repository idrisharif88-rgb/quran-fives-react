import { SYNC_URL, SYNC_ENABLED } from './syncConfig';
import { readAccount, authHeaders } from './syncAccount';

// «المساعد» على الخادم (server/agentRoutes.js). الخطأ يحمل kind للرسالة المناسبة:
// offline | signin | pending | locked | limit | busy | off | error
export const AGENT_ENABLED = SYNC_ENABLED;

const CODE_KIND = { 'agent-locked': 'locked', 'daily-limit': 'limit', 'rate-limited': 'busy', 'agent-busy': 'busy', 'agent-off': 'off' };
const STATUS_KIND = { 401: 'signin', 403: 'pending', 429: 'busy', 503: 'busy' };

async function request(method, path, body, signal) {
  let res;
  try {
    res = await fetch(`${SYNC_URL}/api/agent/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeaders(readAccount()) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw Object.assign(new Error('agent offline'), { kind: 'offline' });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error('agent http ' + res.status), { kind: CODE_KIND[json.code] || STATUS_KIND[res.status] || 'error', limit: json.limit });
  }
  return json;
}

// { answer, verses: [{ s, a, surah, text }], passages: [{ id, book, chapter, snippet }], model, left }
export const askAgent = (question, history, signal) => request('POST', 'ask', { question, history }, signal);

// للمالك: { settings: { model, dailyLimit }, models: [{ id, name }], usage, keySet }
export const fetchAgentSettings = (signal) => request('GET', 'settings', undefined, signal);
export const saveAgentSettings = (patch) => request('PUT', 'settings', patch);

export const AGENT_ERROR_TEXT = {
  offline: 'لا اتصال بالإنترنت',
  signin: 'سجّل الدخول من جديد',
  pending: 'الحساب بانتظار موافقة المشرف',
  locked: 'المساعد غير مفعّل لحسابك',
  limit: 'انتهت أسئلة اليوم، عُد غداً',
  busy: 'الخدمة مشغولة، حاول بعد قليل',
  off: 'المساعد متوقّف على الخادم',
  error: 'تعذّر الجواب، حاول مرة أخرى',
};
