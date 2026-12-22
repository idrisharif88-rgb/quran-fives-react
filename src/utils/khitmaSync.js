import { getKhitma, putKhitma } from './cloudSync';
import { deepEqual } from './syncMerge';

// سجلّ الختمات على الجهاز: list ما يراه المستخدم، وbase آخر سجلّ اتّفق عليه الجهاز والخادم.
// اختلافهما يعني تعديلاً لم يصل إلى الخادم بعد، فيبقى محفوظاً ويُدمج عند أوّل اتصال ولو أُغلق
// التطبيق. (كانت الختمة المضافة بلا شبكة تضيع عند الفتح التالي.) نسخة قديمة بلا base: تُعدّ متّفقاً عليها.
const KHITMA_CACHE_KEY = 'quran-fives-khitma-cache-v1';

export function readKhitmaCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(KHITMA_CACHE_KEY));
    if (!Array.isArray(cached?.list)) return null;
    return { list: cached.list, base: Array.isArray(cached.base) ? cached.base : cached.list };
  } catch { return null; }
}

export function writeKhitmaCache(list, base) {
  try { localStorage.setItem(KHITMA_CACHE_KEY, JSON.stringify({ list, base })); } catch { /* تجاهل */ }
}

export function clearKhitmaCache() {
  try { localStorage.removeItem(KHITMA_CACHE_KEY); } catch { /* تجاهل */ }
}

/**
 * دمج ثلاثي بالمعرّف: ما غيّره طرف واحد يُؤخذ منه (إضافة، تعديل، حذف).
 * غيّره الطرفان: تعديل الجهاز يفوز، والتعديل يغلب الحذف فلا تضيع ختمة.
 */
export function mergeKhitma(base, local, server) {
  if (deepEqual(base, local)) return server;
  const byId = (list) => new Map(list.map((k) => [k.id, k]));
  const [b, l, s] = [byId(base), byId(local), byId(server)];
  const merged = [];
  for (const id of new Set([...s.keys(), ...l.keys()])) {
    const pick = deepEqual(b.get(id), l.get(id)) ? s.get(id)
      : deepEqual(b.get(id), s.get(id)) ? l.get(id)
        : l.get(id) ?? s.get(id);
    if (pick) merged.push(pick);
  }
  return merged.sort((x, y) => x.timestamp - y.timestamp);
}

/** يسحب سجلّ الخادم، يدمج فيه ما لم يُرفع من الجهاز، ويرفع الناتج إن اختلف. يعيد { list, updatedAt }. */
export async function syncKhitma(creds, base, local, attempts = 3) {
  for (let i = 1; ; i++) {
    const server = await getKhitma(creds);
    const list = mergeKhitma(base, local, server.list);
    if (deepEqual(list, server.list)) return server;
    try {
      const { updatedAt } = await putKhitma(creds, list, server.updatedAt);
      return { list, updatedAt };
    } catch (e) {
      if (e?.status !== 409 || i >= attempts) throw e;   // كتب جهاز آخر بين القراءة والكتابة: نعيد
    }
  }
}

/** قبل الخروج ومسح الجهاز: يرفع ما لم يصل بعد. يرمي إن تعذّر، فلا يُمسح شيء. */
export async function flushKhitma(creds) {
  const cached = readKhitmaCache();
  if (!creds || !cached || deepEqual(cached.list, cached.base)) return;
  const { list } = await syncKhitma(creds, cached.base, cached.list);
  writeKhitmaCache(list, list);
}
