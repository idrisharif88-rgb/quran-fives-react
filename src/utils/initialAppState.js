import { DEFAULT_RECITER, RECITERS } from '../data/reciters';
import { DEFAULT_STEP, normalizeStep } from './stepNavigation';
import { SHARED_VERSE_GROUPS } from './surahGroups';

const integer = (value, fallback) => (Number.isInteger(value) ? value : fallback);
const number = (value, fallback) => (Number.isFinite(value) ? value : fallback);
const string = (value, fallback) => (typeof value === 'string' ? value : fallback);
const list = (value) => (Array.isArray(value) ? value : []);

// المثبّتات لكل خطوة على حدة. starredIndices القديمة (خماسيات دائماً) تُضمّ إلى الخطوة 5
function starsByStep(saved) {
  const stars = { [DEFAULT_STEP]: new Set(list(saved.starredIndices)) };
  if (saved.starredByStep && typeof saved.starredByStep === 'object') {
    for (const [key, indices] of Object.entries(saved.starredByStep)) {
      const step = normalizeStep(Number(key));
      stars[step] = stars[step] || new Set();
      list(indices).forEach((i) => stars[step].add(i));
    }
  }
  return stars;
}

function counters(saved) {
  if (list(saved.nightCounters).length > 0) return saved.nightCounters;
  // nightCounterValue: عدّاد واحد قبل تعدّد الأقسام
  return [{ id: 'counter-1', name: 'العداد', value: integer(saved.nightCounterValue, 0), limit: null }];
}

/** القيم الأولى لحالة التطبيق ممّا حُفظ على الجهاز: قيمة ناقصة أو تالفة تأخذ الافتراضي. */
export function initialAppState(saved) {
  const target = saved.stopwatchTargetSeconds;
  const group = saved.sharedGroupIndex;
  return {
    // قارئ حُذف من القائمة (مثل أصوات المرتّل القديمة) يعود للافتراضي
    activeReciter: RECITERS.some((r) => r.id === saved.activeReciter) ? saved.activeReciter : DEFAULT_RECITER,
    currentIndex: integer(saved.currentIndex, 0),
    viewMode: string(saved.viewMode, 'khmasiyat'),
    surahFivesIndex: integer(saved.surahFivesIndex, 0),
    sharedGroupIndex: Number.isInteger(group) && group >= 0 && group < SHARED_VERSE_GROUPS.length ? group : 0,
    stepSize: normalizeStep(saved.stepSize),
    starredByStep: starsByStep(saved),
    jumpInput: string(saved.jumpInput, ''),
    pageJumpInput: string(saved.pageJumpInput, ''),
    nightCounters: counters(saved),
    activeNightCounterId: string(saved.activeNightCounterId, list(saved.nightCounters)[0]?.id || 'counter-1'),
    stopwatchTargetSeconds: number(target, 60),
    stopwatchTargetInput: Number.isFinite(target) && target >= 1 ? String(target) : '60',
    stopwatchBestAvgMs: number(saved.stopwatchBestAvgMs, null),
    stopwatchBestJuzMs: number(saved.stopwatchBestJuzMs, null),
    activeAyahTest: string(saved.activeAyahTest, null),
    activePageStartsTest: string(saved.activePageStartsTest, null),
    currentPageIndex: integer(saved.currentPageIndex, 0),
    currentPageEndIndex: integer(saved.currentPageEndIndex, 0),
    starredPages: new Set(list(saved.starredPages)),
    starredPageEnds: new Set(list(saved.starredPageEnds)),
    fontSize: integer(saved.fontSize, 38),
    fontFamily: string(saved.fontFamily, "'Tajawal', sans-serif"),
    fontWeight: string(saved.fontWeight, 'bold'),
    fontColor: string(saved.fontColor, 'darkgreen'),
    sessions: list(saved.sessions),
    mushafPage: Number.isInteger(saved.mushafPage) && saved.mushafPage >= 1 ? saved.mushafPage : 1,
    quranicWondersNotes: list(saved.quranicWondersNotes),
  };
}
