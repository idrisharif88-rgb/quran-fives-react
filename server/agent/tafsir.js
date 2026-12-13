import { loadQummi, qummiFor } from '../tafsirRoutes.js';

// التفسير للمساعد: الطبري والقرطبي والبغوي من api.quran.com (كصفحة التفسير في التطبيق)، والقمي من خادمنا.
export const TAFSIR_BOOKS = { tabari: { id: 15, name: 'الطبري' }, qurtubi: { id: 90, name: 'القرطبي' }, baghawi: { id: 94, name: 'البغوي' }, qummi: { name: 'القمي' } };
const MAX = 4000;
let qummi = null;

const plain = (html) => String(html ?? '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/\n{3,}/g, '\n\n').trim();

/** canQummi: إذن الحساب (أو المالك). يعيد { book, from, text } أو { error } */
export async function getTafsir({ book, surah, ayah, canQummi, fetchImpl = fetch }) {
  const b = TAFSIR_BOOKS[book];
  if (!b) return { error: 'كتاب غير معروف' };
  if (book === 'qummi') {
    if (!canQummi) return { error: 'تفسير القمي غير مفتوح لهذا الحساب' };
    qummi ??= loadQummi();
    const hit = qummiFor(qummi, surah, ayah);
    return hit ? { book: b.name, from: hit.from, text: hit.text.slice(0, MAX) } : { error: 'لا تفسير لهذه الآية' };
  }
  try {
    const res = await fetchImpl(`https://api.quran.com/api/v4/tafsirs/${b.id}/by_ayah/${surah}:${ayah}`, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return { error: 'تعذّر جلب التفسير' };
    const text = plain((await res.json())?.tafsir?.text);
    return text ? { book: b.name, from: `${surah}:${ayah}`, text: text.slice(0, MAX) } : { error: 'لا تفسير لهذه الآية' };
  } catch {
    return { error: 'تعذّر جلب التفسير' };
  }
}
