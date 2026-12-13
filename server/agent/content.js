import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeArabic } from '../library/normalize.js';

// محتوى التطبيق للمساعد، قسماً قسماً بمفتاح لكلٍّ في ⚙ «ما يراه المساعد» (المالك، 2026-12-13).
// القسم المطفأ لا تُعطى أداته لـ Gemini أصلاً. والمفتاح لا يتخطّى إذن الحساب (خواص السور لمن له virtues…).
export const CONTENT_SECTIONS = [
  { id: 'quran', label: 'القرآن الكريم', on: true },
  { id: 'library', label: 'المكتبة', on: true },
  { id: 'tafsir', label: 'التفسير (الطبري، القرطبي، البغوي، القمي)', on: true },
  { id: 'virtues', label: 'خواص السور', on: false },
  { id: 'amulets', label: 'الأحراز والتعاويذ', on: false },
  { id: 'fiqh', label: 'فقهيات', on: false },
  { id: 'docs', label: 'وثائقي', on: false },
];
export const contentWith = (saved = {}) => CONTENT_SECTIONS.map((s) => ({ id: s.id, label: s.label, on: typeof saved[s.id] === 'boolean' ? saved[s.id] : s.on }));

const here = path.dirname(fileURLToPath(import.meta.url));
const cache = {};
const load = (name) => (cache[name] ??= JSON.parse(fs.readFileSync(path.join(here, 'content', `${name}.json`), 'utf8')));
const words = (q) => normalizeArabic(String(q || '')).split(/\s+/).filter(Boolean);
const matches = (text, ws) => { const t = normalizeArabic(text); return ws.every((w) => t.includes(w)); };

/** خواص سورة بعينها أو بحث بالكلمات */
export function findVirtues({ surah, query }, limit = 12) {
  const ws = words(query);
  const list = load('virtues').filter((v) => (!surah || v.s === surah) && (!ws.length || matches(v.t, ws)));
  return { total: list.length, items: list.slice(0, limit) };
}

export function findAmulets({ query }, limit = 8) {
  const ws = words(query);
  const list = load('amulets').filter((x) => !ws.length || matches(`${x.title} ${x.use} ${x.how}`, ws));
  return { total: list.length, items: list.slice(0, limit) };
}

export const allFiqh = () => ({ items: load('fiqh') });
