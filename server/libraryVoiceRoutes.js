import fs from 'node:fs/promises';
import path from 'node:path';
import { getPassage } from './library/search.js';
import { isPrivatePassage } from './library/privacy.js';
import { VOICES, splitChunks, cacheKey, speakable, STYLE, createVoiceCache } from './library/voice.js';
import { createLiveVoice } from './library/voiceStream.js';
import { generateSpeech, streamSpeech, listSpeechModels, billedTokens } from './agent/gemini.js';
import { createLimiter } from './rateLimit.js';

// «استمع» في المكتبة (2026-12-14): صوت Gemini بمفتاح الكتب، لمن فتح له المالك `libraryVoice` (والمالك دائماً).
// كل قطعة تُولَّد مرّة واحدة لكل صوت وتُحفظ؛ الاستهلاك يُكتب لكل حساب في الشهر (voice-usage-YYYY-MM.json).
const MODEL_TTL = 24 * 60 * 60 * 1000;

export function registerLibraryVoiceRoutes(app, { base = '/api/library', requireAccount, accounts, dataDir, library, booksKey, fetchImpl, limit = { windowMs: 60 * 1000, max: 20 } }) {
  const voiceDir = path.join(dataDir, 'library', 'voice');
  const cache = createVoiceCache(voiceDir);
  const live = createLiveVoice(voiceDir);
  let canLive = true;            // بلا ffmpeg على الخادم: القطعة كاملة كما كانت
  const cutBefore = new Set();   // قطع انقطع بثّها في وسطها: تُطلب بعدها كاملة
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

  // الصوت وهو يُولَّد؛ ونموذج لا يعرف ذلك (أو رفض قبل أوّل صوت) يُسأل عن القطعة كاملة. الزمن في السجلّ، بلا النصّ
  async function* speak(email, key, chunk, voice) {
    const began = Date.now();
    const ask = { apiKey: booksKey, model: await speechModel(), style: STYLE, text: speakable(chunk), voice, fetchImpl };
    const count = (usage) => recordUsage(email, usage).catch((e) => console.error('library voice usage:', e.message));
    let first = 0;
    let how = 'stream';
    try {
      if (cutBefore.has(key)) throw new Error('cut before');
      for await (const audio of streamSpeech({ ...ask, onUsage: count })) { first ||= Date.now() - began; yield audio; }
    } catch (e) {
      if (first) cutBefore.add(key);
      if (first || e.status === 429) throw e;
      how = `whole (${e.message.slice(0, 80)})`;
      const r = await generateSpeech(ask);
      await count(r.usage);
      first = Date.now() - began;
      yield r;
    }
    console.log(`library voice: ${ask.model} ${how} — ${ask.text.length} letters, first sound ${first} ms, all ${Date.now() - began} ms`);
  }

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
        const wantsLive = canLive && req.query.live === '1';
        if (!inFlight.has(key) && !live.running.has(key)) {
          if (fresh.blocked(req.userKey)) return res.status(429).json({ error: 'استماع كثير، انتظر دقيقة', code: 'rate-limited' });
          fresh.hit(req.userKey);
          if (wantsLive) live.start(key, () => speak(req.email, key, chunk, voice));
        }
        let now = live.running.get(key);
        if (now && wantsLive) {
          try { await live.send(now, res); return; } catch (e) {
            if (e.code !== 'ENOENT') throw e;
            canLive = false;
            now = null;
          }
        }
        if (now) await now.whole;
        else if (!inFlight.has(key)) {
          inFlight.set(key, (async () => {
            const r = await generateSpeech({ apiKey: booksKey, model: await speechModel(), style: STYLE, text: speakable(chunk), voice, fetchImpl });
            await recordUsage(req.email, r.usage).catch((e) => console.error('library voice usage:', e.message));
            return cache.save(key, r.pcm, r.rate);
          })().finally(() => inFlight.delete(key)));
        }
        hit = now ? await cache.find(key) : await inFlight.get(key);
      }
      // الصوت لا يتغيّر لقطعة بعينها: يُحفظ على الجهاز
      res.set('Cache-Control', 'private, max-age=31536000, immutable').type(hit.type).sendFile(hit.file);
    } catch (e) {
      console.error('library voice:', e.message);
      if (res.headersSent) { res.destroy(); return; }
      // لا 502: يستبدلها Cloudflare بصفحته
      res.status(e.status === 429 ? 429 : 500).json({ error: 'تعذّر تجهيز الصوت', code: e.status === 429 ? 'rate-limited' : 'voice-failed' });
    }
  });
}
