#!/usr/bin/env node
// الاستعمال: node build.js <library.db> <book.mARkdown> [--source "..."] ...
// يعمل على أي كتاب من OpenITI. إعادة التشغيل على الكتاب نفسه تستبدله.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { parseOpenITI } from './parse.js';
import { indexText } from './normalize.js';
import { SCHEMA, ensureColumns } from './schema.js';

export const DEFAULT_SOURCE = 'OpenITI';

export function openLibrary(file) {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  ensureColumns(db);
  return db;
}

// fts: 'rebuild' يعيد فهرس البحث كلّه (البناء الكامل)، و'incremental' يضيف مقاطع هذا الكتاب وحده
// (إضافة كتاب من الهاتف إلى قاعدة حيّة: إعادة الفهرس كلّه بطيئة). 901.Section يضع الكتاب في قسم.
export function addBook(db, raw, options) {
  return addParsed(db, parseOpenITI(raw), options);
}

/** كتاب مقروء: { meta, chapters, pages, passages } كما يعيدها parseOpenITI (build-malazim.js يبنيها من JSON). passage.also: كلمات يُبحث بها ولا تُعرض */
export function addParsed(db, { meta, chapters, pages, passages }, { source = DEFAULT_SOURCE, uri: givenUri, fts = 'rebuild' } = {}) {
  const headerUri = (meta['000.BookURI'] || '').replace(/^#/, '');
  const uri = givenUri || (headerUri && headerUri !== 'NOCODE' ? headerUri : '') || meta['030.LibURI'];
  if (!uri) throw new Error('الكتاب بلا معرّف (BookURI)');
  const old = db.prepare('SELECT id FROM book WHERE uri=?').get(uri);
  db.exec('BEGIN');
  try {
    if (old) deleteBookRows(db, old.id, fts === 'incremental');
    const died = parseInt(meta['011.AuthorDIED'] || meta['006.AuthorDIED'] || meta['019.AuthorDIED'], 10);
    const { lastInsertRowid: bookId } = db.prepare(
      'INSERT INTO book(uri,title,author,death_ah,editor,source,source_url,private,section) VALUES(?,?,?,?,?,?,?,?,?)',
    ).run(uri, meta['020.BookTITLE'] || meta['010.BookTITLE'] || uri, meta['010.AuthorNAME'] || meta['001.AuthorNAME'] || null, Number.isNaN(died) ? null : died,
      meta['040.EdEDITOR'] || meta['013.EdPUBLISHER'] || null, source, meta['031.LibREADONLINE'] || null,
      // كتاب خاصّ بالمالك (library/privacy.js)
      /^(yes|true|1|نعم)$/i.test(String(meta['900.Private'] || '').trim()) ? 1 : 0,
      meta['901.Section'] || null);
    const chIds = new Map();
    const pgIds = new Map();
    const insCh = db.prepare('INSERT INTO chapter(book_id,parent_id,level,title,seq) VALUES(?,?,?,?,?)');
    for (const c of chapters) {
      const r = insCh.run(bookId, c.parent ? chIds.get(c.parent) : null, c.level, c.title, c.id);
      chIds.set(c.id, r.lastInsertRowid);
    }
    const insPg = db.prepare('INSERT INTO page(book_id,vol,page) VALUES(?,?,?)');
    for (const p of pages) pgIds.set(p.id, insPg.run(bookId, p.vol, p.page).lastInsertRowid);
    const insPs = db.prepare('INSERT INTO passage(book_id,chapter_id,page_id,seq,text,text_norm) VALUES(?,?,?,?,?,?)');
    passages.forEach((p, i) => insPs.run(bookId, p.chapter ? chIds.get(p.chapter) : null,
      p.page ? pgIds.get(p.page) : null, i + 1, p.text, indexText(p.also ? `${p.also}\n${p.text}` : p.text)));
    if (fts === 'incremental') {
      db.prepare('INSERT INTO passage_fts(rowid, text_norm) SELECT id, text_norm FROM passage WHERE book_id=?').run(bookId);
    }
    db.exec('COMMIT');
    if (fts !== 'incremental') db.exec("INSERT INTO passage_fts(passage_fts) VALUES('rebuild')");
    return { bookId: Number(bookId), uri, chapters: chapters.length, pages: pages.length, passages: passages.length };
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** يحذف كتاباً وكل ما له. ftsToo: يحذف مقاطعه من فهرس البحث أوّلاً (فهرس خارجي المحتوى لا يتبع الجدول) */
export function deleteBookRows(db, bookId, ftsToo = false) {
  if (ftsToo) {
    db.prepare("INSERT INTO passage_fts(passage_fts, rowid, text_norm) SELECT 'delete', id, text_norm FROM passage WHERE book_id=?").run(bookId);
  }
  for (const t of ['passage', 'page', 'chapter']) db.prepare(`DELETE FROM ${t} WHERE book_id=?`).run(bookId);
  db.prepare('DELETE FROM book WHERE id=?').run(bookId);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dbFile, ...files] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!dbFile || !files.length) {
    console.error('node build.js <library.db> <book.mARkdown> [...]');
    process.exit(1);
  }
  const db = openLibrary(dbFile);
  for (const f of files) {
    // المعرّف الرسمي في ملف .yml المجاور (VERS#URI)؛ وإلا من رأس الملف
    // المعرّف من ملف .yml المجاور (VERS#URI)، وإلا من اسم الملف — بعض الرؤوس تقول NOCODE فتتصادم الكتب
    const base = f.replace(/\.mARkdown$/, '').replace(/\.completed$/, '');
    const yml = base + '.yml';
    const m = fs.existsSync(yml) && fs.readFileSync(yml, 'utf8').match(/VERS#URI#+:\s*(\S+)/);
    const fromName = base.split('/').pop();
    console.log(addBook(db, fs.readFileSync(f, 'utf8'), { uri: m ? m[1] : (/^\d{4}\w+\.\w+\./.test(fromName) ? fromName : undefined) }));
  }
  db.exec('VACUUM');
}
