import { searchQuran, getVerses } from './quranIndex.js';
import { searchLibrary, getPassage } from '../library/search.js';
import { visibleBookIds, isPrivatePassage } from '../library/privacy.js';
import { listMyData, getMyData } from './myData.js';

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

export const toolsFor = ({ library, mine }) => [...QURAN_TOOLS, ...(library ? LIBRARY_TOOLS : []), ...(mine ? MY_TOOLS : [])];

// ctx: { quran, library, openLibrary(), mine, sections: { id: bool }, readMine(), seen: { verses: Map, passages: Map } }
// seen يجمع ما أعادته الأدوات، فلا يُعرض للمستخدم مصدر لم يأتِ من البيانات فعلاً.
export async function runTool(name, args = {}, ctx) {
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
