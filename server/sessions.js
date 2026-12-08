import { createHash, randomBytes } from 'node:crypto';

const SESSIONS_FILE = 'sessions.json';
const MAX_SESSIONS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const LIFETIME_MS = 90 * DAY_MS;   // أقصى عمر للجلسة مهما استُعملت
const IDLE_MS = 30 * DAY_MS;       // جلسة لم تُستعمل 30 يوماً تنتهي
const TOUCH_MS = DAY_MS;           // يُكتب آخر استعمال مرّة في اليوم على الأكثر

// بادئة تميّز مفتاح الجلسة عن كلمة السر في ترويسة الدخول
export const SESSION_PREFIX = 'ses.';

const digest = (token) => createHash('sha256').update(String(token)).digest('hex');
const alive = (session, now = Date.now()) => now - session.createdAt < LIFETIME_MS
  && now - (session.usedAt ?? session.createdAt) < IDLE_MS;

// جلسات الموقع: المتصفح يحفظ هذا المفتاح بدل كلمة السر. يُحفظ من المفتاح بصمته فقط.
// لا يصلح لما يتطلّب كلمة السر نفسها (الدخول، إنشاء جلسة، حذف الحساب).
export function createSessions(store, { now = Date.now } = {}) {
  const list = async (key) => {
    const t = now();
    return (await store.read(key, SESSIONS_FILE, { list: [] })).list.filter(s => alive(s, t));
  };

  async function issue(key) {
    const token = SESSION_PREFIX + randomBytes(32).toString('base64url');
    const kept = (await list(key)).slice(-(MAX_SESSIONS - 1));
    await store.write(key, SESSIONS_FILE, { list: [...kept, { hash: digest(token), createdAt: now() }] });
    return token;
  }

  async function has(key, token) {
    if (!String(token).startsWith(SESSION_PREFIX)) return false;
    const hash = digest(token);
    const sessions = await list(key);
    const found = sessions.find(s => s.hash === hash);
    if (!found) return false;
    const t = now();
    if (t - (found.usedAt ?? found.createdAt) >= TOUCH_MS) {
      found.usedAt = t;
      await store.write(key, SESSIONS_FILE, { list: sessions });
    }
    return true;
  }

  async function revoke(key, token) {
    const hash = digest(token);
    await store.write(key, SESSIONS_FILE, { list: (await list(key)).filter(s => s.hash !== hash) });
  }

  // يُخرج كل المتصفّحات (بعد تغيير كلمة السر)
  async function clear(key) {
    await store.write(key, SESSIONS_FILE, { list: [] });
  }

  return { issue, has, revoke, clear };
}
