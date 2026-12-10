import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeArabic } from '../library/normalize.js';

// نصّ المصحف للمساعد (agent/quran.json، يبنيه tools/build-agent-quran.js).
// البحث بالكلمات بعد حذف التشكيل: «الصبر» تجد «بالصبر» و«صبرا»، لكن لا تجد «الصابرين» (كلمة أخرى).
const here = path.dirname(fileURLToPath(import.meta.url));
const bare = (s) => normalizeArabic(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

export function loadQuran(file = path.join(here, 'quran.json')) {
  const { surahs, verses } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = verses.map(([s, a, t]) => ({ s, a, t, n: bare(t) }));
  return { surahs, rows };
}

// كلمة البحث: «ال» في أولها تُحذف (الصبر → صبر) فتطابق «بالصبر» و«صبرا»
const termsOf = (q) => bare(q).split(' ').filter(Boolean)
  .map((w) => (w.startsWith('ال') && w.length > 3 ? w.slice(2) : w)).slice(0, 6);

export function searchQuran(quran, query, { surah = 0, limit = 15 } = {}) {
  const terms = termsOf(query);
  if (!terms.length) return { total: 0, verses: [] };
  const hits = quran.rows.filter((r) => (!surah || r.s === surah) && terms.every((t) => r.n.includes(t)));
  return { total: hits.length, verses: hits.slice(0, limit).map((r) => verseOut(quran, r)) };
}

export function getVerses(quran, surah, from = 1, to = from) {
  const end = Math.min(to, from + 29);
  return quran.rows.filter((r) => r.s === surah && r.a >= from && r.a <= end).map((r) => verseOut(quran, r));
}

export const hasVerse = (quran, s, a) => quran.rows.some((r) => r.s === s && r.a === a);

const verseOut = (quran, r) => ({ s: r.s, a: r.a, surah: quran.surahs[r.s - 1], text: r.t });
