import fs from 'node:fs/promises';
import path from 'node:path';
import { getPassage } from './library/search.js';
import { isPrivatePassage } from './library/privacy.js';
import { VOICES, splitChunks, cacheKey, prompt, createVoiceCache } from './library/voice.js';
import { generateSpeech, listSpeechModels, billedTokens } from './agent/gemini.js';
import { createLimiter } from './rateLimit.js';

// «استمع» في المكتبة (2026-12-14): صوت Gemini بمفتاح الكتب، لمن فتح له المالك `libraryVoice` (والمالك دائماً).
// كل قطعة تُولَّد مرّة واحدة لكل صوت وتُحفظ؛ الاستهلاك يُكتب لكل حساب في الشهر (voice-usage-YYYY-MM.json).
const MODEL_TTL = 24 * 60 * 60 * 1000;

export function registerLibraryVoiceRoutes(app, { base = '/api/library', requireAccount, accounts, dataDir, library, booksKey, fetchImpl, limit = { windowMs: 60 * 1000, max: 20 } }) {
  const voiceDir = path.join(dataDir, 'library', 'voice');
  const cache = createVoiceCache(voiceDir);
  const fresh = createLimiter(limit);
  const inFlight = new Map();
  let model = { id: process.env.LIBRARY_TTS_MODEL || '', at: 0 };

  async function checkVoice(req, res, next) {
    if (req.isAdmin || (await accounts.permissionsOf(req.email)).libraryVoice) return next();
    res.status(403).json({ error: 'الاستماع غير مفعّل لهذا الحساب', code: 'voice-off' });
  }
  const auth = [...requireAccount, checkVoice];

  async function passageText(req, res) {
    const conn = await library.open();
    if (!conn) { res.status(503).json({ error: 'المكتبة غير متوفرة' }); return null; }
    const id = Number.parseInt(req.params.id, 10) || 0;
    const p = !req.seesPrivate && isPrivatePassage(conn, id) ? null : getPassage(conn, id);
    if (!p) { res.status(404).json({ error: 'غير موجود' }); return null; }
    return p.text;
  }

  // نموذج الصوت: من البيئة، وإلا أوّل نموذج tts «flash» يعرفه المفتاح (يُسأل Google مرّة في اليوم)
  async function speechModel() {
    if (process.env.LIBRARY_TTS_MODEL) return process.env.LIBRARY_TTS_MODEL;
    if (model.id && Date.now() - model.at < MODEL_TTL) return model.id;
    const all = await listSpeechModels({ apiKey: booksKey, fetchImpl });
    const id = all.find((n) => /flash/i.test(n)) || all[0];
    if (!id) throw Object.assign(new Error('no tts model'), { status: 503 });
    model = { id, at: Date.now() };
    return id;
  }

  async function recordUsage(email, usage) {
    const d = new Date();
    const file = path.join(dataDir, 'library', `voice-usage-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.json`);
    let all = {};
    try { all = JSON.parse(await fs.readFile(file, 'utf8')); } catch { /* أوّل الشهر */ }
    const b = billedTokens(usage);
    const cur = all[email] || { chunks: 0, input: 0, output: 0 };
    all[email] = { chunks: cur.chunks + 1, input: cur.input + b.input, output: cur.output + b.output };
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file + '.tmp', JSON.stringify(all));
    await fs.rename(file + '.tmp', file);
  }

  const piecesOf = (req, text) => splitChunks(text, { quick: req.query.split === '2' });

  // القطع كما تُعرض وتُقرأ
  app.get(`${base}/voice/:id`, auth, async (req, res) => {
    const text = await passageText(req, res);
    if (text == null) return;
    res.set('Cache-Control', 'private, no-cache').json({ chunks: piecesOf(req, text), voices: VOICES, ready: Boolean(booksKey) });
  });

  app.get(`${base}/voice/:id/:n`, auth, async (req, res) => {
    if (!booksKey) return res.status(503).json({ error: 'الصوت غير مفعّل على الخادم', code: 'voice-unavailable' });
    const voice = VOICES.includes(req.query.voice) ? req.query.voice : VOICES[0];
    const text = await passageText(req, res);
    if (text == null) return;
    const chunk = piecesOf(req, text)[Number.parseInt(req.params.n, 10)];
    if (chunk === undefined) return res.status(404).json({ error: 'غير موجود' });
    const key = cacheKey(voice, chunk);
    try {
      let hit = await cache.find(key);
      if (!hit) {
        // قطعة جديدة تكلّف: حدّ في الدقيقة لكل حساب، وطلبان للقطعة نفسها يشتركان في توليد واحد
        if (!inFlight.has(key)) {
          if (fresh.blocked(req.userKey)) return res.status(429).json({ error: 'استماع كثير، انتظر دقيقة', code: 'rate-limited' });
          fresh.hit(req.userKey);
          inFlight.set(key, (async () => {
            const r = await generateSpeech({ apiKey: booksKey, model: await speechModel(), text: prompt(chunk), voice, fetchImpl });
            await recordUsage(req.email, r.usage).catch((e) => console.error('library voice usage:', e.message));
            return cache.save(key, r.pcm, r.rate);
          })().finally(() => inFlight.delete(key)));
        }
        hit = await inFlight.get(key);
      }
      // الصوت لا يتغيّر لقطعة بعينها: يُحفظ على الجهاز
      res.set('Cache-Control', 'private, max-age=31536000, immutable').type(hit.type).sendFile(hit.file);
    } catch (e) {
      console.error('library voice:', e.message);
      res.status(e.status === 429 ? 429 : 502).json({ error: 'تعذّر تجهيز الصوت', code: e.status === 429 ? 'rate-limited' : 'voice-failed' });
    }
  });
}
