import { generate, billedTokens } from './gemini.js';
import { toolsFor, runTool } from './tools.js';

// حلقة المساعد: Gemini يطلب أدوات، الخادم ينفّذها ويعيد النتائج، حتى يكتب الجواب.
const MAX_ROUNDS = 6;
const MAX_SOURCES = { verses: 12, passages: 6 };

const SYSTEM = `You are the assistant inside a Qur'an app. Answer in the user's language (usually Arabic), briefly and plainly, in plain text: no Markdown (no ** or #); simple lines starting with "- " are fine.
- Use the tools for any Qur'anic text or library content. Never quote a verse or a book from memory: fetch it first.
- Tafsir, surah virtues (خواص السور), amulets (الأحراز), fiqh (فقهيات) and the user's own documents (وثائقي) have their own tools when the owner has opened them. If no tool exists for what is asked, say that section is turned off in the assistant's settings; do not answer it from memory.
- search_quran matches words without diacritics; try the root form or a shorter word if nothing is found, and report counts from the tool's "total".
- Do not paste long verse texts into the answer: the app shows the cited verses and passages as cards under it.
- For questions about the user's own khitmas, reading or progress, call list_my_data then get_my_data if those tools are available; a closed section means the owner has not opened it. Otherwise say you cannot see their records yet.
- Never invent references, numbers or quotes. If the tools return nothing, say so.
- End every answer with one last line exactly in this form, listing what you cited (empty lists allowed):
[[SOURCES {"verses":["2:45","2:153"],"passages":[123]}]]`;

const MARKER = /\[\[SOURCES\s*(\{[\s\S]*?\})\s*\]\]\s*$/;

// يفصل سطر المصادر عن الجواب، ويُبقي ما أعادته الأدوات فعلاً
export function splitSources(text, seen) {
  const m = text.match(MARKER);
  // التطبيق يعرض نصّاً عادياً: علامات Markdown الباقية تُحذف
  const answer = text.replace(MARKER, '').replace(/\*\*|__/g, '').replace(/^#+\s*/gm, '').trim();
  let cited = { verses: [], passages: [] };
  try { if (m) cited = JSON.parse(m[1]); } catch { /* سطر تالف: بلا مصادر */ }
  const verses = [...new Set(Array.isArray(cited.verses) ? cited.verses.map(String) : [])]
    .map((k) => seen.verses.get(k)).filter(Boolean).slice(0, MAX_SOURCES.verses);
  const passages = [...new Set(Array.isArray(cited.passages) ? cited.passages.map(Number) : [])]
    .map((id) => seen.passages.get(id)).filter(Boolean).slice(0, MAX_SOURCES.passages)
    .map(({ id, book, chapter, snippet }) => ({ id, book, chapter, snippet }));
  return { answer, verses, passages };
}

// history: [{ role: 'user'|'model', text }] — نصّ الأدوار السابقة وحده
// signal: يوقف الحلقة بين الجولات وأثناء الطلب. usage يُجمع في ctx.usage أيضاً، فما صُرف قبل الإيقاف يُحتسب.
export async function runAgent({ apiKey, model, question, history = [], ctx, thinkingLevel = '', fetchImpl, signal }) {
  const tools = toolsFor(ctx);
  const contents = [
    ...history.map((h) => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: h.text }] })),
    { role: 'user', parts: [{ text: question }] },
  ];
  const usage = { input: 0, output: 0 };
  ctx.usage ??= { input: 0, output: 0 };
  ctx.usage.models ??= {};
  ctx.seen = { verses: new Map(), passages: new Map() };

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    signal?.throwIfAborted();
    let r;
    try {
      r = await generate({ apiKey, model, system: SYSTEM, contents, tools, thinkingLevel, fetchImpl, signal });
    } catch (e) {
      // نموذج لا يقبل مستوى التفكير المختار: يُعاد الطلب بافتراضيّه
      if (e.status !== 400 || !thinkingLevel) throw e;
      thinkingLevel = '';
      r = await generate({ apiKey, model, system: SYSTEM, contents, tools, fetchImpl, signal });
    }
    // كما يحسبها Google: رموز الأدوات إدخال، والتفكير إخراج — ولكل نموذج سعره (ctx.usage.models)
    const spent = billedTokens(r.usage);
    usage.input += spent.input;
    usage.output += spent.output;
    ctx.usage.input += spent.input;
    ctx.usage.output += spent.output;
    const m = (ctx.usage.models[model] ??= { input: 0, output: 0 });
    m.input += spent.input;
    m.output += spent.output;
    contents.push(r.content);
    const calls = (r.content.parts || []).filter((p) => p.functionCall);
    if (!calls.length) {
      const text = (r.content.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('').trim();
      return { ...splitSources(text, ctx.seen), usage, rounds: round + 1, complete: true };
    }
    const parts = [];
    for (const { functionCall: fc } of calls) {
      let result;
      try { result = await runTool(fc.name, fc.args || {}, ctx); } catch (e) { result = { error: 'تعذّر تنفيذ الأداة' }; console.error('agent tool:', fc.name, e.message); }
      parts.push({ functionResponse: { name: fc.name, ...(fc.id ? { id: fc.id } : {}), response: result } });
    }
    contents.push({ role: 'user', parts });
  }
  // ما زال يطلب أدوات بعد آخر جولة: يُعرض ما وُجد بلا جواب مكتوب
  return { answer: 'لم أصل إلى جواب كامل — جرّب سؤالاً أقصر أو أدقّ.', verses: [], passages: [], usage, rounds: MAX_ROUNDS, complete: false };
}

// «تلقائي»: الأرخص يجيب أولاً، وإن تعثّر (خطأ، أو بلا جواب) أعاد الأقوى السؤال نفسه. الاستهلاك يُجمع من الاثنين.
export const AUTO = { id: 'auto', first: 'gemini-3.5-flash-lite', then: 'gemini-4-hydrogen' };

export async function runWithModel(opts) {
  if (opts.model !== AUTO.id) return { ...(await runAgent(opts)), model: opts.model };
  let first;
  try {
    first = await runAgent({ ...opts, model: AUTO.first });
    if (first.complete && first.answer) return { ...first, model: AUTO.first };
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    console.warn('agent auto:', AUTO.first, e.message);
  }
  const second = await runAgent({ ...opts, model: AUTO.then });
  const usage = first ? { input: first.usage.input + second.usage.input, output: first.usage.output + second.usage.output } : second.usage;
  return { ...second, usage, model: AUTO.then };
}
