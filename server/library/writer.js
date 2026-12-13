import fs from 'node:fs/promises';
import { openLibrary } from './build.js';

/**
 * يكتب في المكتبة الحيّة بأمان (كتاب من الهاتف، تعديل، حذف): نسخة عمل ← التغيير ← استبدال ذرّي.
 * القاعدة السابقة تبقى library.prev.db (sh library/rollback.sh يعيدها). الكتابات بالترتيب.
 * onSwap يُغلق اتصال القراءة ويُفرغ ذاكرة النتائج (libraryRoutes.reload).
 */
export function createLibraryWriter({ file, onSwap }) {
  let queue = Promise.resolve();
  const serial = (fn) => (queue = queue.then(fn, fn));
  const work = file.replace(/\.db$/, '') + '.work.db';
  const prev = file.replace(/\.db$/, '') + '.prev.db';

  const change = (fn) => serial(async () => {
    await fs.rm(work, { force: true });
    let exists = true;
    try { await fs.copyFile(file, work); } catch (e) { if (e.code !== 'ENOENT') throw e; exists = false; }
    let result;
    const db = openLibrary(work);
    try {
      result = fn(db);
    } catch (e) {
      db.close();
      await fs.rm(work, { force: true });
      throw e;
    }
    db.close();
    if (exists) {
      await fs.rm(prev, { force: true });
      await fs.link(file, prev);
    }
    await fs.rename(work, file);
    await onSwap?.();
    return result;
  });

  return { change };
}
