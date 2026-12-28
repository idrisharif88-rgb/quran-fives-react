import { promises as fs } from 'node:fs';
import path from 'node:path';

// نتيجة آخر نسخة احتياطية: يكتبها verify-backup.js ويقرؤها الخادم (backupWatch.js).
const fileOf = (dataDir) => path.join(dataDir, 'backup-status.json');

export async function readStatus(dataDir) {
  try { return JSON.parse(await fs.readFile(fileOf(dataDir), 'utf8')); } catch { return null; }
}

export async function writeStatus(dataDir, status) {
  const file = fileOf(dataDir);
  await fs.writeFile(`${file}.tmp`, JSON.stringify(status), 'utf8');
  await fs.rename(`${file}.tmp`, file);
}
