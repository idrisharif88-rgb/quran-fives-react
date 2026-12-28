// النسخ الاحتياطي: النسخة السليمة تُقبل، والتالفة والناقصة تُكشف، والقديم لا يُحذف عند الفشل
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createStore } from '../store.js';
import { createDataCrypto } from '../dataCrypto.js';
import { readStatus, writeStatus } from '../backup/backupStatus.js';
import { backupProblem, createBackupWatch } from '../backup/backupWatch.js';
import { verifyBackup } from '../backup/verify-backup.js';

const SCRIPT = fileURLToPath(new URL('../backup/backup-data.sh', import.meta.url));
const HOUR = 60 * 60 * 1000;
const key = randomBytes(32);
let root, dataDir, backupDir, keyFile, bin;

const exists = (p) => fs.access(p).then(() => true, () => false);
const archive = () => path.join(backupDir, `data-${new Date().toISOString().slice(0, 10)}.tar.gz`);
const runScript = (env = {}) => new Promise((resolve) => {
  execFile('sh', [SCRIPT], {
    env: { PATH: `${bin}:${process.env.PATH}`, NODE: process.execPath, DATA_DIR: dataDir, BACKUP_DIR: backupDir, DATA_KEY_FILE: keyFile, ...env },
  }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, out: stdout + stderr }));
});

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-backup-'));
  dataDir = path.join(root, 'data'); backupDir = path.join(root, 'backups'); bin = path.join(root, 'bin');
  keyFile = path.join(root, 'data.key');
  await fs.mkdir(bin);
  await fs.writeFile(keyFile, key.toString('hex'));
  const store = createStore(dataDir, 'users', createDataCrypto(key));
  for (const user of ['u1', 'u2']) {
    await store.write(user, 'account.json', { name: user });
    await store.write(user, 'state.json', { state: { a: 1 } });
    const hourAgo = new Date(Date.now() - HOUR);
    await fs.utimes(path.join(dataDir, 'users', user, 'account.json'), hourAgo, hourAgo);
  }
  await fs.mkdir(backupDir);
  // نسخة أقدم من 30 يوماً
  const old = path.join(backupDir, 'data-2020-01-01.tar.gz');
  await fs.writeFile(old, 'old');
  await fs.utimes(old, new Date(0), new Date(0));
});
afterEach(() => fs.rm(root, { recursive: true, force: true }));

const fakeRclone = async (body) => fs.writeFile(path.join(bin, 'rclone'), `#!/bin/sh\necho "$@" >> "${root}/rclone.log"\n${body}\n`, { mode: 0o755 });

test('نسخة سليمة: تُفحص وتُفكّ وتُختم، والقديمة تُحذف', async () => {
  const r = await runScript();
  assert.equal(r.code, 0, r.out);
  const status = await readStatus(dataDir);
  assert.equal(status.ok, true);
  assert.equal(status.remote, false);
  assert.equal(status.checked.users, 2);
  assert.equal(status.checked.decrypted, 4);
  assert.equal(await exists(path.join(backupDir, 'data-2020-01-01.tar.gz')), false);
  assert.equal((await fs.stat(archive())).mode & 0o777, 0o600);
});

test('الرفع يُطابَق، وفشله يُكتب ولا يُحذف القديم', async () => {
  await fakeRclone('exit 0');
  assert.equal((await runScript({ BACKUP_REMOTE: 'x:y' })).code, 0);
  assert.match(await fs.readFile(path.join(root, 'rclone.log'), 'utf8'), /copy[\s\S]*check[\s\S]*delete/);
  assert.equal((await readStatus(dataDir)).remote, true);

  await fs.writeFile(path.join(backupDir, 'data-2020-01-01.tar.gz'), 'old');
  await fs.utimes(path.join(backupDir, 'data-2020-01-01.tar.gz'), new Date(0), new Date(0));
  await fakeRclone('[ "$1" = check ] && exit 1; exit 0');
  assert.notEqual((await runScript({ BACKUP_REMOTE: 'x:y' })).code, 0);
  const status = await readStatus(dataDir);
  assert.equal(status.ok, false);
  assert.match(status.error, /رفع/);
  assert.equal(await exists(path.join(backupDir, 'data-2020-01-01.tar.gz')), true);
});

test('ملفّ حساب تالف يُكشف، ولا يُحذف القديم', async () => {
  await fs.writeFile(path.join(dataDir, 'users', 'u1', 'state.json'), '{"half":');
  assert.notEqual((await runScript()).code, 0);
  assert.match((await readStatus(dataDir)).error, /تالف/);
  assert.equal(await exists(path.join(backupDir, 'data-2020-01-01.tar.gz')), true);
});

test('أرشيف مقطوع، وحساب ناقص، ومفتاح آخر', async () => {
  assert.equal((await runScript()).code, 0);
  await assert.rejects(verifyBackup(archive(), dataDir, randomBytes(32)), /المفتاح/);

  const extra = path.join(dataDir, 'users', 'u3');
  await fs.mkdir(extra);
  await fs.writeFile(path.join(extra, 'account.json'), '{}');
  assert.equal((await verifyBackup(archive(), dataDir, key)).users, 2);   // أُنشئ للتوّ: مقبول
  await fs.utimes(path.join(extra, 'account.json'), new Date(0), new Date(0));
  await assert.rejects(verifyBackup(archive(), dataDir, key), /ليس في النسخة/);

  const cut = path.join(root, 'cut.tar.gz');
  await fs.writeFile(cut, (await fs.readFile(archive())).subarray(0, 200));
  await assert.rejects(verifyBackup(cut, dataDir, key), /لا تُفتح/);
});

test('بلا node: النسخة تُصنع ولا يُكتب نجاح', async () => {
  const only = path.join(root, 'only'); await fs.mkdir(only);
  for (const c of ['sh', 'tar', 'gzip', 'date', 'dirname', 'basename', 'mkdir', 'chmod', 'mv', 'find', 'du', 'cut']) {
    const from = (await Promise.all(['/usr/bin', '/bin'].map(async (d) => (await exists(`${d}/${c}`)) && `${d}/${c}`))).find(Boolean);
    await fs.symlink(from, path.join(only, c));
  }
  if (await exists('/usr/local/bin/node')) return;
  const r = await runScript({ PATH: only, NODE: '' });
  assert.equal(r.code, 0, r.out);
  assert.equal(await exists(archive()), true);
  assert.equal(await readStatus(dataDir), null);
});

test('المراقبة: تراسل عند الفشل أو التأخّر، مرّة في اليوم', async () => {
  let t = 1000 * HOUR; const mails = [];
  const watch = createBackupWatch({ dataDir, to: 'o@x.com', now: () => t, log: () => {}, sendMail: async (m) => { mails.push(m); } });
  assert.equal(await watch.check(), null);              // الخادم بدأ للتوّ
  t += 37 * HOUR; await watch.check();
  assert.equal(mails.length, 1);                        // لا خبر عن أي نسخة
  await writeStatus(dataDir, { at: t, ok: true }); await watch.check();
  assert.equal(mails.length, 1);
  await writeStatus(dataDir, { at: t, ok: false, error: 'سبب' });
  await watch.check(); t += HOUR; await watch.check();
  assert.equal(mails.length, 2);
  assert.match(mails[1].text, /سبب/);
  t += 24 * HOUR; await watch.check();
  assert.equal(mails.length, 3);
  assert.match(backupProblem({ at: HOUR, ok: true }, 41 * HOUR, 0), /40 ساعة/);
});
