import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLibrary, addBook } from '../library/build.js';
import { bookCounts, compareLibraries } from '../library/compare.js';

const server = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const book = (n, title, lines) => `#META# 000.BookURI :: #000${n}.Test.Book${n}
#META# 020.BookTITLE :: ${title}
#META#Header#End#

### | باب
PageV01P001
${lines.map((l) => `# ${l}`).join('\n')}
`;
const A = book(1, 'الأول', ['نص 1', 'نص 2', 'نص 3', 'نص 4']);
const B = book(2, 'الثاني', ['نص 5', 'نص 6']);

let dir;
const make = (name, ...books) => {
  const file = path.join(dir, name);
  const db = openLibrary(file);
  for (const b of books) addBook(db, b);
  db.close();
  return file;
};

before(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-libsafe-')); });
after(async () => { await fs.rm(dir, { recursive: true, force: true }); });

test('القاعدة الجديدة المساوية أو الأكبر تُقبل', () => {
  const old = bookCounts(make('a.db', A));
  assert.equal(compareLibraries(old, bookCounts(make('b.db', A))).ok, true);
  assert.equal(compareLibraries(old, bookCounts(make('c.db', A, B))).ok, true);
});

test('كتاب ضائع أو مقاطع ناقصة تُرفض', () => {
  const old = bookCounts(make('d.db', A, B));
  const lost = compareLibraries(old, bookCounts(make('e.db', A)));
  assert.equal(lost.ok, false);
  assert.match(lost.problems.join(), /ضاع كتاب: الثاني/);
  const shrunk = compareLibraries(old, bookCounts(make('f.db', book(1, 'الأول', ['نص 1']), B)));
  assert.equal(shrunk.ok, false);
  assert.match(shrunk.problems.join(), /نقص الأول: 4 ← 1/);
});

test('سطر الأوامر: 0 للمقبول، 1 للمرفوض، 0 بلا قاعدة حالية', () => {
  const run = (...args) => {
    try { execFileSync(process.execPath, ['--no-warnings', path.join(server, 'library/compare.js'), ...args], { stdio: 'pipe' }); return 0; } catch (e) { return e.status; }
  };
  assert.equal(run(make('g.db', A), make('h.db', A, B)), 0);
  assert.equal(run(make('i.db', A, B), make('j.db', A)), 1);
  assert.equal(run(path.join(dir, 'missing.db'), make('k.db', A)), 0);
});

test('الرجوع يبدّل الحالية والسابقة، ويُتراجَع عنه', async () => {
  const root = path.join(dir, 'srv');
  await fs.mkdir(path.join(root, 'library'), { recursive: true });
  await fs.mkdir(path.join(root, 'data/library'), { recursive: true });
  await fs.copyFile(path.join(server, 'library/rollback.sh'), path.join(root, 'library/rollback.sh'));
  await fs.writeFile(path.join(root, 'data/library/library.db'), 'new');
  await fs.writeFile(path.join(root, 'data/library/library.prev.db'), 'old');
  const rollback = () => execFileSync('sh', [path.join(root, 'library/rollback.sh')], { stdio: 'pipe' });
  rollback();
  assert.equal(await fs.readFile(path.join(root, 'data/library/library.db'), 'utf8'), 'old');
  assert.equal(await fs.readFile(path.join(root, 'data/library/library.prev.db'), 'utf8'), 'new');
  rollback();
  assert.equal(await fs.readFile(path.join(root, 'data/library/library.db'), 'utf8'), 'new');
});

test('الصفحة التالية بالموضع (after) تطابق OFFSET في ترتيب الكتاب', async () => {
  const { searchLibrary } = await import('../library/search.js');
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(make('m.db', A, B), { readOnly: true });
  const all = searchLibrary(db, 'نص', { order: 'book', limit: 50 }).map((r) => r.id);
  assert.equal(all.length, 6);
  const first = searchLibrary(db, 'نص', { order: 'book', limit: 4 }).map((r) => r.id);
  const byOffset = searchLibrary(db, 'نص', { order: 'book', limit: 4, offset: 4 }).map((r) => r.id);
  const byAfter = searchLibrary(db, 'نص', { order: 'book', limit: 4, offset: 4, after: first.at(-1) }).map((r) => r.id);
  assert.deepEqual(byAfter, byOffset);
  assert.deepEqual([...first, ...byAfter], all);
  db.close();
});
