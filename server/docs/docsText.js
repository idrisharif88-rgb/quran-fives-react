import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { docxParagraphs } from '../library/convert.js';
import { pdfAvailable, pdfPageCount, pdfTextPages, textQuality, splitPdf } from '../library/pdfTools.js';
import { ocrPart, costOf } from '../library/ocr.js';
import { generateParts, countTokens, billedTokens } from '../agent/gemini.js';

// نصّ الوثيقة (وثائقي) كي يُبحث فيه ويقرأه المساعد: Word وPDF بنصّ مجّاناً، والصورة والـ PDF المصوّر
// بـ Gemini (مفتاح الكتب) بعد تقدير التكلفة وموافقة المالك — كالكتب (library/ocr.js).
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const OUT_PER_PAGE = [300, 1200];
const IMAGE_SYSTEM = 'Transcribe all the text in this image exactly as written (Arabic or any language). Do not translate, summarise or add anything. Separate paragraphs with a blank line. If there is no text, describe the image in one short Arabic sentence starting with «صورة:».';
const IMAGE_ASK = { text: 'Transcribe the text in this image.' };

// يعمل في مجلّد مؤقّت (الملف مفكوك التشفير) ثم يُحذف
async function withTemp(buf, ext, fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'qf-doc-'));
  try {
    const file = path.join(dir, `doc.${ext}`);
    await fs.writeFile(file, buf);
    return await fn(file, dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/** نصّ مجّاني إن أمكن: { text } أو { needsOcr: true, pages } أو { none: true } */
export async function freeText(buf, mime) {
  if (mime === DOCX) return { text: docxParagraphs(buf).map((p) => p.text).join('\n\n') };
  if (mime === 'text/plain') return { text: buf.toString('utf8') };
  if (IMAGE_TYPES.includes(mime)) return { needsOcr: true, pages: 1 };
  if (mime !== 'application/pdf' || !(await pdfAvailable())) return { none: true };
  return withTemp(buf, 'pdf', async (file) => {
    const pages = await pdfPageCount(file);
    const text = await pdfTextPages(file);
    if (textQuality(text).hasText) return { text: text.join('\n\n'), pages };
    return { needsOcr: true, pages };
  });
}

const imagePart = (buf, mime) => ({ inlineData: { mimeType: mime, data: buf.toString('base64') } });
// الوثيقة تُقرأ صفحةً صفحة (قرار المالك، 2026-12-13): عدد صفحات الملف يُعرف أوّلاً، ثم كل صفحة طلبٌ وحدها،
// فلا تتخطّى القراءة صفحات ولا تُقطع في آخر جزء طويل. الإدخال لا يتكرّر (كل صفحة تُرسل مرّة).
const partSize = () => 1;

/** تقدير قبل الموافقة: { pages, input, output: [min, max] } */
export async function estimateText({ buf, mime, pages, apiKey, model, fetchImpl }) {
  if (IMAGE_TYPES.includes(mime)) {
    const input = await countTokens({ apiKey, model, parts: [imagePart(buf, mime), IMAGE_ASK], fetchImpl });
    return { pages: 1, input, output: OUT_PER_PAGE };
  }
  return withTemp(buf, 'pdf', async (file, dir) => {
    const parts = await splitPdf(file, path.join(dir, 'parts'), pages, partSize(buf.length, pages));
    let input = 0;
    for (const p of parts) {
      const data = (await fs.readFile(p.file)).toString('base64');
      input += await countTokens({ apiKey, model, parts: [{ inlineData: { mimeType: 'application/pdf', data } }, { text: `Pages ${p.from}-${p.to}` }], fetchImpl });
    }
    return { pages, input, output: [pages * OUT_PER_PAGE[0], pages * OUT_PER_PAGE[1]] };
  });
}

/** يقرأ النصّ بـ Gemini: { text, usage, failed } */
export async function ocrText({ buf, mime, pages, apiKey, model, fetchImpl, onProgress }) {
  if (IMAGE_TYPES.includes(mime)) {
    const r = await generateParts({ apiKey, model, system: IMAGE_SYSTEM, parts: [imagePart(buf, mime), IMAGE_ASK], fetchImpl });
    return { text: r.text.trim(), usage: billedTokens(r.usage), failed: r.text.trim() ? [] : [1] };
  }
  return withTemp(buf, 'pdf', async (file, dir) => {
    const parts = await splitPdf(file, path.join(dir, 'parts'), pages, partSize(buf.length, pages));
    const usage = { input: 0, output: 0 };
    const texts = [];
    const failed = [];
    for (const part of parts) {
      const splitOne = async (n) => (await splitPdf(file, path.join(dir, 'single'), pages, 1)).find((p) => p.from === n).file;
      const r = await ocrPart({ apiKey, model, part, splitOne, fetchImpl });
      texts.push(...r.pages);
      failed.push(...r.failed);
      usage.input += r.usage.input;
      usage.output += r.usage.output;
      onProgress?.(part.to);
    }
    return { text: texts.join('\n\n'), usage, failed };
  });
}

export { costOf };
