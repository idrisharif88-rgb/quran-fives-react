// طلبات Gemini (generateContent) بلا مكتبة إضافية. المفتاح من الخادم وحده، لا يصل إلى التطبيق.
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TIMEOUT_MS = 60_000;

// signal: إيقاف من المستخدم (الطلب أُغلق) — يُضمّ إلى مهلة الطلب
async function call(url, apiKey, init = {}, fetchImpl = fetch, signal) {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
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
