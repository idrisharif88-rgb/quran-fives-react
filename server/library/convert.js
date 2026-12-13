// ملف من الهاتف → نصّ mARkdown الذي تقرؤه المكتبة (parse.js). منقول من scripts/docx-to-openiti.py:
// العناوين أبواب «### |»، والفقرات «# نص»، وعلامة الصفحة PageV01PNNN بعد نصّ كل صفحة (PDF فقط).
import { readZipEntry } from './zip.js';

const CHAPTER = /^(المقدمة|مقدمة|الخاتمة|خاتمة|الفصل\s+\S+|الباب\s+\S+)\s*[:.]?\s*(.*)$/;
const HEADING_STYLE = /^(Heading|heading|Title|Subtitle|\d)|عنوان/;
const MAX_HEAD = 90;

const decode = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&amp;/g, '&');
const clean = (s) => s.replace(/\s+/g, ' ').trim();

/** فقرات Word: [{ text, heading }] — heading من نمط الفقرة (عنوان 1، Heading 2، Title…) */
export function docxParagraphs(buf) {
  const xml = readZipEntry(buf, 'word/document.xml');
  if (!xml) throw new Error('not-docx');
  const out = [];
  for (const p of xml.toString('utf8').match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []) {
    const text = clean(decode((p.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || []).map((t) => t.replace(/<[^>]+>/g, '')).join('')));
    if (!text) continue;
    const style = p.match(/<w:pStyle w:val="([^"]+)"/)?.[1] || '';
    out.push({ text, heading: HEADING_STYLE.test(style) && text.length < MAX_HEAD });
  }
  return out;
}

/** نصّ عادي: فقرة لكل سطر؛ سطر يبدأ بـ # عنوان */
export function textParagraphs(str) {
  return str.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    .map((l) => (l.startsWith('#') ? { text: clean(l.replace(/^#+\s*/, '')), heading: true } : { text: clean(l), heading: false }))
    .filter((p) => p.text);
}

/** صفحات نصّ (PDF أو OCR) → فقرات بعلامة صفحة بعد كل صفحة. سطر «### » في نصّ OCR عنوان */
export function pageParagraphs(pages) {
  const out = [];
  pages.forEach((page, i) => {
    for (const block of page.split(/\n\s*\n/)) {
      const t = block.trim();
      if (!t) continue;
      if (/^#{1,3}\s/.test(t)) out.push({ text: clean(t.replace(/^#+\s*/, '')), heading: true });
      else out.push({ text: clean(t), heading: false });
    }
    out.push({ page: i + 1 });
  });
  return out;
}

const metaLine = (key, value) => `#META# ${key}\t:: ${String(value).replace(/[\r\n]+/g, ' ').trim()}`;

/** الفقرات → mARkdown مع رأس البيانات (العنوان، المؤلف، القسم، خاصّ) */
export function toMarkdown(paras, { uri, title, author, section, isPrivate }) {
  const out = ['######OpenITI#', '',
    metaLine('000.BookURI', '#' + uri),
    metaLine('020.BookTITLE', title),
    ...(author ? [metaLine('010.AuthorNAME', author)] : []),
    ...(section ? [metaLine('901.Section', section)] : []),
    ...(isPrivate ? [metaLine('900.Private', 'yes')] : []),
    '', '#META#Header#End#', ''];
  let opened = false;
  for (const p of paras) {
    if (p.page) { out.push(`PageV01P${String(p.page).padStart(3, '0')}`); continue; }
    const m = p.text.length < MAX_HEAD && p.text.match(CHAPTER);
    if (p.heading || m) {
      out.push(`### | ${p.text}`);
      opened = true;
      continue;
    }
    if (!opened) { out.push('### | عن الكتاب'); opened = true; }
    out.push('# ' + p.text);
  }
  return out.join('\n') + '\n';
}

/** يغيّر حقول الرأس في ملف موجود (تعديل البيانات من الهاتف) */
export function rewriteMeta(raw, { title, author, section, isPrivate }) {
  const end = raw.indexOf('#META#Header#End#');
  if (end < 0) throw new Error('no-header');
  const keep = raw.slice(0, end).split('\n')
    .filter((l) => !/^#META#\s*(020\.BookTITLE|010\.AuthorNAME|901\.Section|900\.Private)\b/.test(l))
    .filter((l, i, a) => !(l === '' && i === a.length - 1));
  const head = keep.join('\n').replace(/\n+$/, '');
  return [head,
    metaLine('020.BookTITLE', title),
    ...(author ? [metaLine('010.AuthorNAME', author)] : []),
    ...(section ? [metaLine('901.Section', section)] : []),
    ...(isPrivate ? [metaLine('900.Private', 'yes')] : []),
    '', ''].join('\n') + raw.slice(end);
}
