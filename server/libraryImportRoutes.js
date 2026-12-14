import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { SECTIONS } from './library/sources.js';
import { isUploadedUri } from './library/search.js';
import { deleteBookRows } from './library/build.js';
import { rewriteMeta } from './library/convert.js';
import { createLibraryWriter } from './library/writer.js';
import { createImportJobs, KINDS } from './library/importJobs.js';
import { createImportSettings, MODEL_ID } from './library/importSettings.js';
import { workingModels } from './agent/workingModels.js';

// «أضف كتاباً» من الهاتف (المالك وحده، 2026-12-13): Word أو نصّ أو PDF. الـ PDF المصوّر يُقرأ بـ Gemini بمفتاح
// الكتب (GEMINI_BOOKS_KEY_FILE، مشروع منفصل في AI Studio) بعد تقدير التكلفة وموافقة المالك.
// الكتاب يُكتب في data/library/local (يبقى مع كل إعادة بناء) ويُضاف إلى القاعدة الحيّة بلا إعادة تشغيل.
const SECTION_IDS = new Set(SECTIONS.map((s) => s.id));
const decode = (v) => { try { return v ? decodeURIComponent(v) : ''; } catch { return ''; } };
const kindOf = (name) => KINDS[String(name).toLowerCase().split('.').pop()] || null;

/** بيانات الكتاب من الطلب، أو null إن لم تصحّ */
export function bookMeta(raw) {
  const m = raw && typeof raw === 'object' ? raw : {};
  const title = typeof m.title === 'string' ? m.title.trim() : '';
  const author = typeof m.author === 'string' ? m.author.trim() : '';
  const section = typeof m.section === 'string' && SECTION_IDS.has(m.section) ? m.section : 'mine';
  if (!title || title.length > 200 || author.length > 200 || /[\r\n]/.test(title + author)) return null;
  return { title, author, section, isPrivate: m.isPrivate !== false };
}

const view = (job) => job && {
  id: job.id, step: job.step, kind: job.kind, name: job.name, meta: job.meta, method: job.method,
  pages: job.pages, done: job.done, estimate: job.estimate, usage: job.usage, cost: job.cost,
  sample: job.sample, counts: job.counts, failed: job.failed, canOcr: job.canOcr, error: job.error, bookId: job.bookId,
};

export function registerLibraryImportRoutes(app, { requireAccount, dataDir, library, booksKey, maxFileBytes, fetchImpl }) {
  const requireAdmin = (req, res, next) => (req.isAdmin ? next() : res.status(403).json({ error: 'للمشرف فقط' }));
  const auth = [...requireAccount, requireAdmin];
  const settings = createImportSettings(dataDir, { apiKey: booksKey, fetchImpl });
  const writer = createLibraryWriter({ file: library.file, onSwap: library.reload });
  const jobs = createImportJobs({ dataDir, writer, settings, booksKey, fetchImpl });
  const localDir = path.join(dataDir, 'library', 'local');
  const ready = jobs.load();

  const withJob = (fn) => async (req, res) => {
    await ready;
    const job = jobs.get(String(req.params.id));
    if (!job) return res.status(404).json({ error: 'لا توجد هذه المهمّة' });
    return fn(job, req, res);
  };

  app.post('/api/library/import', auth, express.raw({ type: () => true, limit: maxFileBytes }), async (req, res) => {
    await ready;
    const name = decode(req.get('X-File-Name')).slice(0, 200);
    const kind = kindOf(name);
    if (!kind) return res.status(400).json({ error: 'نوع الملف غير مدعوم', code: 'bad-kind' });
    let meta = null;
    try { meta = bookMeta(JSON.parse(decode(req.get('X-File-Meta')) || '{}')); } catch { meta = null; }
    if (!meta) return res.status(400).json({ error: 'بيانات الكتاب غير صالحة', code: 'bad-meta' });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'الملف فارغ', code: 'empty' });
    res.status(202).json(view(await jobs.create({ buffer: req.body, kind, name, meta })));
  });

  app.get('/api/library/import/:id', auth, withJob((job, req, res) => res.json(view(job))));
  app.post('/api/library/import/:id/confirm', auth, withJob((job, req, res) => (jobs.confirm(job) ? res.json(view(job)) : res.status(409).json(view(job)))));
  app.post('/api/library/import/:id/ocr', auth, withJob((job, req, res) => (jobs.useOcr(job) ? res.json(view(job)) : res.status(409).json(view(job)))));
  app.post('/api/library/import/:id/accept', auth, withJob((job, req, res) => (jobs.accept(job) ? res.json(view(job)) : res.status(409).json(view(job)))));
  app.delete('/api/library/import/:id', auth, withJob(async (job, req, res) => { await jobs.cancel(job); res.json({ ok: true }); }));

  // نماذج Gemini المتاحة بمفتاح الكتب (للقائمة في «السعر والنموذج»؛ قراءة النصّ لا تتبع نموذج المساعد)
  app.get('/api/library/import-settings', auth, async (req, res) => {
    let models = [];
    if (booksKey) { try { models = await workingModels({ apiKey: booksKey, fetchImpl }); } catch (e) { console.error('import models:', e.message); } }
    res.json({ settings: await settings.read(), keySet: Boolean(booksKey), models });
  });
  app.put('/api/library/import-settings', auth, async (req, res) => {
    const { model, priceIn, priceOut } = req.body || {};
    const next = {};
    if (model !== undefined) {
      if (typeof model !== 'string' || !MODEL_ID.test(model)) return res.status(400).json({ error: 'نموذج غير صالح' });
      next.model = model;
    }
    for (const [k, v] of [['priceIn', priceIn], ['priceOut', priceOut]]) {
      if (v === undefined) continue;
      if (v !== null && !(Number.isFinite(v) && v >= 0 && v < 1000)) return res.status(400).json({ error: 'سعر غير صالح' });
      next[k] = v;
    }
    res.json({ settings: await settings.write(next) });
  });

  // تعديل كتاب رُفع من الهاتف وحذفه. كتب OpenITI والكتب المعرّفة في sources.js لا تُمسّ.
  const uploadedUri = (db, id) => {
    const row = db.prepare('SELECT uri FROM book WHERE id=?').get(id);
    return row && isUploadedUri(row.uri) ? row.uri : null;
  };
  const bookId = (req) => Number.parseInt(req.params.id, 10);

  app.patch('/api/library/books/:id', auth, async (req, res) => {
    const meta = bookMeta(req.body);
    if (!meta) return res.status(400).json({ error: 'بيانات الكتاب غير صالحة', code: 'bad-meta' });
    try {
      const uri = await writer.change((db) => {
        const u = uploadedUri(db, bookId(req));
        if (!u) return null;
        db.prepare('UPDATE book SET title=?, author=?, section=?, private=? WHERE id=?')
          .run(meta.title, meta.author || null, meta.section, meta.isPrivate ? 1 : 0, bookId(req));
        return u;
      });
      if (!uri) return res.status(404).json({ error: 'لا يُعدَّل هذا الكتاب' });
      const file = path.join(localDir, `${uri}.mARkdown`);
      await fs.writeFile(file, rewriteMeta(await fs.readFile(file, 'utf8'), meta));
      res.json({ ok: true });
    } catch (e) {
      console.error('library edit:', e.message);
      res.status(500).json({ error: 'تعذّر التعديل' });
    }
  });

  app.delete('/api/library/books/:id', auth, async (req, res) => {
    try {
      const uri = await writer.change((db) => {
        const u = uploadedUri(db, bookId(req));
        if (u) deleteBookRows(db, bookId(req), true);
        return u;
      });
      if (!uri) return res.status(404).json({ error: 'لا يُحذف هذا الكتاب' });
      // الملف يُنقل لا يُمحى: خطأ في الحذف يُستردّ يدوياً
      const deleted = path.join(dataDir, 'library', 'deleted');
      await fs.mkdir(deleted, { recursive: true });
      await fs.rename(path.join(localDir, `${uri}.mARkdown`), path.join(deleted, `${uri}.mARkdown`)).catch(() => {});
      res.json({ ok: true });
    } catch (e) {
      console.error('library delete:', e.message);
      res.status(500).json({ error: 'تعذّر الحذف' });
    }
  });
}
