import { createHash, randomBytes } from 'node:crypto';

const DEVICES_FILE = 'devices.json';
const MAX_DEVICES = 10;
const TOUCH_MS = 24 * 60 * 60 * 1000;   // يُكتب آخر استعمال مرّة في اليوم على الأكثر
const MAX_UA = 200;

const digest = (token) => createHash('sha256').update(String(token)).digest('hex');
// ما يُعرض من البصمة ليُختار الجهاز؛ لا يصلح للدخول
const idOf = (device) => device.hash.slice(0, 16);

// الأجهزة الموثوقة لكل حساب (التحقّق بخطوتين): الجهاز الذي أكّد رمز البريد يأخذ
// مفتاحاً عشوائياً يرسله مع كل طلب. يُحفظ من المفتاح بصمته فقط، ومعها نوع الجهاز
// (User-Agent) وآخر استعمال، ليعرف صاحب الحساب أجهزته ويزيل ما ضاع منها.
export function createDevices(store, { now = Date.now } = {}) {
  const list = async (key) => (await store.read(key, DEVICES_FILE, { list: [] })).list;

  // تعديلات الحساب الواحد واحداً بعد واحد: بلا هذا قد يعيد تحديث «آخر استعمال»
  // جهازاً أُزيل بين قراءته وكتابته.
  const queues = new Map();
  function change(key, edit) {
    const next = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(async () => {
      const edited = edit(await list(key));
      if (edited) await store.write(key, DEVICES_FILE, { list: edited });
      return Boolean(edited);
    });
    queues.set(key, next);
    const done = () => { if (queues.get(key) === next) queues.delete(key); };
    next.then(done, done);
    return next;
  }

  async function issue(key, ua = '') {
    const token = randomBytes(24).toString('base64url');
    // الأقدم يسقط عند تجاوز الحدّ
    await change(key, (devices) => [
      ...devices.slice(-(MAX_DEVICES - 1)),
      { hash: digest(token), createdAt: now(), usedAt: now(), ua: ua.slice(0, MAX_UA) },
    ]);
    return token;
  }

  async function has(key, token, ua = '') {
    if (!token) return false;
    const hash = digest(token);
    const found = (await list(key)).find(d => d.hash === hash);
    if (!found) return false;
    if (now() - (found.usedAt ?? 0) >= TOUCH_MS) {
      await change(key, (devices) => devices.some(d => d.hash === hash)
        && devices.map(d => (d.hash === hash ? { ...d, usedAt: now(), ua: ua.slice(0, MAX_UA) || d.ua } : d)));
    }
    return true;
  }

  /** للعرض: بلا بصمات، والأحدث استعمالاً أوّلاً */
  async function view(key, currentToken) {
    const current = currentToken ? digest(currentToken) : '';
    return (await list(key))
      .map(d => ({ id: idOf(d), ua: d.ua || '', createdAt: d.createdAt, usedAt: d.usedAt ?? null, current: d.hash === current }))
      .sort((a, b) => Number(b.current) - Number(a.current) || (b.usedAt ?? b.createdAt) - (a.usedAt ?? a.createdAt));
  }

  /** يزيل جهازاً واحداً؛ false إن لم يوجد */
  const remove = (key, id) => change(key, (devices) => devices.some(d => idOf(d) === id) && devices.filter(d => idOf(d) !== id));

  // يُخرج كل الأجهزة (بعد تغيير كلمة السر)
  const clear = (key) => change(key, () => []);

  return { issue, has, view, remove, clear };
}
