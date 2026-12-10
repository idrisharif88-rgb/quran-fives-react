import { createAgentStore } from './agent/agentStore.js';
import { loadQuran } from './agent/quranIndex.js';
import { runAgent } from './agent/agentLoop.js';
import { listModels } from './agent/gemini.js';
import { createLimiter } from './rateLimit.js';

// «المساعد»: سؤال بالصوت أو الكتابة → Gemini مع أدوات القرآن والمكتبة على هذا الخادم.
// المفتاح (GEMINI_API_KEY أو GEMINI_API_KEY_FILE) في الخادم وحده؛ بدونه يجيب 503 agent-off.
// لمن فتحه له المشرف (agent)، بحدّ يومي يضبطه المالك، والمالك بلا حدّ.
const MAX_QUESTION = 500;
const MAX_HISTORY = 8;
const MODEL_ID = /^gemini-[\w.-]{1,60}$/;

export function registerAgentRoutes(app, { requireAccount, accounts, store: userStore, dataDir, apiKey, openLibrary, fetchImpl, perMinute = { windowMs: 60 * 1000, max: 6 } }) {
  const store = createAgentStore(dataDir);
  let quran = null;
  const burst = createLimiter(perMinute);

  const allowedFor = async (req) => {
    if (req.isAdmin) return { agent: true, library: true };
    const p = await accounts.permissionsOf(req.email);
    return { agent: p.agent, library: p.library };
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
    try {
      const out = await runAgent({
        apiKey, model: settings.model, question, history, fetchImpl,
        // سجلّات الحساب نفسه: للمالك وحده الآن (agent/myRecords.js)
        ctx: {
          quran, library: allowed.library, openLibrary, mine: req.isAdmin,
          readMine: async () => ({ khitma: await userStore.read(req.userKey, 'khitma.json', { list: [] }), state: await userStore.read(req.userKey, 'state.json', { state: null }) }),
        },
      });
      await store.record(req.email, out.usage);
      const left = req.isAdmin || !settings.dailyLimit ? null : Math.max(0, settings.dailyLimit - used - 1);
      res.json({ answer: out.answer, verses: out.verses, passages: out.passages, model: settings.model, left });
    } catch (e) {
      console.error('agent:', e.message);
      const busy = e.status === 429 || e.status === 503;
      res.status(busy ? 503 : 502).json({ error: busy ? 'الخدمة مشغولة، حاول بعد قليل' : 'تعذّر الجواب', code: busy ? 'agent-busy' : 'agent-error' });
    }
  });

  // صفحة إعدادات المالك: النموذج، الحدّ اليومي، النماذج المتاحة، واستهلاك الشهر
  app.get('/api/agent/settings', requireAccount, requireAdmin, async (req, res) => {
    let models = [];
    if (apiKey) {
      try { models = await listModels({ apiKey, fetchImpl }); } catch (e) { console.error('agent models:', e.message); }
    }
    res.json({ settings: await store.settings(), models, usage: await store.usage(), keySet: Boolean(apiKey) });
  });

  app.put('/api/agent/settings', requireAccount, requireAdmin, async (req, res) => {
    const { model, dailyLimit } = req.body || {};
    const next = {};
    if (model !== undefined) {
      if (typeof model !== 'string' || !MODEL_ID.test(model)) return res.status(400).json({ error: 'نموذج غير صالح' });
      next.model = model;
    }
    if (dailyLimit !== undefined) {
      if (!Number.isInteger(dailyLimit) || dailyLimit < 0 || dailyLimit > 500) return res.status(400).json({ error: 'حدّ غير صالح' });
      next.dailyLimit = dailyLimit;
    }
    res.json({ settings: await store.saveSettings(next) });
  });
}
