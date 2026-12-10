// «سجلّاتي» للمساعد: ختمات الحساب، والآيات المقروءة، وتقدّم الختمة الحالية — من نسخته على الخادم.
// للمالك وحده الآن (تجربة)؛ فتحه لغيره يحتاج سطراً في سياسة الخصوصية: البيانات تُرسل إلى Gemini.
const day = (ms) => new Date(ms).toISOString().slice(0, 10);

export function summarizeRecords({ khitma, state }, now = Date.now()) {
  const list = (Array.isArray(khitma?.list) ? khitma.list : [])
    .filter((k) => Number.isFinite(k?.timestamp)).sort((a, b) => a.timestamp - b.timestamp);
  const stores = state?.state?.localStores || {};
  const read = stores['quran-fives-verses-read-v1'] || {};
  const days = Object.entries(read).filter(([, n]) => Number.isFinite(n) && n > 0).sort(([a], [b]) => a.localeCompare(b));
  const last = list.at(-1)?.timestamp || 0;
  const pages = Object.values(stores['quran-fives-khatma-pages-v1'] || {}).filter((at) => Number.isFinite(at) && at > last);
  const since = day(now - 13 * 86400000);
  return {
    today: day(now),
    khitmas: {
      total: list.length,
      first: list[0] ? day(list[0].timestamp) : null,
      last: last ? day(last) : null,
      recent: list.slice(-30).map((k) => ({ date: day(k.timestamp), intention: String(k.intention || '').slice(0, 80) })),
    },
    versesRead: {
      totalVerses: days.reduce((t, [, n]) => t + n, 0),
      daysWithReading: days.length,
      last14Days: Object.fromEntries(days.filter(([d]) => d >= since)),
    },
    currentKhatma: { pagesReadSinceLastKhitma: pages.length, of: 604 },
  };
}
