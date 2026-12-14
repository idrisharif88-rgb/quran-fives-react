import fs from 'node:fs/promises';
import path from 'node:path';
import { docxParagraphs, textParagraphs, pageParagraphs, toMarkdown } from './convert.js';
import { parseOpenITI } from './parse.js';
import { pdfAvailable, pdfPageCount, pdfTextPages, textQuality, splitPdf } from './pdfTools.js';
import { estimateOcr, ocrPart, costOf } from './ocr.js';
import { addBook } from './build.js';
import { ocrErrorCode } from './ocrError.js';

// كتاب من الهاتف (المالك): رفع ← تحليل ← (PDF مصوّر: تقدير التكلفة ← موافقة ← Gemini) ← مراجعة أول صفحة
// ← إضافة. كل مهمّة في data/library/imports/<id>/ (job.json، الملف، ocr.json يحفظ ما قرأه Gemini كي لا يُدفع مرّتين).
// الخطوات: analyzing → confirm → ocr → review → building → done | error | cancelled
export const KINDS = { docx: 'docx', txt: 'txt', pdf: 'pdf' };
const PART_BYTES = 15 * 1024 * 1024;   // حدّ الطلب الواحد إلى Gemini 20MB (base64 يزيد الثلث)
const SAMPLE = 1500;

export function createImportJobs({ dataDir, writer, settings, booksKey, fetchImpl }) {
  const root = path.join(dataDir, 'library', 'imports');
  const localDir = path.join(dataDir, 'library', 'local');
  const jobs = new Map();
  const running = new Map();   // id → AbortController

  const dir = (id) => path.join(root, id);
  const save = async (job) => {
    job.updatedAt = Date.now();
    await fs.mkdir(dir(job.id), { recursive: true });
    await fs.writeFile(path.join(dir(job.id), 'job.json.tmp'), JSON.stringify(job));
    await fs.rename(path.join(dir(job.id), 'job.json.tmp'), path.join(dir(job.id), 'job.json'));
  };
  const set = async (job, patch) => { Object.assign(job, patch); await save(job); return job; };
  const fail = (job, error) => set(job, { step: 'error', error });
  const sourceFile = (job) => path.join(dir(job.id), `source.${job.kind}`);
  const mdFile = (job) => path.join(dir(job.id), 'book.mARkdown');

  // الكتاب المحوّل: عدد الأبواب والمقاطع وأول نصّه للمراجعة
  async function toReview(job, paras, extra = {}) {
    const md = toMarkdown(paras, { uri: job.uri, ...job.meta });
    const parsed = parseOpenITI(md);
    if (!parsed.passages.length) return fail(job, 'empty');
    await fs.writeFile(mdFile(job), md);
    const sample = parsed.passages.slice(0, 6).map((p) => p.text).join('\n\n').slice(0, SAMPLE);
    return set(job, { step: 'review', sample, counts: { chapters: parsed.chapters.length, passages: parsed.passages.length, pages: parsed.pages.length }, ...extra });
  }

  async function prepareOcr(job) {
    if (!booksKey) return fail(job, 'ocr-off');
    const file = sourceFile(job);
    const { size } = await fs.stat(file);
    const perPart = Math.max(1, Math.min(10, Math.floor(PART_BYTES / Math.max(1, size / job.pages))));
    await set(job, { step: 'analyzing', method: 'ocr', partSize: perPart });
    const parts = await splitPdf(file, path.join(dir(job.id), 'parts'), job.pages, perPart);
    const cfg = await settings.read();
    const est = await estimateOcr({ apiKey: booksKey, model: cfg.model, parts: await remaining(job, parts), fetchImpl });
    return set(job, {
      step: 'confirm',
      estimate: {
        model: cfg.model, pages: job.pages, todo: est.pages, input: est.input, output: est.output,
        cost: [costOf({ input: est.input, output: est.output[0] }, cfg), costOf({ input: est.input, output: est.output[1] }, cfg)],
      },
    });
  }

  const readOcr = async (job) => { try { return JSON.parse(await fs.readFile(path.join(dir(job.id), 'ocr.json'), 'utf8')); } catch { return {}; } };
  // الأجزاء التي لم تُقرأ بعد (بعد انقطاع أو خطأ): التقدير لها وحدها
  const remaining = async (job, parts) => {
    const done = await readOcr(job);
    return parts.filter((p) => !done[p.from]);
  };

  async function analyze(job) {
    try {
      const buf = await fs.readFile(sourceFile(job));
      if (job.kind === 'docx') return await toReview(job, docxParagraphs(buf), { method: 'text' });
      if (job.kind === 'txt') return await toReview(job, textParagraphs(buf.toString('utf8')), { method: 'text' });
      if (!(await pdfAvailable())) return await fail(job, 'pdf-tools');
      const pages = await pdfPageCount(sourceFile(job));
      await set(job, { pages });
      const text = await pdfTextPages(sourceFile(job));
      const q = textQuality(text);
      if (q.hasText) return await toReview(job, pageParagraphs(text), { method: 'text', canOcr: Boolean(booksKey) });
      return await prepareOcr(job);
    } catch (e) {
      console.error('library import:', job.id, e.message);
      return fail(job, e.message === 'not-docx' || e.message === 'not-zip' ? 'bad-file' : 'convert');
    }
  }

  async function runOcr(job) {
    const ctrl = new AbortController();
    running.set(job.id, ctrl);
    try {
      const cfg = await settings.read();
      const parts = await splitPdf(sourceFile(job), path.join(dir(job.id), 'parts'), job.pages, job.partSize);
      const done = await readOcr(job);
      const usage = job.usage || { input: 0, output: 0 };
      let failed = job.failed || [];
      const countDone = () => Object.values(done).reduce((n, pages) => n + pages.length, 0);
      await set(job, { step: 'ocr', done: countDone(), usage });
      for (const part of parts) {
        if (done[part.from]) continue;
        if (ctrl.signal.aborted) return;
        const splitOne = async (n) => (await splitPdf(sourceFile(job), path.join(dir(job.id), 'single'), job.pages, 1)).find((p) => p.from === n).file;
        const r = await ocrPart({ apiKey: booksKey, model: cfg.model, part, splitOne, fetchImpl, signal: ctrl.signal });
        done[part.from] = r.pages;
        usage.input += r.usage.input;
        usage.output += r.usage.output;
        failed = [...failed, ...r.failed];
        await fs.writeFile(path.join(dir(job.id), 'ocr.json'), JSON.stringify(done));
        await set(job, { done: countDone(), usage, failed, cost: costOf(usage, cfg) });
      }
      const pages = parts.flatMap((p) => done[p.from]);
      await toReview(job, pageParagraphs(pages), { method: 'ocr' });
    } catch (e) {
      if (ctrl.signal.aborted) return;
      console.error('library ocr:', job.id, e.message);
      // ما قُرئ محفوظ: «وافق» مرّة أخرى يكمل من حيث توقّف
      await set(job, { step: 'error', error: ocrErrorCode(e) });
    } finally {
      running.delete(job.id);
    }
  }

  async function build(job) {
    try {
      await set(job, { step: 'building' });
      const md = await fs.readFile(mdFile(job), 'utf8');
      const r = await writer.change((db) => addBook(db, md, { uri: job.uri, source: 'نسخة المالك', fts: 'incremental' }));
      await fs.mkdir(localDir, { recursive: true });
      await fs.writeFile(path.join(localDir, `${job.uri}.mARkdown`), md);
      await set(job, { step: 'done', bookId: r.bookId });
      await fs.rm(dir(job.id), { recursive: true, force: true });
    } catch (e) {
      console.error('library build:', job.id, e.message);
      await fail(job, 'build');
    }
  }

  const bg = (p) => { p.catch((e) => console.error('library import:', e.message)); };

  return {
    async create({ buffer, kind, name, meta }) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const job = { id, uri: 'Local.U' + id, kind, name, meta, step: 'analyzing', createdAt: Date.now() };
      await fs.mkdir(dir(id), { recursive: true });
      await fs.writeFile(sourceFile(job), buffer);
      jobs.set(id, job);
      await save(job);
      bg(analyze(job));
      return job;
    },
    get: (id) => jobs.get(id) || null,
    // PDF مصوّر بعد التقدير، أو استئناف بعد خطأ في القراءة
    confirm(job) {
      if (!['confirm', 'error'].includes(job.step) || job.method !== 'ocr' || !job.estimate) return false;
      bg(runOcr(job));
      return true;
    },
    // PDF بنصّ لكنّ نصّه غير سليم: يُقرأ بـ Gemini بدلاً منه
    useOcr(job) {
      if (job.step !== 'review' || job.kind !== 'pdf' || !booksKey) return false;
      bg(prepareOcr(job).catch((e) => fail(job, ocrErrorCode(e))));
      return true;
    },
    accept(job) {
      if (job.step !== 'review') return false;
      bg(build(job));
      return true;
    },
    async cancel(job) {
      running.get(job.id)?.abort();
      jobs.delete(job.id);
      await fs.rm(dir(job.id), { recursive: true, force: true });
    },
    // بعد إعادة تشغيل الخادم: المهامّ غير المنتهية تعود، والقراءة المقطوعة تنتظر «وافق» من جديد
    async load() {
      let ids = [];
      try { ids = await fs.readdir(root); } catch { return; }
      for (const id of ids) {
        try {
          const job = JSON.parse(await fs.readFile(path.join(root, id, 'job.json'), 'utf8'));
          jobs.set(job.id, job);
          if (job.step === 'ocr') await set(job, { step: 'error', error: 'interrupted' });
          else if (job.step === 'analyzing') bg(analyze(job));
          else if (job.step === 'building') await set(job, { step: 'review' });
        } catch { /* مجلّد ناقص */ }
      }
    },
  };
}
