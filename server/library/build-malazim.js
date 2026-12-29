#!/usr/bin/env node
// «ملازم السيد حسين»: قاعدة وحدها بمخطّط المكتبة نفسه، فتقرؤها مسارات المكتبة نفسها (libraryRoutes.js).
// node library/build-malazim.js <malazim.db> <malazim.json>
// النصوص خاصّة بالمالك: لا يدخل ملفّها ولا القاعدة git — مكانهما data/library/malazim على الخادم.
// { author, source, books: [{ uri, title, lessons: [{ n, title, pages: [{ page, text }] }] }] }
import fs from 'node:fs';
import { addParsed, openLibrary } from './build.js';

export const MALAZIM_SECTIONS = [{ id: 'malazim', name: 'السلاسل' }];

/** سلسلة ← كتاب: الدرس باب ومجلد، وكل صفحة من الملزمة مقطع */
export function toParsed(book, author) {
  const chapters = [];
  const pages = [];
  const passages = [];
  for (const lesson of book.lessons) {
    const chapter = chapters.length + 1;
    chapters.push({ id: chapter, parent: null, level: 1, title: lesson.title });
    for (const [i, { page, text }] of lesson.pages.entries()) {
      pages.push({ id: pages.length + 1, vol: lesson.n, page });
      passages.push({ chapter, page: pages.length, text, also: i ? '' : `${book.title} ${lesson.title}` });   // اسم الدرس يجده البحث في أوّل صفحاته
    }
  }
  return { meta: { '020.BookTITLE': book.title, '010.AuthorNAME': author, '901.Section': 'malazim' }, chapters, pages, passages };
}

export function buildMalazim(file, { author, source, books }) {
  const db = openLibrary(file);
  const added = books.map((b, i) => addParsed(db, toParsed(b, author), { uri: b.uri, source, fts: i === books.length - 1 ? 'rebuild' : 'incremental' }));
  db.exec('VACUUM');
  db.close();
  return added;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [file, json] = process.argv.slice(2);
  if (!file || !json) { console.error('node build-malazim.js <malazim.db> <malazim.json>'); process.exit(1); }
  fs.rmSync(file, { force: true });
  console.table(buildMalazim(file, JSON.parse(fs.readFileSync(json, 'utf8'))));
}
