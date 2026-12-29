import fs from 'node:fs';
import path from 'node:path';
import { searchLibrary, groupedResults, listBooks, getPassage, nextPassages } from './library/search.js';
import { rescue } from './library/rescue.js';
import { SECTIONS } from './library/sources.js';
import { createLru } from './library/cache.js';
import { createLimiter } from './rateLimit.js';
import { visibleBookIds, isPrivatePassage, privateBookIds } from './library/privacy.js';
import { bookContents } from './library/contents.js';
import { pageRanges, passageAtPage } from './library/pages.js';

// مكتبة الكتب الشيعية (OpenITI): قاعدة SQLite للقراءة فقط على الخادم.
// تُبنى بـ `node library/build.js` وتُرفع بجانب البيانات؛ إن غابت أجابت المسارات 503
// ولا يتأثّر باقي الخادم. node:sqlite يُحمَّل عند أول طلب فلا يمنع تشغيل الخادم على Node قديم.
const MAX_Q = 200;
const toInt = (v, def, min, max) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

// base وsections: «ملازم السيد حسين» تستعمل المسارات نفسها بقاعدة وإذن غير المكتبة (app.js).
export function registerLibraryRoutes(app, { base = '/api/library', sections = SECTIONS, requireAccount, dataDir, libraryFile, searchLimit = { windowMs: 60 * 1000, max: 30 }, slowMs = 300 }) {
  const file = libraryFile || path.join(dataDir, 'library', 'library.db');
  let db = null;

  async function open() {
    if (db) return db;
    if (!fs.existsSync(file)) return null;
    const { DatabaseSync } = await import('node:sqlite');
    db = new DatabaseSync(file, { readOnly: true });
    return db;
  }

  // يفتح القاعدة أو يجيب 503 ثم يشغّل المعالج
  const withDb = (handler) => async (req, res) => {
    let conn;
    try { conn = await open(); } catch (e) {
      console.error('library: لا يمكن فتح القاعدة —', e.message);
      return res.status(503).json({ error: 'المكتبة غير متوفرة' });
    }
    if (!conn) return res.status(503).json({ error: 'المكتبة غير متوفرة' });
    try { await handler(conn, req, res); } catch (e) {
      console.error('library:', e.message);
      res.status(500).json({ error: 'تعذّر البحث' });
    }
  };

  // الردّ يحمل ETag (من Express) ويُعاد التحقّق منه في كل مرة: ما لم يتغيّر يعود 304 بلا جسم.
  // لا max-age: بعد إعادة بناء المكتبة تتغيّر أرقام المقاطع، فالنسخة المحفوظة قد تشير إلى نصّ آخر.
  const revalidate = (res) => res.set('Cache-Control', 'private, no-cache');

  // قائمة الكتب وأعدادها لا تتغيّر إلا بإعادة بناء القاعدة (ثم إعادة تشغيل الخادم): تُحسب مرة واحدة
  // نسختان: المالك يرى الكتب الخاصّة (library/privacy.js)، والبقيّة لا
  const books = {};
  app.get(`${base}/books`, requireAccount, withDb((conn, req, res) => {
    const who = req.seesPrivate ? 'all' : 'public';
    if (!books[who]) {
      const hidden = req.seesPrivate ? new Set() : privateBookIds(conn).ids;
      books[who] = { books: listBooks(conn).filter((b) => !hidden.has(Number(b.id))), sections };
    }
    revalidate(res).json(books[who]);
  }));

  // كتب البحث بعد إخفاء الخاصّة عن غير المالك؛ null = لا كتاب يُبحث فيه
  const scoped = (conn, req, p) => {
    const bookIds = visibleBookIds(conn, p.bookIds, req.seesPrivate);
    return bookIds ? { ...p, bookIds } : null;
  };

  const lru = createLru();
  const cached = (kind, p, run) => {
    const key = JSON.stringify([kind, p]);
    let v = lru.get(key);
    if (v === undefined) lru.set(key, (v = timed(kind, p, run)));
    return v;
  };

  // البحث البطيء يُكتب في سجلّ الخادم (pm2 logs) ليُعرف أيّ كلمة تُثقله. بلا حساب ولا عنوان.
  const timed = (kind, p, run) => {
    const start = performance.now();
    const v = run();
    const ms = Math.round(performance.now() - start);
    if (ms >= slowMs) console.warn(`library: بحث بطيء ${ms}ms ${kind} «${p.q.slice(0, 40)}» كتب=${p.bookIds.length || 'الكل'}${p.exact ? ' عبارة' : ''}`);
    return v;
  };

  // books=1,2,3 (أو book=1 القديم)، exact=1 للعبارة كما هي، order=book لترتيب الكتاب
  const params = (req) => ({
    q: String(req.query.q ?? '').slice(0, MAX_Q),
    bookIds: String(req.query.books ?? req.query.book ?? '').split(',').map((v) => toInt(v, 0, 0, 1e9)).filter(Boolean).slice(0, 50),
    exact: req.query.exact === '1',
    order: req.query.order === 'book' ? 'book' : 'rank',
    loose: req.query.loose === '1',
  });

  // البحث أثقل ما في المكتبة («قال» عشرات الآلاف من المطابقات): حدّ لكل حساب في الدقيقة.
  // النصّ الواحد (passage) خفيف فلا يُحدّ. الردّ 429 يسجّله سجلّ الأمان.
  const searches = createLimiter(searchLimit);
  const throttle = (req, res, next) => {
    if (searches.blocked(req.userKey)) return res.status(429).json({ error: 'بحث كثير، انتظر دقيقة', code: 'rate-limited' });
    searches.hit(req.userKey);
    next();
  };

  app.get(`${base}/search`, requireAccount, throttle, withDb((conn, req, res) => {
    const asked = { ...params(req), limit: toInt(req.query.limit, 20, 1, 50), offset: toInt(req.query.offset, 0, 0, 10000), after: toInt(req.query.after, 0, 0, 1e9) };
    const p = scoped(conn, req, asked);
    if (!p) return res.json({ results: [], limit: asked.limit, offset: asked.offset });
    res.json(cached('search', p, () => ({ results: searchLibrary(conn, p.q, p), limit: p.limit, offset: p.offset })));
  }));

  // النتائج مجمّعة حسب الكتاب، مع عدد النتائج في كل كتاب (للوحة الكتب)
  app.get(`${base}/grouped`, requireAccount, throttle, withDb((conn, req, res) => {
    const p = scoped(conn, req, params(req));
    if (!p) return res.json({ groups: [], counts: {} });
    const hidden = req.seesPrivate ? null : privateBookIds(conn).ids;
    // counts تُحسب لكل الكتب: يُحذف منها الخاصّ كي لا يظهر رقمه لغير المالك
    res.json(cached(hidden?.size ? 'grouped-user' : 'grouped', p, () => {
      const r = groupedResults(conn, p.q, p);
      // بلا نتائج: «هل تقصد؟» أو «اعرض الأقرب». العبارة كما هي لا يُقترح غيرها
      if (!r.groups.length && !p.exact && !p.loose) Object.assign(r, { hint: rescue(conn, p.q, p.bookIds) });
      if (!hidden?.size) return r;
      return { ...r, counts: Object.fromEntries(Object.entries(r.counts).filter(([id]) => !hidden.has(Number(id)))) };
    }));
  }));

  app.get(`${base}/passage/:id`, requireAccount, withDb((conn, req, res) => {
    const id = toInt(req.params.id, 0, 0, 1e9);
    const passage = !req.seesPrivate && isPrivatePassage(conn, id) ? null : getPassage(conn, id);
    if (!passage) return res.status(404).json({ error: 'غير موجود' });
    revalidate(res).json(passage);
  }));

  // الصفحات التالية معاً (readAhead في التطبيق): في الكتاب نفسه، فالخاصّ مخفيّ كلّه أو ظاهر كلّه
  app.get(`${base}/passage/:id/next`, requireAccount, withDb((conn, req, res) => {
    const id = toInt(req.params.id, 0, 0, 1e9);
    const passages = !req.seesPrivate && isPrivatePassage(conn, id) ? null : nextPassages(conn, id, toInt(req.query.count, 10, 1, 20));
    if (!passages) return res.status(404).json({ error: 'غير موجود' });
    revalidate(res).json({ passages });
  }));

  // «اقرأ من البداية»: أوّل مقطع والأبواب. الكتاب الخاصّ لا يُعرف لغيره
  app.get(`${base}/book/:id/contents`, requireAccount, withDb((conn, req, res) => {
    const id = toInt(req.params.id, 0, 0, 1e9);
    const hidden = !req.seesPrivate && privateBookIds(conn).ids.has(id);
    const r = hidden ? null : bookContents(conn, id);
    if (!r) return res.status(404).json({ error: 'غير موجود' });
    revalidate(res).json(r);
  }));

  // «اذهب إلى صفحة»: مدى الصفحات في كلّ مجلد، ثم المقطع الذي فيه الصفحة المطلوبة
  app.get(`${base}/book/:id/pages`, requireAccount, withDb((conn, req, res) => {
    const id = toInt(req.params.id, 0, 0, 1e9);
    const vols = !req.seesPrivate && privateBookIds(conn).ids.has(id) ? [] : pageRanges(conn, id);
    if (!vols.length) return res.status(404).json({ error: 'غير موجود' });
    revalidate(res).json({ vols });
  }));

  app.get(`${base}/book/:id/at`, requireAccount, withDb((conn, req, res) => {
    const id = toInt(req.params.id, 0, 0, 1e9);
    const hidden = !req.seesPrivate && privateBookIds(conn).ids.has(id);
    const r = hidden ? null : passageAtPage(conn, id, toInt(req.query.vol, 0, 0, 10000), toInt(req.query.page, 1, 0, 1e6));
    if (!r) return res.status(404).json({ error: 'غير موجود' });
    revalidate(res).json(r);
  }));

  // بعد كتابة من الهاتف (library/writer.js): القاعدة استُبدلت، فيُغلق الاتصال القديم وتُفرغ الذاكرة
  function reload() {
    try { db?.close(); } catch { /* مغلق */ }
    db = null;
    for (const k of Object.keys(books)) delete books[k];
    lru.clear();
  }

  // المساعد (agentRoutes.js) يبحث في القاعدة نفسها
  return { open, reload, file };
}
