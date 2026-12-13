import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';

// أدوات PDF من poppler-utils على الخادم (apt install poppler-utils): عدد الصفحات، النصّ، والتقسيم.
const run = promisify(execFile);
const OPTS = { maxBuffer: 256 * 1024 * 1024, timeout: 5 * 60 * 1000 };

export async function pdfAvailable() {
  try { await run('pdfinfo', ['-v'], OPTS); return true; } catch (e) { return e.code !== 'ENOENT'; }
}

export async function pdfPageCount(file) {
  const { stdout } = await run('pdfinfo', [file], OPTS);
  const n = Number(stdout.match(/^Pages:\s+(\d+)/m)?.[1]);
  if (!n) throw new Error('pdf-pages');
  return n;
}

/** نصّ كل صفحة (pdftotext يفصل الصفحات بـ \f) */
export async function pdfTextPages(file) {
  const { stdout } = await run('pdftotext', ['-enc', 'UTF-8', file, '-'], OPTS);
  const pages = stdout.split('\f');
  if (pages.length && !pages.at(-1).trim()) pages.pop();
  return pages;
}

const ARABIC = /[ء-ي]/g;
/**
 * هل في الملف نصّ حقيقي؟ متوسّط الحروف العربية في الصفحة. ملف مصوّر يعطي صفراً تقريباً.
 * يعيد { hasText, perPage }
 */
export function textQuality(pages) {
  const counts = pages.map((p) => (p.match(ARABIC) || []).length);
  const perPage = counts.length ? counts.reduce((a, b) => a + b, 0) / counts.length : 0;
  return { hasText: perPage >= 150, perPage: Math.round(perPage) };
}

/** يقسم الملف إلى أجزاء من size صفحة: [{ file, from, to }] في dir */
export async function splitPdf(file, dir, pages, size) {
  await fs.mkdir(dir, { recursive: true });
  const parts = [];
  for (let from = 1; from <= pages; from += size) {
    const to = Math.min(pages, from + size - 1);
    const out = path.join(dir, `part-${String(from).padStart(4, '0')}.pdf`);
    try { await fs.access(out); } catch {
      const singles = [];
      await run('pdfseparate', ['-f', String(from), '-l', String(to), file, path.join(dir, 'p-%d.pdf')], OPTS);
      for (let n = from; n <= to; n++) singles.push(path.join(dir, `p-${n}.pdf`));
      if (singles.length === 1) await fs.copyFile(singles[0], out);
      else await run('pdfunite', [...singles, out], OPTS);
      await Promise.all(singles.map((s) => fs.rm(s, { force: true })));
    }
    parts.push({ file: out, from, to });
  }
  return parts;
}
