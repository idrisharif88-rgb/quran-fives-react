// يفحص النسخة الاحتياطية بعد صنعها (backup-data.sh): نسخة لم تُجرَّب ليست نسخة.
//   --check <archive> <dataDir>   يفحص؛ يخرج بـ1 ويكتب السبب إن فشل
//   --done <dataDir> [remote]     اكتمل كل شيء (والرفع): تُختم النتيجة بالنجاح
//   --failed <step> <dataDir>     فشلت خطوة خارج الفحص (copy | upload | cleanup)
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createDataCrypto, isSealed, loadDataKey } from '../dataCrypto.js';
import { readStatus, writeStatus } from './backupStatus.js';

const run = promisify(execFile);
const FRESH_MS = 10 * 60 * 1000;   // حساب أُنشئ أثناء النسخ قد لا يكون فيها

const dirs = async (dir) => (await fs.readdir(dir, { withFileTypes: true }).catch(() => []))
  .filter((e) => e.isDirectory()).map((e) => e.name);

/** يرمي خطأً بسبب واضح، أو يعيد { users, files, decrypted } */
export async function verifyBackup(archive, dataDir, key = null) {
  // قراءة الأرشيف كلّه: ملفّ مقطوع أو تالف يفشل هنا
  await run('tar', ['-tzf', archive], { maxBuffer: 256 * 1024 * 1024 })
    .catch(() => { throw new Error('النسخة لا تُفتح (ملفّ تالف أو ناقص)'); });

  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'backup-check-'));   // صلاحياته 700
  try {
    const root = path.basename(dataDir);
    // ملفّات الحسابات وحدها: التسجيلات كبيرة وقرص الخادم صغير
    await run('tar', ['-xzf', archive, '-C', tmp, '--wildcards', '--no-wildcards-match-slash', `${root}/users/*/*.json`])
      .catch(() => { throw new Error('لا حسابات في النسخة'); });

    const usersDir = path.join(tmp, root, 'users');
    const saved = new Set(await dirs(usersDir));
    const madeAt = (await fs.stat(archive)).mtimeMs;
    for (const user of await dirs(path.join(dataDir, 'users'))) {
      const account = await fs.stat(path.join(dataDir, 'users', user, 'account.json')).catch(() => null);
      if (account && account.mtimeMs < madeAt - FRESH_MS && !saved.has(user)) throw new Error('حساب موجود على الخادم وليس في النسخة');
    }

    const crypto = createDataCrypto(key);
    let files = 0; let decrypted = 0;
    for (const user of saved) {
      for (const name of await fs.readdir(path.join(usersDir, user))) {
        const text = await fs.readFile(path.join(usersDir, user, name), 'utf8');
        try {
          const sealed = isSealed(JSON.parse(text));
          if (sealed && key) { crypto.open(text); decrypted += 1; }
        } catch (e) {
          throw new Error(e.code === 'DATA_KEY' ? 'ملفّ في النسخة لا يُفكّ بالمفتاح الحالي' : 'ملفّ تالف في النسخة', { cause: e });
        }
        files += 1;
      }
    }
    return { users: saved.size, files, decrypted };
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

const STEP_ERROR = { copy: 'تعذّر صنع النسخة', upload: 'تعذّر رفع النسخة إلى السحابة الأخرى', cleanup: 'تعذّر حذف النسخ القديمة' };

async function main([mode, ...args]) {
  if (mode === '--check') {
    const [archive, dataDir] = args;
    try {
      const result = await verifyBackup(archive, dataDir, loadDataKey());
      // ليست نجاحاً بعد: يبقى الرفع. --done يختمها
      await writeStatus(dataDir, { ...(await readStatus(dataDir)), checked: { at: Date.now(), archive: path.basename(archive), ...result } });
      console.log(`فُحصت: ${result.users} حساباً، ${result.files} ملفّاً، فُكّ ${result.decrypted}`);
    } catch (e) {
      console.error(e.message);
      await writeStatus(dataDir, { at: Date.now(), ok: false, error: e.message });
      return 1;
    }
  } else if (mode === '--done') {
    const [dataDir, remote] = args;
    const { checked } = (await readStatus(dataDir)) ?? {};
    await writeStatus(dataDir, { at: Date.now(), ok: true, remote: Boolean(remote), checked });
  } else if (mode === '--failed') {
    const [step, dataDir] = args;
    await writeStatus(dataDir, { at: Date.now(), ok: false, error: STEP_ERROR[step] ?? step });
  } else {
    console.error('usage: verify-backup.js --check <archive> <dataDir> | --done <dataDir> [remote] | --failed <step> <dataDir>');
    return 2;
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === await fs.realpath(process.argv[1])) {
  process.exitCode = await main(process.argv.slice(2));
}
