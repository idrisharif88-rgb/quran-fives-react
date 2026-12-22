import { DEFAULT_STEP } from './stepNavigation';

// حقول حالة التطبيق المحفوظة على الجهاز والمزامَنة. تغيّر أيّ منها يحفظ ويرفع.
// لا يُضاف هنا ما يتغيّر كل ثانية (وقت ساعة الحفظ): كان يؤخّر الرفع إلى الأبد ما دامت تعمل.
// سجلّ الختمات ليس منها: له ملفّه على الخادم (useKhitmaRecord).
// حقل جديد يحتاج قسماً في server/agent (DATA_SECTIONS) وقيمة أولى في initialAppState.js.
export const SNAPSHOT_FIELDS = [
  'activeReciter', 'currentIndex', 'viewMode', 'surahFivesIndex', 'sharedGroupIndex', 'stepSize', 'starredByStep',
  'jumpInput', 'pageJumpInput', 'nightCounters', 'activeNightCounterId',
  'stopwatchTargetSeconds', 'stopwatchBestAvgMs', 'stopwatchBestJuzMs', 'activeAyahTest', 'activePageStartsTest',
  'currentPageIndex', 'currentPageEndIndex', 'starredPages', 'starredPageEnds',
  'fontSize', 'fontFamily', 'fontWeight', 'fontColor', 'quranicWondersNotes', 'verseNotes', 'mushafPage',
  'hifz', 'hifzContacts', 'ijazat', 'isNightMode', 'accentTheme', 'sessions',
];

/** الحالة كما تُكتب: المجموعات (Set) قوائم. localStores: ما يُزامَن معها من خارجها (SYNCED_LOCAL_KEYS). */
export function buildAppSnapshot(state, localStores) {
  const snapshot = {};
  for (const field of SNAPSHOT_FIELDS) {
    if (field === 'starredByStep') {
      snapshot.starredByStep = Object.fromEntries(
        Object.entries(state.starredByStep).map(([step, set]) => [step, Array.from(set)])
      );
      // مثبّتات الخماسيات بمفتاحها القديم أيضاً، للنسخ الأقدم من التطبيق
      snapshot.starredIndices = Array.from(state.starredByStep[DEFAULT_STEP] || []);
    } else {
      snapshot[field] = state[field] instanceof Set ? Array.from(state[field]) : state[field];
    }
  }
  snapshot.localStores = localStores;
  return snapshot;
}
