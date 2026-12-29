// بيانات الحساب للمساعد، مقسّمة أقساماً يفتحها المالك أو يغلقها (إعدادات المساعد ← «ما يراه المساعد»).
// كل حقل في الحالة المتزامنة له قسم؛ وما لم يُصنَّف بعد (حقل يُضاف لاحقاً) يقع في «أقسام جديدة»،
// فلا يضيع شيء ولا يُرسل شيء لم يُفتح. المغلق لا يُقرأ ولا يُرسل إلى Gemini.
// للمالك وحده الآن؛ فتحه لغيره يحتاج سطراً في سياسة الخصوصية.
const L = (name) => `quran-fives-${name}`;

export const DATA_SECTIONS = [
  { id: 'khitmas', label: 'الختمات', on: true, khitma: true },
  { id: 'versesRead', label: 'الآيات المقروءة', on: true, local: [L('verses-read-v1'), L('read-ranges-v1')] },
  { id: 'khatmaPages', label: 'تقدّم الختمة (الصفحات)', on: true, local: [L('khatma-pages-v1')] },
  { id: 'counters', label: 'العدّادات', on: true, state: ['nightCounters', 'activeNightCounterId'] },
  { id: 'sessions', label: 'جلسات القراءة', on: true, state: ['sessions'] },
  { id: 'stopwatch', label: 'ساعة الحفظ', on: true, state: ['stopwatchTargetSeconds', 'stopwatchBestAvgMs', 'stopwatchBestJuzMs'], local: [L('keep-lap-v1')] },
  { id: 'hifz', label: 'برنامج الحفظ', on: true, state: ['hifz'] },
  { id: 'hifzHome', label: 'رئيسية الحفظ (مسبحتي، التفسير)', on: true, local: [L('hifz-home-v1'), L('hifz-reminder-daily-v1'), L('hifz-voice-v1')] },
  { id: 'hifzRecordings', label: 'قائمة تسجيلات الحفظ', on: false, files: 'hifz' },
  { id: 'stars', label: 'المحفوظات (النجوم)', on: true, state: ['starredByStep', 'starredIndices', 'starredPages', 'starredPageEnds'] },
  { id: 'verseNotes', label: 'ملاحظاتي على الآيات', on: false, state: ['verseNotes'] },
  { id: 'wondersNotes', label: 'ملاحظات عجائب قرآنية', on: false, state: ['quranicWondersNotes'] },
  { id: 'quizzes', label: 'الاختبارات', on: true, state: ['activeAyahTest', 'activePageStartsTest'], local: [L('khmasiyat-quiz-v1'), L('random-ayah-quiz-v1'), L('surah-count-quiz-v1'), L('page-starts-quiz-v1'), 'quran_fives_surah_names_quiz_state'] },
  { id: 'reading', label: 'موضع القراءة', on: true, state: ['currentIndex', 'viewMode', 'surahFivesIndex', 'sharedGroupIndex', 'stepSize', 'currentPageIndex', 'currentPageEndIndex', 'mushafPage', 'jumpInput', 'pageJumpInput'] },
  { id: 'libraryRecent', label: 'عمليات البحث في المكتبة', on: false, local: [L('library-recent-v1')] },
  { id: 'libraryPlaces', label: 'مواضع القراءة في المكتبة', on: false, local: [L('library-places-v1')] },
  { id: 'ijazat', label: 'إجازاتي', on: false, state: ['ijazat'], files: 'ijaza' },
  { id: 'hifzContacts', label: 'جهات اتصال الحفظ', on: false, state: ['hifzContacts'] },
  { id: 'notebook', label: 'دفتر التحديثات', on: false, local: [L('updates-notebook-v1')] },
  { id: 'nightPrayer', label: 'قيام الليل', on: false, local: [L('night-prayer-v1')] },
  { id: 'nuh', label: 'ورد سورة نوح', on: false, local: [L('nuh-v1'), L('nuh-times-v1')] },
  { id: 'prayerTimes', label: 'مواقيت الصلاة: المدينة والتنبيهات', on: false, local: [L('prayer-times-v1')] },
  { id: 'malazim', label: 'ملازم السيد حسين: المواضع والبحث', on: false, local: [L('malazim-places-v1'), L('malazim-recent-v1')] },
  { id: 'preferences', label: 'التفضيلات (الخط، القارئ، الألوان)', on: true, state: ['activeReciter', 'fontSize', 'fontFamily', 'fontWeight', 'fontColor', 'isNightMode', 'accentTheme'], local: [L('playback-rate-v1'), L('verse-style-v1'), L('library-voice-v1'), L('khatma-card-v1'), L('page-nav-v1'), L('page-start-numbers-v1'), L('appearance-v1'), L('splash-v1')] },
  { id: 'other', label: 'أقسام جديدة غير مصنّفة', on: false },
];

export const defaultSections = () => Object.fromEntries(DATA_SECTIONS.map((s) => [s.id, s.on]));
export const sectionsWith = (saved = {}) => DATA_SECTIONS.map((s) => ({ id: s.id, label: s.label, on: typeof saved[s.id] === 'boolean' ? saved[s.id] : s.on }));

const day = (ms) => new Date(ms).toISOString().slice(0, 10);
const known = { state: new Set(DATA_SECTIONS.flatMap((s) => s.state || [])), local: new Set(DATA_SECTIONS.flatMap((s) => s.local || [])) };
known.state.add('localStores');

// يجمع قيمة قسم من ملفّات الحساب: { khitma, state, files: { hifz, ijaza } }
export function sectionValue(id, data) {
  const s = DATA_SECTIONS.find((x) => x.id === id);
  if (!s) return undefined;
  const st = data.state?.state || {};
  const local = st.localStores || {};
  if (id === 'other') {
    const out = {};
    for (const [k, v] of Object.entries(st)) if (!known.state.has(k)) out[k] = v;
    for (const [k, v] of Object.entries(local)) if (!known.local.has(k)) out[k] = v;
    return Object.keys(out).length ? out : undefined;
  }
  const out = {};
  if (s.khitma) {
    const list = (Array.isArray(data.khitma?.list) ? data.khitma.list : []).filter((k) => Number.isFinite(k?.timestamp))
      .sort((a, b) => a.timestamp - b.timestamp);
    out.khitmas = list.map((k) => ({ date: day(k.timestamp), intention: k.intention || '' }));
  }
  for (const k of s.state || []) if (st[k] !== undefined) out[k] = st[k];
  for (const k of s.local || []) if (local[k] !== undefined) out[k] = local[k];
  if (s.files) out.files = Object.values(data.files?.[s.files] || {}).map(({ name, size, addedAt, meta }) => ({ name, size, addedAt: addedAt ? day(addedAt) : undefined, meta }));
  return Object.keys(out).length ? out : undefined;
}

const MAX_CHARS = 20000;
export function listMyData(data, allowed) {
  return DATA_SECTIONS.filter((s) => allowed[s.id]).map((s) => {
    const v = sectionValue(s.id, data);
    return { section: s.id, label: s.label, chars: v === undefined ? 0 : JSON.stringify(v).length };
  }).filter((s) => s.chars);
}
export function getMyData(data, allowed, id) {
  if (!allowed[id]) return { error: 'هذا القسم مغلق — يفتحه المالك من إعدادات المساعد' };
  const v = sectionValue(id, data);
  if (v === undefined) return { section: id, empty: true };
  const json = JSON.stringify(v);
  return json.length > MAX_CHARS ? { section: id, truncated: true, json: json.slice(0, MAX_CHARS) } : { section: id, data: v };
}
