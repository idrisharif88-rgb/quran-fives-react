// يشفّر مرّة واحدة ملفّات JSON القديمة غير المشفّرة (الخادم يشفّر الجديد وحده).
// الاستعمال (من مجلّد الخادم، والخادم موقوف أو لا يكتب):
//   DATA_KEY_FILE=/etc/quran-sync/data.key node tools/encrypt-data.js [data]
// آمن للتكرار: الملفّ المشفّر يُترك كما هو.
import { readdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { loadDataKey, createDataCrypto, isSealed } from '../dataCrypto.js';

const dataDir = process.argv[2] || 'data';
const key = loadDataKey();
if (!key) {
  console.error('لا مفتاح: اضبط DATA_KEY أو DATA_KEY_FILE');
  process.exit(1);
}
const crypto = createDataCrypto(key);
let sealed = 0;
let skipped = 0;

for (const sub of ['users', 'pending']) {
  const base = path.join(dataDir, sub);
  for (const key of await readdir(base).catch(() => [])) {
    const dir = path.join(base, key);
    for (const name of await readdir(dir).catch(() => [])) {
      if (!name.endsWith('.json')) continue;
      const file = path.join(dir, name);
      let parsed;
      try { parsed = JSON.parse(await readFile(file, 'utf8')); } catch { continue; }
      if (isSealed(parsed)) { skipped += 1; continue; }
      await writeFile(file + '.tmp', crypto.seal(parsed), 'utf8');
      await rename(file + '.tmp', file);
      sealed += 1;
    }
  }
}
console.log(`✅ شُفّر ${sealed} ملفاً، وكان ${skipped} مشفّراً من قبل`);
