// ─── الموقع: نسخة جديدة جاهزة ───
// عامل الخدمة (vite-plugin-pwa، registerType: 'prompt') ينزّل النسخة الجديدة وينتظر. كانت لا تعمل إلا بعد
// إغلاق كل نوافذ الموقع، وأندرويد يُبقي بعضها حيّاً، فلا تصل. الآن تُعرض «نسخة جديدة — حدّث الآن» (WebUpdateBar)،
// والضغطة تفعّلها وتعيد التحميل. ويُسأل الخادم عن نسخة جديدة كلما عاد الزائر إلى الموقع.

let state = { ready: false };
let apply = null;
let registration = null;
const listeners = new Set();

const set = (next) => { state = next; listeners.forEach((fn) => fn(state)); };

export const getWebUpdate = () => state;
export function subscribeWebUpdate(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** يربط عامل الخدمة بهذه الحالة. registerSW من virtual:pwa-register يُمرَّر من webShell.js. */
export function startWebUpdates(registerSW) {
  apply = registerSW({
    onNeedRefresh: () => set({ ready: true }),
    onRegisteredSW: (url, registration) => {
      if (!registration) return;
      setRegistration(registration);
      const check = () => { if (document.visibilityState === 'visible') registration.update().catch(() => {}); };
      document.addEventListener('visibilitychange', check);
      setInterval(check, 60 * 60 * 1000);   // ومرّة كل ساعة لمن يبقي الموقع مفتوحاً
    },
  });
}

function setRegistration(reg) { registration = reg; }

// ─── «تحديث الموقع» (WebUpdateSheet): بحث يدويّ، ومسح ملفات الموقع العالقة ───

const WAIT_MS = 15000;

// ينتظر أن تصير النسخة المنزَّلة جاهزة (onNeedRefresh) أو ينقضي الوقت
const waitReady = () => new Promise((resolve) => {
  if (state.ready) return resolve(true);
  const off = subscribeWebUpdate((next) => { if (next.ready) { off(); clearTimeout(timer); resolve(true); } });
  const timer = setTimeout(() => { off(); resolve(false); }, WAIT_MS);
});

/**
 * يسأل الخادم الآن. نسخة جديدة ← تُفعَّل ويُعاد التحميل.
 * @returns 'updating' | 'latest' | 'offline' | 'unavailable'
 */
// يفعّل النسخة؛ إن لم يُعِد عامل الخدمة التحميل خلال 4 ثوانٍ (صفحة لا يتحكّم بها بعد) نعيده نحن
function applyAndReload() {
  applyWebUpdate();
  setTimeout(() => window.location.reload(), 4000);
}

export async function checkWebUpdate() {
  if (state.ready) { applyAndReload(); return 'updating'; }
  if (!registration) return 'unavailable';
  try {
    await registration.update();
  } catch {
    return 'offline';
  }
  if ((registration.installing || registration.waiting) && await waitReady()) {
    applyAndReload();
    return 'updating';
  }
  return 'latest';
}

// تبقى: التلاوات المنزّلة وصفحات المصحف — محتوى لا نسخة من الموقع
const KEEP_CACHES = new Set(['quran-audio-cache', 'mushaf-pages', 'skins']);

/**
 * يمسح ملفات الموقع المخزّنة وعامل الخدمة ثم يعيد التحميل من الخادم.
 * لا يمسّ localStorage ولا IndexedDB: الحساب والبيانات والإعدادات تبقى.
 */
export async function clearWebCache() {
  try {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => !KEEP_CACHES.has(n)).map((n) => caches.delete(n)));
    const regs = await navigator.serviceWorker?.getRegistrations?.() ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
  } finally {
    window.location.reload();
  }
}

// نافذة «تحديث الموقع» مفتوحة؟ تُفتح من «المزيد» ومن رئيسية الحفظ
let sheetOpen = false;
const sheetListeners = new Set();
const setSheet = (open) => { sheetOpen = open; sheetListeners.forEach((fn) => fn()); };
export const getWebUpdateSheet = () => sheetOpen;
export function subscribeWebUpdateSheet(fn) {
  sheetListeners.add(fn);
  return () => sheetListeners.delete(fn);
}
export const openWebUpdateSheet = () => setSheet(true);
export const closeWebUpdateSheet = () => setSheet(false);

/** يفعّل النسخة الجديدة ويعيد التحميل */
export const applyWebUpdate = () => apply?.(true);
export const dismissWebUpdate = () => set({ ready: false });
