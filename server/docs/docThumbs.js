import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { IMAGE_TYPES } from './docsText.js';

// صور «وثائقي» المصغّرة (2026-12-14): الصورة نفسها أو أوّل صفحة PDF، عرضها 240 بكسل، JPEG.
// تُصنع عند أوّل طلب من الملف المفكوك في مجلّد مؤقّت يُحذف فوراً، وتُحفظ مشفّرة بجانبه
// (users/<key>/files/docs/thumbs/<id>.bin). الصورة: ffmpeg، والـ PDF: pdftoppm (poppler-utils).
const run = promisify(execFile);
const WIDTH = 240;

export function createDocThumbs({ dataDir, crypto, readFile }) {
  const fileOf = (key, id) => path.join(dataDir, 'users', key, 'files', 'docs', 'thumbs', `${id}.bin`);
  const busy = new Map();

  async function make(key, id, mime) {
    const isPdf = mime === 'application/pdf';
    if (!isPdf && !IMAGE_TYPES.includes(mime)) return null;
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doc-thumb-'));
    try {
      const src = path.join(dir, 'src');
      const out = path.join(dir, 'thumb.jpg');
      await fs.writeFile(src, await readFile(key, id));
      if (isPdf) {
        await run('pdftoppm', ['-f', '1', '-l', '1', '-singlefile', '-jpeg', '-scale-to-x', String(WIDTH), '-scale-to-y', '-1', src, path.join(dir, 'thumb')], { timeout: 30_000 });
      } else {
        await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vf', `scale=${WIDTH}:-2`, '-frames:v', '1', '-q:v', '5', out], { timeout: 30_000 });
      }
      const buf = await fs.readFile(out);
      const file = fileOf(key, id);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file + '.tmp', crypto.sealBuffer(buf));
      await fs.rename(file + '.tmp', file);
      return buf;
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }

  return {
    async get(key, id, mime) {
      try { return crypto.openBuffer(await fs.readFile(fileOf(key, id))); } catch { /* لم تُصنع بعد */ }
      const k = `${key}/${id}`;
      if (!busy.has(k)) busy.set(k, make(key, id, mime).finally(() => busy.delete(k)));
      return busy.get(k);
    },
    remove: (key, id) => fs.rm(fileOf(key, id), { force: true }),
  };
}
