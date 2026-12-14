import { createAgentStore } from './agent/agentStore.js';
import { loadQuran } from './agent/quranIndex.js';
import { runWithModel, AUTO } from './agent/agentLoop.js';
import { workingModels } from './agent/workingModels.js';
import { DATA_SECTIONS, sectionsWith } from './agent/myData.js';
import { CONTENT_SECTIONS, contentWith } from './agent/content.js';
import { createLimiter } from './rateLimit.js';

// «المساعد»: سؤال بالصوت أو الكتابة → Gemini مع أدوات القرآن والمكتبة على هذا الخادم.
// المفتاح (GEMINI_API_KEY أو GEMINI_API_KEY_FILE) في الخادم وحده؛ بدونه يجيب 503 agent-off.
// لمن فتحه له المشرف (agent)، بحدّ يومي يضبطه المالك، والمالك بلا حدّ.
const MAX_QUESTION = 500;
const MAX_HISTORY = 8;
const MODEL_ID = /^gemini-[\w.-]{1,60}$/;
const THINKING = ['', 'minimal', 'low', 'medium', 'high'];
// يُقرأ مرة واحدة لكل سؤال مهما طلبته الأدوات
const memo = (fn) => { let p; return () => (p ??= fn()); };

export function registerAgentRoutes(app, { requireAccount, accounts, store: userStore, dataDir, apiKey, openLibrary, docs, fetchImpl, tafsirFetch, perMinute = { windowMs: 60 * 1000, max: 6 } }) {
  const store = createAgentStore(dataDir);
  let quran = null;
  const burst = createLimiter(perMinute);

  const allowedFor = async (req) => {
    if (req.isAdmin) return { agent: true, library: true, virtues: true, qummi: true };
    const p = await accounts.permissionsOf(req.email);
    return { agent: p.agent, library: p.library, virtues: p.virtues, qummi: p.qummi };
  };
  const requireAdmin = (req, res, next) => (req.isAdmin ? next() : res.status(403).json({ error: 'للمشرف فقط' }));

  app.post('/api/agent/ask', requireAccount, async (req, res) => {
    const allowed = await allowedFor(req);
    if (!allowed.agent) return res.status(403).json({ error: 'المساعد غير مفعّل لهذا الحساب', code: 'agent-locked' });
    if (!apiKey) return res.status(503).json({ error: 'المساعد غير مفعّل على الخادم', code: 'agent-off' });
    const question = String(req.body?.question ?? '').trim().slice(0, MAX_QUESTION);
    if (!question) return res.status(400).json({ error: 'سؤال فارغ' });
    const history = (Array.isArray(req.body?.history) ? req.body.history : []).slice(-MAX_HISTORY)
      .filter((h) => h && typeof h.text === 'string' && h.text.trim())
      .map((h) => ({ role: h.role === 'model' ? 'model' : 'user', text: h.text.slice(0, 2000) }));

    if (burst.blocked(req.userKey)) return res.status(429).json({ error: 'أسئلة كثيرة، انتظر دقيقة', code: 'rate-limited' });
    const settings = await store.settings();
    const used = await store.usedToday(req.email);
    if (!req.isAdmin && settings.dailyLimit > 0 && used >= settings.dailyLimit) {
      return res.status(429).json({ error: 'انتهت أسئلة اليوم', code: 'daily-limit', limit: settings.dailyLimit });
    }
    burst.hit(req.userKey);

    quran ??= loadQuran();
    // ⏹️ في التطبيق يُغلق الطلب: نوقف أسئلة Gemini الباقية فلا يُصرف ما لا يُعرض
    const stop = new AbortController();
    res.on('close', () => { if (!res.writableEnded) stop.abort(); });
    const ctx = { usage: { input: 0, output: 0 } };
    const content = Object.fromEntries(contentWith(settings.contentSections).map((x) => [x.id, x.on]));
    try {
      const out = await runWithModel({
        signal: stop.signal,
        apiKey, model: settings.model, thinkingLevel: settings.thinkingLevel, question, history, fetchImpl,
        // بيانات الحساب نفسه بالأقسام التي فتحها المالك: للمالك وحده الآن (agent/myData.js)
        ctx: Object.assign(ctx, {
          // كل محتوى: مفتاح ⚙ (content) وإذن الحساب معاً. فقهيات ووثائقي للمالك وحده
          quran: content.quran ? quran : null,
          library: content.library && allowed.library, openLibrary, mine: req.isAdmin,
          tafsir: content.tafsir, canQummi: allowed.qummi, tafsirFetch,
          virtues: content.virtues && allowed.virtues, amulets: content.amulets && allowed.virtues,
          fiqh: content.fiqh && req.isAdmin,
          docs: content.docs && req.isAdmin && docs ? { list: () => docs.list(req.userKey), text: (id) => docs.text(req.userKey, id) } : null,
          sections: Object.fromEntries(sectionsWith(settings.dataSections).map((x) => [x.id, x.on])),
          readMine: memo(async () => ({
            khitma: await userStore.read(req.userKey, 'khitma.json', { list: [] }),
            state: await userStore.read(req.userKey, 'state.json', { state: null }),
            files: { hifz: await userStore.read(req.userKey, 'hifz-files.json', {}), ijaza: await userStore.read(req.userKey, 'ijaza-files.json', {}) },
          })),
        }),
      });
      // ctx.usage لا out.usage: يشمل محاولة «تلقائي» الأولى إن فشلت
      await store.record(req.email, ctx.usage);
      const left = req.isAdmin || !settings.dailyLimit ? null : Math.max(0, settings.dailyLimit - used - 1);
      res.json({ answer: out.answer, verses: out.verses, passages: out.passages, model: out.model, left });
    } catch (e) {
      if (stop.signal.aborted) {
        // أوقفه المستخدم: ما صُرف حتى الإيقاف يُحتسب، ولا ردّ (الاتصال مغلق)
        if (ctx.usage.input || ctx.usage.output) await store.record(req.email, ctx.usage);
        return;
      }
      console.error('agent:', e.message);
      // Google يحسب ما صُرف قبل الخطأ أيضاً
      if (ctx.usage.input || ctx.usage.output) await store.record(req.email, ctx.usage);
      const busy = e.status === 429 || e.status === 503;
      res.status(busy ? 503 : 500).json({ error: busy ? 'الخدمة مشغولة، حاول بعد قليل' : 'تعذّر الجواب', code: busy ? 'agent-busy' : 'agent-error' });
    }
  });

  // صفحة إعدادات المالك: النموذج، الحدّ اليومي، النماذج المتاحة، واستهلاك الشهر
  app.get('/api/agent/settings', requireAccount, requireAdmin, async (req, res) => {
    let models = [];
    if (apiKey) {
      try { models = await workingModels({ apiKey, fetchImpl }); } catch (e) { console.error('agent models:', e.message); }
    }
    const settings = await store.settings();
    res.json({ settings, sections: sectionsWith(settings.dataSections), content: contentWith(settings.contentSections), models, auto: AUTO, usage: await store.usage(), keySet: Boolean(apiKey) });
  });

  app.put('/api/agent/settings', requireAccount, requireAdmin, async (req, res) => {
    const { model, dailyLimit, dataSections, contentSections, thinkingLevel } = req.body || {};
    const next = {};
    if (model !== undefined) {
      if (typeof model !== 'string' || (model !== AUTO.id && !MODEL_ID.test(model))) return res.status(400).json({ error: 'نموذج غير صالح' });
      next.model = model;
    }
    if (dailyLimit !== undefined) {
      if (!Number.isInteger(dailyLimit) || dailyLimit < 0 || dailyLimit > 500) return res.status(400).json({ error: 'حدّ غير صالح' });
      next.dailyLimit = dailyLimit;
    }
    if (thinkingLevel !== undefined) {
      if (!THINKING.includes(thinkingLevel)) return res.status(400).json({ error: 'مستوى تفكير غير صالح' });
      next.thinkingLevel = thinkingLevel;
    }
    if (dataSections !== undefined) {
      const ids = new Set(DATA_SECTIONS.map((x) => x.id));
      const entries = dataSections && typeof dataSections === 'object' ? Object.entries(dataSections) : null;
      if (!entries || entries.some(([k, v]) => !ids.has(k) || typeof v !== 'boolean')) return res.status(400).json({ error: 'أقسام غير صالحة' });
      next.dataSections = { ...(await store.settings()).dataSections, ...dataSections };
    }
    if (contentSections !== undefined) {
      const ids = new Set(CONTENT_SECTIONS.map((x) => x.id));
      const entries = contentSections && typeof contentSections === 'object' ? Object.entries(contentSections) : null;
      if (!entries || entries.some(([k, v]) => !ids.has(k) || typeof v !== 'boolean')) return res.status(400).json({ error: 'أقسام غير صالحة' });
      next.contentSections = { ...(await store.settings()).contentSections, ...contentSections };
    }
    const settings = await store.saveSettings(next);
    res.json({ settings, sections: sectionsWith(settings.dataSections), content: contentWith(settings.contentSections) });
  });
}
