import { searchQuran, getVerses } from './quranIndex.js';
import { searchLibrary, getPassage } from '../library/search.js';
import { visibleBookIds, isPrivatePassage } from '../library/privacy.js';
import { listMyData, getMyData } from './myData.js';
import { findVirtues, findAmulets, allFiqh } from './content.js';
import { getTafsir } from './tafsir.js';
import { normalizeArabic } from '../library/normalize.js';

// أدوات المساعد: ما يستطيع Gemini طلبه من الخادم. كل نتيجة صغيرة عمداً (كلفة الرموز).
// المكتبة لا تُعرض إلا لمن فُتحت له (ctx.library)، كما في مسارات /api/library.
const int = (v, def, min, max) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const str = (v, max = 120) => String(v ?? '').slice(0, max);

const QURAN_TOOLS = [
  {
    name: 'search_quran',
    description: 'يبحث في نصّ القرآن عن آيات تحتوي كل الكلمات المعطاة (بلا تشكيل). يعيد العدد الكلي وأول النتائج.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'كلمة أو كلمات عربية، مثل: صبر، أو: الصلاة الزكاة' },
        surah: { type: 'integer', description: 'رقم السورة 1–114 لحصر البحث فيها (اختياري)' },
        limit: { type: 'integer', description: 'أقصى عدد آيات يُعاد، حتى 30' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_verses',
    description: 'يعيد نصّ آيات من سورة بأرقامها (حتى 30 آية).',
    parameters: {
      type: 'object',
      properties: {
        surah: { type: 'integer', description: 'رقم السورة 1–114' },
        from: { type: 'integer', description: 'أول آية' },
        to: { type: 'integer', description: 'آخر آية' },
      },
      required: ['surah', 'from'],
    },
  },
];

const LIBRARY_TOOLS = [
  {
    name: 'search_library',
    description: 'يبحث في مكتبة الكتب (الحديث والتفسير وغيرها) ويعيد مقتطفات بأرقامها واسم الكتاب والباب.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'كلمات عربية للبحث' },
        exact: { type: 'boolean', description: 'true للعبارة كما هي' },
        limit: { type: 'integer', description: 'أقصى عدد نتائج، حتى 10' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_passage',
    description: 'يعيد النصّ الكامل لمقطع من المكتبة برقمه (id) من نتائج search_library.',
    parameters: {
      type: 'object',
      properties: { id: { type: 'integer', description: 'رقم المقطع' } },
      required: ['id'],
    },
  },
];

const MY_TOOLS = [
  {
    name: 'list_my_data',
    description: 'أقسام بيانات المستخدم نفسه المفتوحة للمساعد (الختمات، الآيات المقروءة، العدّادات، الحفظ…) وحجم كل قسم.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_my_data',
    description: 'يعيد بيانات قسم واحد من حساب المستخدم كما هي (JSON). استعمل list_my_data أولاً لمعرفة الأقسام.',
    parameters: {
      type: 'object',
      properties: { section: { type: 'string', description: 'اسم القسم كما في list_my_data، مثل khitmas أو versesRead' } },
      required: ['section'],
    },
  },
];

const TAFSIR_TOOLS = [{
  name: 'get_tafsir',
  description: 'تفسير آية من كتاب: tabari (الطبري)، qurtubi (القرطبي)، baghawi (البغوي)، qummi (القمي).',
  parameters: {
    type: 'object',
    properties: {
      book: { type: 'string', enum: ['tabari', 'qurtubi', 'baghawi', 'qummi'] },
      surah: { type: 'integer', description: 'رقم السورة 1–114' },
      ayah: { type: 'integer', description: 'رقم الآية' },
    },
    required: ['book', 'surah', 'ayah'],
  },
}];
const VIRTUES_TOOLS = [{
  name: 'get_surah_virtues',
  description: 'خواص السور وفضائلها من كتاب التطبيق: لسورة برقمها، أو بحث بكلمات (شفاء، رزق…).',
  parameters: { type: 'object', properties: { surah: { type: 'integer', description: 'رقم السورة (اختياري)' }, query: { type: 'string', description: 'كلمات للبحث (اختياري)' } } },
}];
const AMULETS_TOOLS = [{
  name: 'search_amulets',
  description: 'يبحث في «الأحراز والتعاويذ» بالكلمات (العنوان والغرض والطريقة) ويعيد الآيات المرتبطة.',
  parameters: { type: 'object', properties: { query: { type: 'string', description: 'كلمات عربية' } }, required: ['query'] },
}];
const FIQH_TOOLS = [{
  name: 'get_fiqh',
  description: 'مسائل «فقهيات» في التطبيق كلّها (قليلة): السؤال والجواب والإمام والمصدر.',
  parameters: { type: 'object', properties: {} },
}];
const DOCS_TOOLS = [
  {
    name: 'search_docs',
    description: 'يبحث في «وثائقي» (وثائق المستخدم الخاصّة: PDF وصور وWord) بالعنوان والملاحظة والنصّ المستخرج. بلا كلمات يعيد القائمة.',
    parameters: { type: 'object', properties: { query: { type: 'string', description: 'كلمات (اختياري)' } } },
  },
  {
    name: 'get_doc',
    description: 'النصّ المستخرج لوثيقة برقمها (id) من search_docs.',
    parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
  },
];

// c: المحتوى المفتوح لهذا السؤال (مفتاح ⚙ وإذن الحساب معاً، agentRoutes.js). quran غائب = مفتوح (توافق قديم)
export const toolsFor = ({ library, mine, quran = true, tafsir, virtues, amulets, fiqh, docs }) => [
  ...(quran ? QURAN_TOOLS : []),
  ...(library ? LIBRARY_TOOLS : []),
  ...(tafsir ? TAFSIR_TOOLS : []),
  ...(virtues ? VIRTUES_TOOLS : []),
  ...(amulets ? AMULETS_TOOLS : []),
  ...(fiqh ? FIQH_TOOLS : []),
  ...(docs ? DOCS_TOOLS : []),
  ...(mine ? MY_TOOLS : []),
];

// ctx: { quran, library, openLibrary(), mine, sections: { id: bool }, readMine(), seen: { verses: Map, passages: Map } }
// seen يجمع ما أعادته الأدوات، فلا يُعرض للمستخدم مصدر لم يأتِ من البيانات فعلاً.
export async function runTool(name, args = {}, ctx) {
  if ((name === 'search_quran' || name === 'get_verses') && ctx.quran === null) return { error: 'القرآن مطفأ للمساعد' };
  if (name === 'get_tafsir' && ctx.tafsir) {
    return getTafsir({ book: str(args.book, 20), surah: int(args.surah, 1, 1, 114), ayah: int(args.ayah, 1, 1, 286), canQummi: ctx.canQummi, fetchImpl: ctx.tafsirFetch });
  }
  if (name === 'get_surah_virtues' && ctx.virtues) return findVirtues({ surah: int(args.surah, 0, 0, 114), query: str(args.query) });
  if (name === 'search_amulets' && ctx.amulets) return findAmulets({ query: str(args.query) });
  if (name === 'get_fiqh' && ctx.fiqh) return allFiqh();
  if (name === 'search_docs' && ctx.docs) {
    const { docs } = await ctx.docs.list();
    const ws = normalizeArabic(str(args.query)).split(/\s+/).filter(Boolean);
    const out = [];
    for (const [id, d] of Object.entries(docs)) {
      const text = d.text?.status === 'done' ? await ctx.docs.text(id) : '';
      const hay = normalizeArabic(`${d.title} ${d.note || ''} ${d.folder || ''} ${text}`);
      if (ws.every((w) => hay.includes(w))) out.push({ id, title: d.title, folder: d.folder || null, note: d.note || null, type: d.mime, added: new Date(d.addedAt).toISOString().slice(0, 10), hasText: Boolean(text), snippet: text.slice(0, 200) });
    }
    return { total: out.length, docs: out.slice(0, 20) };
  }
  if (name === 'get_doc' && ctx.docs) {
    const text = await ctx.docs.text(str(args.id, 40));
    return text ? { id: args.id, text: text.slice(0, 6000) } : { error: 'لا نصّ لهذه الوثيقة — استخرجه أولاً من «وثائقي»' };
  }
  if (name === 'search_quran') {
    const r = searchQuran(ctx.quran, str(args.query), { surah: int(args.surah, 0, 0, 114), limit: int(args.limit, 15, 1, 30) });
    r.verses.forEach((v) => ctx.seen.verses.set(`${v.s}:${v.a}`, v));
    return r;
  }
  if (name === 'get_verses') {
    const from = int(args.from, 1, 1, 286);
    const verses = getVerses(ctx.quran, int(args.surah, 1, 1, 114), from, int(args.to, from, from, 286));
    verses.forEach((v) => ctx.seen.verses.set(`${v.s}:${v.a}`, v));
    return { verses };
  }
  if (name === 'list_my_data' && ctx.mine) return { sections: listMyData(await ctx.readMine(), ctx.sections) };
  if (name === 'get_my_data' && ctx.mine) return getMyData(await ctx.readMine(), ctx.sections, str(args.section, 40));
  if ((name === 'search_library' || name === 'get_passage') && ctx.library) {
    const db = await ctx.openLibrary();
    if (!db) return { error: 'المكتبة غير متوفرة الآن' };
    if (name === 'search_library') {
      // الكتب الخاصّة للمالك وحده (ctx.mine = المالك)
      const bookIds = visibleBookIds(db, [], Boolean(ctx.mine));
      const results = bookIds ? searchLibrary(db, str(args.query, 200), { bookIds, limit: int(args.limit, 6, 1, 10), exact: args.exact === true }) : [];
      results.forEach((p) => ctx.seen.passages.set(p.id, p));
      return { results: results.map(({ id, book, chapter, snippet }) => ({ id, book, chapter, snippet })) };
    }
    const pid = int(args.id, 0, 0, 1e9);
    const p = !ctx.mine && isPrivatePassage(db, pid) ? null : getPassage(db, pid);
    if (!p) return { error: 'لا مقطع بهذا الرقم' };
    const passage = { id: p.id, book: p.book, chapter: p.chapterPath.at(-1) || null, snippet: p.text.slice(0, 300) };
    ctx.seen.passages.set(p.id, passage);
    return { id: p.id, book: p.book, chapter: passage.chapter, text: p.text.slice(0, 4000) };
  }
  return { error: 'أداة غير معروفة' };
}
