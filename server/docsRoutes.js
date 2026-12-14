import express from 'express';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { freeText, estimateText, ocrText, costOf, IMAGE_TYPES, DOCX } from './docs/docsText.js';
import { createImportSettings } from './library/importSettings.js';
import { createDocThumbs } from './docs/docThumbs.js';
import { ocrErrorCode } from './library/ocrError.js';

// «وثائقي» (2026-12-13؛ لغير المالك بإذن docs منذ 2026-12-14، وقراءة Gemini بإذن docsOcr): أرشيف خاصّ لكلّ حساب — PDF وصور وWord بعنوان ومجلّد وملاحظة.
// الملفات مشفّرة على القرص (sealBuffer، بمفتاح DATA_KEY) في users/<key>/files/docs/<id>.bin، والفهرس
// docs.json والنصوص docs-text/<id>.json عبر store (مشفّرة كذلك). النصّ للبحث وللمساعد؛ المصوّر بـ Gemini بعد الموافقة.
export const DOC_TYPES = ['application/pdf', DOCX, 'application/msword', 'text/plain', ...IMAGE_TYPES];
const ID_RE = /^[a-z0-9]{6,32}$/;
const MAX_FOLDERS = 50;
const decode = (v) => { try { return v ? decodeURIComponent(v) : ''; } catch { return ''; } };
const clip = (v, n) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').trim().slice(0, n) : '');

/** العنوان والمجلّد والملاحظة من الطلب، أو null */
export function docMeta(raw, folders) {
  const m = raw && typeof raw === 'object' ? raw : {};
  const title = clip(m.title, 200);
  if (!title) return null;
  const folder = folders.includes(m.folder) ? m.folder : '';
  return { title, folder, note: typeof m.note === 'string' ? m.note.trim().slice(0, 2000) : '' };
}

export function registerDocsRoutes(app, { requireAccount, accounts, store, dataDir, crypto, booksKey, maxFileBytes, maxUserBytes = Infinity, filesUsed = async () => 0, fetchImpl }) {
  // المالك دائماً؛ غيره بإذن docs. req.canOcr: القراءة بـ Gemini (تكلفة على مفتاح الكتب) بإذن docsOcr
  async function checkDocs(req, res, next) {
    if (req.isAdmin) { req.canOcr = true; return next(); }
    const permissions = await accounts.permissionsOf(req.email);
    if (!permissions.docs) return res.status(403).json({ error: 'وثائقي غير مفعّل لهذا الحساب', code: 'docs-off' });
    req.canOcr = permissions.docsOcr;
    next();
  }
  const auth = [...requireAccount, checkDocs];
  const ocrAllowed = (req, res, next) => (req.canOcr ? next() : res.status(403).json({ error: 'القراءة بـ Gemini غير مفعّلة لهذا الحساب', code: 'ocr-locked' }));
  const settings = createImportSettings(dataDir, { apiKey: booksKey, fetchImpl });
  const fileOf = (key, id) => path.join(dataDir, 'users', key, 'files', 'docs', `${id}.bin`);
  const textName = (id) => `docs-text/${id}.json`;

  // الفهرس يُكتب بالترتيب: رفع ونصّ في الخلفية في الوقت نفسه لا يمحو أحدهما الآخر
  let queue = Promise.resolve();
  // نسخة جديدة لكلّ قراءة: الافتراضي المشترك كان يُعدَّل في الذاكرة فيرى حسابٌ بلا وثائق وثائقَ غيره
  const readIndex = async (key) => (await store.read(key, 'docs.json', null)) || { folders: [], docs: {} };
  const update = (key, fn) => (queue = queue.then(async () => {
    const index = await readIndex(key);
    const result = fn(index);
    await store.write(key, 'docs.json', index);
    return result;
  }));
  const setText = (key, id, text) => update(key, (index) => {
    if (!index.docs[id]) return null;
    index.docs[id].text = { ...index.docs[id].text, ...text };
    return JSON.parse(JSON.stringify(index.docs[id].text));   // بلا الحقول الممسوحة (undefined)
  });
  const canOcr = (mime) => mime === 'application/pdf' || IMAGE_TYPES.includes(mime);
  const readFile = async (key, id) => crypto.openBuffer(await fs.readFile(fileOf(key, id)));
  const thumbs = createDocThumbs({ dataDir, crypto, readFile });
  const docsBytes = async (key) => Object.values((await readIndex(key)).docs).reduce((n, d) => n + (d.size || 0), 0);

  // النصّ المجّاني بعد الرفع (Word، PDF بنصّ، ملف نصّي)؛ الصورة والمصوّر ينتظران «استخرج النصّ»
  async function extractFree(key, id, buf, mime) {
    try {
      const r = await freeText(buf, mime);
      if (r.text != null) {
        await store.write(key, textName(id), { text: r.text });
        return setText(key, id, { status: 'done', method: 'free', chars: r.text.length, pages: r.pages });
      }
      return setText(key, id, r.needsOcr ? { status: 'ocr-ready', pages: r.pages } : { status: 'none' });
    } catch (e) {
      console.error('docs text:', e.message);
      return setText(key, id, { status: 'none' });
    }
  }

  const withDoc = (fn) => async (req, res) => {
    if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'معرّف غير صالح' });
    const index = await readIndex(req.userKey);
    const doc = index.docs[req.params.id];
    if (!doc) return res.status(404).json({ error: 'لا وثيقة' });
    return fn(doc, req, res, index);
  };

  app.get('/api/docs', auth, async (req, res) => res.json({ ...(await readIndex(req.userKey)), canOcr: Boolean(req.canOcr) }));

  app.post('/api/docs', auth, express.raw({ type: () => true, limit: maxFileBytes }), async (req, res) => {
    const mime = (req.get('Content-Type') || '').split(';')[0].trim();
    if (!DOC_TYPES.includes(mime)) return res.status(415).json({ error: 'نوع الملف غير مقبول', code: 'bad-kind' });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'ملف فارغ', code: 'empty' });
    // غير المالك: ضمن مساحة حسابه مع التسجيلات وملفات الإجازة (filesUsed يحسب «وثائقي» أيضاً)
    if (!req.isAdmin && await filesUsed(req.userKey) + req.body.length > maxUserBytes) {
      return res.status(507).json({ error: 'امتلأت مساحة الحساب', code: 'full' });
    }
    const index = await readIndex(req.userKey);
    let meta = null;
    try { meta = docMeta(JSON.parse(decode(req.get('X-File-Meta')) || '{}'), index.folders); } catch { meta = null; }
    if (!meta) return res.status(400).json({ error: 'اكتب العنوان', code: 'bad-meta' });
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const file = fileOf(req.userKey, id);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file + '.tmp', crypto.sealBuffer(req.body));
    await fs.rename(file + '.tmp', file);
    const entry = { ...meta, name: clip(decode(req.get('X-File-Name')), 200) || id, mime, size: req.body.length, addedAt: Date.now(), text: { status: 'working' } };
    await update(req.userKey, (ix) => { ix.docs[id] = entry; });
    extractFree(req.userKey, id, req.body, mime).catch(() => {});
    res.status(201).json({ id, ...entry });
  });

  app.patch('/api/docs/:id', auth, withDoc(async (doc, req, res, index) => {
    const meta = docMeta(req.body, index.folders);
    if (!meta) return res.status(400).json({ error: 'اكتب العنوان', code: 'bad-meta' });
    await update(req.userKey, (ix) => { Object.assign(ix.docs[req.params.id], meta); });
    res.json({ ok: true });
  }));

  app.get('/api/docs/:id/file', auth, withDoc(async (doc, req, res) => {
    try {
      const buf = await readFile(req.userKey, req.params.id);
      res.set({ 'Content-Type': doc.mime, 'Content-Length': buf.length, 'Cache-Control': 'private, no-store' }).end(buf);
    } catch {
      res.status(404).json({ error: 'لا ملف' });
    }
  }));

  // صورة مصغّرة للقائمة: الصورة نفسها أو أوّل صفحة PDF، تُصنع مرّة وتُحفظ مشفّرة (docs/docThumbs.js)
  app.get('/api/docs/:id/thumb', auth, withDoc(async (doc, req, res) => {
    const buf = await thumbs.get(req.userKey, req.params.id, doc.mime).catch(() => null);
    if (!buf) return res.status(404).json({ error: 'لا صورة' });
    res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' }).end(buf);
  }));

  app.delete('/api/docs/:id', auth, withDoc(async (doc, req, res) => {
    await fs.rm(fileOf(req.userKey, req.params.id), { force: true });
    await thumbs.remove(req.userKey, req.params.id);
    await store.remove(req.userKey, textName(req.params.id));
    await update(req.userKey, (ix) => { delete ix.docs[req.params.id]; });
    res.json({ ok: true });
  }));

  app.get('/api/docs/:id/text', auth, withDoc(async (doc, req, res) => {
    const { text = '' } = await store.read(req.userKey, textName(req.params.id), {});
    res.json({ ...doc.text, text });
  }));

  // تعديل النصّ يدوياً، وحذفه (ملاحظة التجربة 8). بعد الحذف: PDF أو صورة تعود إلى «استخرج النصّ»، وغيرهما بلا نصّ
  const MAX_TEXT = 2_000_000;
  app.put('/api/docs/:id/text', auth, express.json({ limit: '4mb' }), withDoc(async (doc, req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.slice(0, MAX_TEXT) : null;
    if (text === null) return res.status(400).json({ error: 'نصّ غير صالح' });
    if (['working', 'ocr'].includes(doc.text?.status)) return res.status(409).json({ error: 'الاستخراج جارٍ', code: 'busy' });
    await store.write(req.userKey, textName(req.params.id), { text });
    const next = await setText(req.userKey, req.params.id, { status: 'done', method: doc.text?.method === 'ocr' ? 'ocr' : 'free', edited: true, chars: text.length });
    res.json({ ...next, text });
  }));

  app.delete('/api/docs/:id/text', auth, withDoc(async (doc, req, res) => {
    if (['working', 'ocr'].includes(doc.text?.status)) return res.status(409).json({ error: 'الاستخراج جارٍ', code: 'busy' });
    await store.remove(req.userKey, textName(req.params.id));
    const status = canOcr(doc.mime) ? 'ocr-ready' : 'none';
    const next = await setText(req.userKey, req.params.id, { status, method: undefined, edited: undefined, chars: 0, usage: undefined, cost: undefined, failed: undefined, estimate: undefined, error: undefined });
    res.json({ ...next, text: '' });
  }));

  // صورة أو PDF مصوّر: التقدير أوّلاً (countTokens مجّاني)، ثم «وافق» يشغّل القراءة في الخلفية.
  // «أعد الاستخراج» يمرّ من هنا أيضاً: PDF أو صورة يُقرأ من جديد ولو كان له نصّ (ملاحظة التجربة 8)
  app.post('/api/docs/:id/text/estimate', auth, ocrAllowed, withDoc(async (doc, req, res) => {
    if (!booksKey) return res.status(503).json({ error: 'لا مفتاح Gemini للكتب', code: 'ocr-off' });
    if (!canOcr(doc.mime) || !['ocr-ready', 'confirm', 'error', 'done'].includes(doc.text?.status)) return res.status(409).json({ error: 'لا يلزم', code: 'no-ocr' });
    try {
      const cfg = await settings.read();
      const buf = await readFile(req.userKey, req.params.id);
      const est = await estimateText({ buf, mime: doc.mime, pages: doc.text.pages || 1, apiKey: booksKey, model: cfg.model, fetchImpl });
      const estimate = { ...est, model: cfg.model, cost: [costOf({ input: est.input, output: est.output[0] }, cfg), costOf({ input: est.input, output: est.output[1] }, cfg)] };
      await setText(req.userKey, req.params.id, { status: 'confirm', estimate });
      res.json({ ...doc.text, status: 'confirm', estimate });
    } catch (e) {
      console.error('docs estimate:', e.message);
      // ليس 502: Cloudflare يستبدل صفحة 502 بصفحته بلا CORS، فيظنّ التطبيق أن لا إنترنت
      res.status(e.status === 429 ? 429 : 500).json({ error: 'تعذّر التقدير', code: ocrErrorCode(e) });
    }
  }));

  app.post('/api/docs/:id/text/run', auth, ocrAllowed, withDoc(async (doc, req, res) => {
    if (!booksKey) return res.status(503).json({ error: 'لا مفتاح Gemini للكتب', code: 'ocr-off' });
    if (doc.text?.status !== 'confirm' || !doc.text.estimate) return res.status(409).json({ error: 'قدّر التكلفة أولاً', code: 'no-estimate' });
    const key = req.userKey;
    const id = req.params.id;
    await setText(key, id, { status: 'ocr', done: 0 });
    res.json({ ...doc.text, status: 'ocr', done: 0 });
    (async () => {
      try {
        const cfg = await settings.read();
        const buf = await readFile(key, id);
        const r = await ocrText({ buf, mime: doc.mime, pages: doc.text.pages || 1, apiKey: booksKey, model: cfg.model, fetchImpl, onProgress: (done) => setText(key, id, { done }) });
        await store.write(key, textName(id), { text: r.text });
        await setText(key, id, { status: 'done', method: 'ocr', edited: undefined, chars: r.text.length, usage: r.usage, cost: costOf(r.usage, cfg), failed: r.failed, model: cfg.model });
      } catch (e) {
        console.error('docs ocr:', e.message);
        await setText(key, id, { status: 'error', error: ocrErrorCode(e) });
      }
    })();
  }));

  app.put('/api/docs-folders', auth, async (req, res) => {
    const list = Array.isArray(req.body?.folders) ? req.body.folders : null;
    if (!list) return res.status(400).json({ error: 'قائمة غير صالحة' });
    const folders = [...new Set(list.map((f) => clip(f, 60)).filter(Boolean))].slice(0, MAX_FOLDERS);
    await update(req.userKey, (ix) => {
      ix.folders = folders;
      for (const d of Object.values(ix.docs)) if (d.folder && !folders.includes(d.folder)) d.folder = '';
    });
    res.json({ folders });
  });

  // المساعد (agent/tools.js): قائمة الوثائق ونصّ واحدة — للمالك ومع مفتاح «وثائقي»
  return {
    usedBytes: docsBytes,
    async list(key) { return readIndex(key); },
    async text(key, id) { return ID_RE.test(id) ? (await store.read(key, textName(id), {})).text || '' : ''; },
  };
}
