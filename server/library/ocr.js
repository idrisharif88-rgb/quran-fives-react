import fs from 'node:fs/promises';
import { generateParts, countTokens, billedTokens } from '../agent/gemini.js';

// كتاب PDF مصوّر → نصّ، بمفتاح Gemini الخاصّ بالكتب (مشروع منفصل في AI Studio يُظهر تكلفته وحده).
// الملف يُقسم أجزاءً صغيرة (pdfTools.splitPdf) فيُرسل كل جزء مرّة واحدة: الإدخال لا يتكرّر.
export const PAGE_MARK = '===PAGE===';
const FAILED = '[تعذّرت قراءة هذه الصفحة]';
// تقدير رموز الإخراج للصفحة: صفحة عربية قصيرة ~400، وكثيفة ~1200
const OUT_PER_PAGE = [400, 1200];

const SYSTEM = `You transcribe scanned Arabic book pages into plain text.
Rules:
- Copy the text exactly as printed: same words, same order, keep diacritics if printed. Never translate, summarise, correct or add anything.
- Begin every page with a line containing only ${PAGE_MARK}, one per page, in order — even for a blank page.
- Put "### " at the start of a line that is a chapter or section title.
- Separate paragraphs with one blank line. Join lines of the same paragraph.
- Leave out running headers, page numbers, footers and decorations.
- Footnotes: keep them at the end of their page after a line "---".`;

const pdfPart = async (file) => ({ inlineData: { mimeType: 'application/pdf', data: (await fs.readFile(file)).toString('base64') } });
const ask = (from, to) => ({ text: `These are pages ${from} to ${to} of the book. Transcribe all ${to - from + 1} pages.` });

/** التكلفة بالدولار من الرموز وسعر المليون (null إن لم يُكتب السعر) */
export function costOf({ input, output }, { priceIn, priceOut }) {
  if (!Number.isFinite(priceIn) || !Number.isFinite(priceOut)) return null;
  return (input * priceIn + output * priceOut) / 1e6;
}

/** تقدير قبل الموافقة: رموز الإدخال من Google (مجّاناً)، والإخراج مدى */
export async function estimateOcr({ apiKey, model, parts, fetchImpl }) {
  let input = 0;
  for (const p of parts) input += await countTokens({ apiKey, model, parts: [await pdfPart(p.file), ask(p.from, p.to)], fetchImpl });
  input += Math.ceil(SYSTEM.length / 3) * parts.length;   // تعليمات النظام مع كل جزء (تقريب صغير)
  const pages = parts.reduce((n, p) => n + p.to - p.from + 1, 0);
  return { pages, input, output: [pages * OUT_PER_PAGE[0], pages * OUT_PER_PAGE[1]] };
}

/** يقسم ردّ الجزء على صفحاته؛ ردّ ناقص يُكمَل بصفحات «تعذّرت» */
export function splitPages(text, count) {
  const chunks = text.split(new RegExp(`^\\s*${PAGE_MARK}\\s*$`, 'm')).slice(1).map((t) => t.trim());
  if (!chunks.length && text.trim()) chunks.push(text.trim());
  while (chunks.length < count) chunks.push(FAILED);
  return chunks.slice(0, count);
}

async function transcribe({ apiKey, model, file, from, to, fetchImpl, signal }) {
  const base = { apiKey, model, system: SYSTEM, parts: [await pdfPart(file), ask(from, to)], maxOutputTokens: 65536, fetchImpl, signal };
  try {
    return await generateParts({ ...base, thinkingLevel: 'minimal' });
  } catch (e) {
    // نموذج لا يقبل مستوى التفكير: يُعاد بلا مستوى
    if (e.status === 400 && /thinking/i.test(e.message)) return generateParts(base);
    throw e;
  }
}

/**
 * يحوّل جزءاً واحداً ويعيد { pages: [نص لكل صفحة], usage: {input, output}, failed: [أرقام] }.
 * ردّ مقطوع (RECITATION/SAFETY/فارغ) لجزء من عدّة صفحات يُعاد صفحةً صفحة مرّة واحدة.
 */
export async function ocrPart({ apiKey, model, part, splitOne, fetchImpl, signal }) {
  const count = part.to - part.from + 1;
  const usage = { input: 0, output: 0 };
  const add = (u) => { const b = billedTokens(u); usage.input += b.input; usage.output += b.output; };
  const r = await transcribe({ apiKey, model, ...part, fetchImpl, signal });
  add(r.usage);
  const ok = r.text.trim() && (r.finish === 'STOP' || r.finish === 'MAX_TOKENS' || !r.finish);
  // عدد الصفحات المطلوب معروف (part.from..part.to): ما نقص من الردّ أو قُطع يُعاد صفحةً صفحة مرّة واحدة،
  // فلا يُقبل ردّ فيه صفحتان من خمس (ملاحظة التجربة 6، 2026-12-13)
  const pages = ok ? splitPages(r.text, count) : Array(count).fill(FAILED);
  if (count > 1) {
    for (let i = 0; i < count; i++) {
      if (pages[i] !== FAILED) continue;
      const n = part.from + i;
      const s = await transcribe({ apiKey, model, file: await splitOne(n), from: n, to: n, fetchImpl, signal });
      add(s.usage);
      if (s.text.trim()) pages[i] = splitPages(s.text, 1)[0];
    }
  }
  return { pages, usage, failed: pages.map((p, i) => (p === FAILED ? part.from + i : null)).filter(Boolean) };
}
