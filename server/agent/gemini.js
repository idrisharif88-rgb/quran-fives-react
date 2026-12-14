// طلبات Gemini (generateContent) بلا مكتبة إضافية. المفتاح من الخادم وحده، لا يصل إلى التطبيق.
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TIMEOUT_MS = 60_000;

// signal: إيقاف من المستخدم (الطلب أُغلق) — يُضمّ إلى مهلة الطلب
async function call(url, apiKey, init = {}, fetchImpl = fetch, signal, timeoutMs = TIMEOUT_MS) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const res = await fetchImpl(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`gemini ${res.status}: ${body?.error?.message || 'error'}`);
    err.status = res.status;
    throw err;
  }
  return body;
}

// محتوى ردّ النموذج يُعاد كما هو في الطلب التالي: يحمل thoughtSignature لكل استدعاء أداة
// thinkingLevel: minimal | low | medium | high — فارغ = افتراضي النموذج. التفكير يُحسب رموز إخراج.
export async function generate({ apiKey, model, system, contents, tools, thinkingLevel, fetchImpl, signal }) {
  const body = await call(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, apiKey, {
    method: 'POST',
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      tools: tools.length ? [{ functionDeclarations: tools }] : undefined,
      generationConfig: thinkingLevel ? { thinkingConfig: { thinkingLevel } } : undefined,
    }),
  }, fetchImpl, signal);
  const content = body.candidates?.[0]?.content || { role: 'model', parts: [] };
  return { content, usage: body.usageMetadata || {}, finish: body.candidates?.[0]?.finishReason };
}

// نماذج Gemini التي تقبل generateContent، لقائمة المالك
export async function listModels({ apiKey, fetchImpl }) {
  const body = await call(`${BASE}/models?pageSize=200`, apiKey, {}, fetchImpl);
  return (body.models || [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent') && /^models\/gemini-/.test(m.name))
    .map((m) => ({ id: m.name.replace(/^models\//, ''), name: m.displayName || m.name }));
}

// طلب بأجزاء حرّة (ملف PDF + نصّ) بلا أدوات — لتحويل الكتب المصوّرة (library/ocr.js). مهلة أطول.
export async function generateParts({ apiKey, model, system, parts, thinkingLevel, maxOutputTokens, fetchImpl, signal, timeoutMs = 5 * 60_000 }) {
  const generationConfig = {
    ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
    ...(maxOutputTokens ? { maxOutputTokens } : {}),
  };
  const body = await call(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, apiKey, {
    method: 'POST',
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: Object.keys(generationConfig).length ? generationConfig : undefined,
    }),
  }, fetchImpl, signal, timeoutMs);
  const cand = body.candidates?.[0];
  const text = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  return { text, usage: body.usageMetadata || {}, finish: cand?.finishReason };
}

// عدد رموز الإدخال قبل الطلب — مجّاني ودقيق (لتقدير التكلفة قبل موافقة المالك)
export async function countTokens({ apiKey, model, parts, fetchImpl }) {
  const body = await call(`${BASE}/models/${encodeURIComponent(model)}:countTokens`, apiKey, {
    method: 'POST',
    body: JSON.stringify({ contents: [{ role: 'user', parts }] }),
  }, fetchImpl, undefined, 2 * 60_000);
  return body.totalTokens || 0;
}

/** رموز الردّ كما يحسبها Google: الإدخال (ومعه رموز الأدوات)، والإخراج (ومعه التفكير — يُحسب إخراجاً) */
export function billedTokens(u = {}) {
  return {
    input: (u.promptTokenCount || 0) + (u.toolUsePromptTokenCount || 0),
    output: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0),
  };
}

// صوت من نصّ (نماذج TTS): الردّ PCM خام 16 بت أحادي، ومعدّله في mimeType (rate=24000)
export async function generateSpeech({ apiKey, model, text, voice, fetchImpl, signal }) {
  const body = await call(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, apiKey, {
    method: 'POST',
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    }),
  }, fetchImpl, signal, 3 * 60_000);
  const part = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw Object.assign(new Error('gemini: no audio'), { status: 502 });
  const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || '')?.[1]) || 24000;
  return { pcm: Buffer.from(part.inlineData.data, 'base64'), rate, usage: body.usageMetadata || {} };
}

// نماذج الصوت المتاحة للمفتاح (أسماؤها تحوي tts)
export async function listSpeechModels({ apiKey, fetchImpl }) {
  const body = await call(`${BASE}/models?pageSize=200`, apiKey, {}, fetchImpl);
  return (body.models || []).map((m) => m.name.replace(/^models\//, '')).filter((n) => /tts/i.test(n));
}
