import { lazy, Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { getSurahAndRange } from './utils/quranLogic';
import {
  DEFAULT_STEP,
  STEP_LABELS,
  firstIndexOfSurah,
  indexForSurahAyah,
  normalizeStep,
  totalGroups,
} from './utils/stepNavigation';
import TextDisplay from './components/TextDisplay';
import useVerseStyle from './hooks/useVerseStyle';
import CornerNav from './components/CornerNav';
import { QURAN_VERSES } from './data/quranVerses';
import { SURAH_METADATA } from './data/quranConstants';
import { SURAH_PAGE_COUNTS } from './data/surahPageCounts';
import CounterRing from './components/CounterRing';
import StopwatchBar from './components/StopwatchBar';
import CounterFivesMarks from './components/CounterFivesMarks';
import IjazatScreen from './components/ijazat/IjazatScreen';
import useIjazat from './hooks/useIjazat';
import LapSheet from './components/LapSheet';
import SavedSessionsSheet from './components/SavedSessionsSheet';
import JuzResults from './components/JuzResults';
import useStopwatch, { lapStatus } from './hooks/useStopwatch';
import CustomKeyboard from './components/CustomKeyboard';
import { useCustomKeyboard } from './hooks/useCustomKeyboard';
import { PAGE_STARTS } from './data/pageStarts';
import { PAGE_ENDS } from './data/pageEnds';
import menuMainIcon from './assets/menu-main-icon.png';
import KhmasiyatQuiz from './components/Quizzes/KhmasiyatQuiz';
import RandomAyahQuiz from './components/Quizzes/RandomAyahQuiz';
import QuranicWonders from './components/QuranicWonders'; // استيراد المكون الجديد
import SurahCountQuiz from './components/Quizzes/SurahCountQuiz';
import SurahNamesQuiz from './components/Quizzes/SurahNamesQuiz';
import UserManual from './components/UserManual';
import PageStartsQuiz from './components/Quizzes/PageStartsQuiz';
import AudioSettings from './components/AudioSettings';
import QRSync from './components/QRSync';
import SurahTransitionToast from './components/SurahTransitionToast';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { RECITERS, DEFAULT_RECITER } from './data/reciters';
import { FIQH_DATA } from './data/fiqhData';
import { getAudioUrl } from './utils/audioDownloader';
import {
  APP_STORAGE_KEY,
  LOCAL_SYNC_EVENT,
  loadStoredState,
  readSyncedLocal,
  removeStoredState,
  saveStoredState
} from './utils/persistence';
import SyncScopeList from './components/SyncScopeList';
import CounterPageHead from './components/CounterPageHead';
import KhatmaCountGlobe from './components/VerseGlobe/KhatmaCountGlobe';
import SplashSettings from './components/SplashSettings/SplashSettings';
import useSplashPrefs from './hooks/useSplashPrefs';
import { splashBackRef, replaySplash } from './utils/splashPrefs';
import ReviewRecorder from './components/ReviewRecorder/ReviewRecorder';
import GoogleBackup from './components/GoogleBackup/GoogleBackup';
import UpdatesNotebook from './components/UpdatesNotebook/UpdatesNotebook';
import ErrorLogScreen from './components/ErrorLog/ErrorLogScreen';
import SecurityLogScreen from './components/SecurityLog/SecurityLogScreen';
import Library from './components/Library/Library';
import AgentScreen from './components/Agent/AgentScreen';
import DocsScreen from './components/Docs/DocsScreen';
import AppScaleSheet from './components/AppScale/AppScaleSheet';
import ContactUs from './components/ContactUs/ContactUs';
import WelcomeScreen from './components/Welcome/WelcomeScreen';
import useAppScale from './hooks/useAppScale';
import useGoogleDailyBackup from './hooks/useGoogleDailyBackup';
import useSignOut, { REOPEN_SYNC_PANEL_KEY } from './hooks/useSignOut';
import SignOutSheet from './components/SignOut/SignOutSheet';
import DriveRestoreOffer from './components/GoogleBackup/DriveRestoreOffer';
import useHifzReminder from './hooks/useHifzReminder';
import { pushLocal, getKhitma, putKhitma, forcePushLocal, fetchRemoteInfo, fetchMe } from './utils/cloudSync';
import { reconcile, isEmptyDevice } from './utils/autoSync';
import useResumeSync from './hooks/useResumeSync';
import { logError } from './utils/errorLog';
import { SYNC_ENABLED } from './utils/syncConfig';
import { getSyncMeta, clearSyncMeta, noteLocalEdit, lastLocalEdit, getSyncBase, setSyncBase } from './utils/syncMeta';
import { readAccountStatus, saveAccountStatus } from './utils/syncAccount';
import { SESSION_STORAGE_KEYS } from './utils/deviceData';

import SyncStatusIndicator from './components/SyncStatusIndicator';
import StartupSyncPrompt from './components/StartupSyncPrompt';
import useBrowserBack, { leaveSite } from './hooks/useBrowserBack';
import CelebrationDialog from './components/CelebrationDialog';
import KhatmaProgressDialog from './components/KhatmaProgressDialog';
import useKhatmaPages from './hooks/useKhatmaPages';
import { completesKhatma, lastKhatmaTime } from './utils/khatmaPages';
import { clearReadRanges } from './utils/readRanges';
import { khatmaDoneMessage, KHATMA_DONE_TITLE, KHATMA_DONE_BUTTON } from './utils/khatmaMessage';
import usePageNavSettings from './hooks/usePageNavSettings';
import useLongPressNav from './hooks/useLongPressNav';
import useVolumeNav from './hooks/useVolumeNav';
import useHoldRepeat from './hooks/useHoldRepeat';
import PullToRefresh from './components/PullToRefresh/PullToRefresh';
import WebUpdateBar from './components/WebUpdateBar';
import WebUpdateSheet from './components/WebUpdateSheet/WebUpdateSheet';
import { openWebUpdateSheet } from './utils/webUpdate';
import CounterSectionName from './components/CounterSections/CounterSectionName';
import CounterSectionArrows from './components/CounterSections/CounterSectionArrows';
import { dayKey } from './utils/hifzSchedule';
import { hijriFromTable } from './utils/hijriDate';
import useHijriToday from './hooks/useHijriToday';
import HijriMonthsReminder from './components/HijriMonthsReminder';
import useHijriReminder from './hooks/useHijriReminder';
import { MUSHAF } from './utils/mushafEdition';
import AccountPanel from './components/AccountPanel';
import WelcomeToast from './components/WelcomeToast';
import AccountBadge from './components/AccountBadge';
import AccountDelete from './components/AccountDelete/AccountDelete';
import AccountPending from './components/AccountPending';
import AdminUsersPage from './components/AdminUsers/AdminUsersPage';
import CounterVerseSession from './components/CounterSession/CounterVerseSession';
import CounterRangePicker from './components/CounterRange/CounterRangePicker';
import useCounterRangeEdit from './hooks/useCounterRangeEdit';
import PageStartNumber from './components/PageStartNumber/PageStartNumber';
import PageNumbersToggle from './components/PageStartNumber/PageNumbersToggle';
import usePageStartNumbers from './hooks/usePageStartNumbers';
import VersesReadPage from './components/VersesRead/VersesReadPage';
import VirtuesPage from './components/Virtues/VirtuesPage';
import AmuletsPage from './components/Virtues/AmuletsPage';
import { holdCounterReturn, dropCounterReturn } from './utils/counterReturn';
import useAccount from './hooks/useAccount';
import HomeButton from './components/HomeButton';
import QuranFal from './components/QuranFal';
import QuranSearch from './components/QuranSearch';
import useAccentTheme from './hooks/useAccentTheme';
import { ACCENT_THEME_LABEL, ACCENT_THEME_NAMES, nextAccentTheme, getPageBg } from './constants/themes';
import { applySystemBars } from './utils/systemBars';
import { shareCounterResultsPdf } from './utils/counterPdf';
import { buildSessionFromLaps, sameSession } from './utils/sessions';
import { counterStart, stepDownValue } from './utils/counterStart';
import { blockEndOf, lapsOfBlock } from './data/pageBlocks';
import useVerseNotes, { cardKeyOf } from './hooks/useVerseNotes';
import useHifz from './hooks/useHifz';
import useHifzTrial from './hooks/useHifzTrial';
import useHifzContacts from './hooks/useHifzContacts';
import SectionChoice from './components/SectionChoice/SectionChoice';
import useHifzHome from './hooks/useHifzHome';
import SectionSwitchIcon from './components/SectionSwitch/SectionSwitchIcon';
import HomeFooter from './components/HomeFooter/HomeFooter';
import MoreMenuItemContent from './components/MoreMenu/MoreMenuItemContent';
import useAppSection from './hooks/useAppSection';
import { SECTION } from './utils/appSection';

// قارئ المصحف يُحمَّل عند أول فتح فقط — بياناته وخطوطه خارج الحزمة الرئيسية
const MushafReader = lazy(() => import('./components/mushaf/MushafReader'));
const HifzScreen = lazy(() => import('./components/hifz/HifzScreen'));
import { shareElementAsImage } from './utils/shareImage';
// الخطوط أوّلاً: ملفّات محلية داخل الحزمة، فلا شيء يُطلب من الشبكة
import './styles/fonts.css';
import './styles/tokens.css';
import './App.css';
// بعد App.css كي تعلو تشكيلة الذهبي على تعريفات الأخضر الافتراضية
import './styles/themes.css';
// مقاس واحد لأزرار الصفّ العلوي (بعد App.css كي يعلو عليه)
import './styles/upperActions.css';
// الشاشات القصيرة (لوحيّ أفقي): بطاقة الآيات لا تنضغط إلى لا شيء
import './styles/shortScreen.css';

// كلمة مرور حذف الختمات (قفل بسيط لمنع الحذف العَرَضي، وليست حماية أمنية)
const KHATMA_DELETE_PASSWORD = '27956';

// كلمة سر تفعيل المزامنة السحابية — معطّلة افتراضياً للجميع، تُفعَّل يدوياً بهذه الكلمة فقط

// مصفوفة بأسماء السور الـ 114
const SURAH_NAMES ="الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس".split(",");

// خماسيات السور: 1 (الفاتحة) ثم 5، 10، 15... حتى 110
const SURAH_FIVES_ORDER = [1, ...Array.from({ length: Math.floor(114 / 5) }, (_, i) => (i + 1) * 5)];

// مرجع ثابت لمجموعة فارغة: يمنع إنشاء Set جديدة في كل عرض لخطوة بلا مثبّتات
const EMPTY_STARRED = new Set();

const getPageNumberForVerse = (surah, ayah) => {
  if (!PAGE_STARTS || PAGE_STARTS.length === 0) {
    return null;
  }
  // Find the last page start that is before or at the current verse
  for (let i = PAGE_STARTS.length - 1; i >= 0; i--) {
    const pageStart = PAGE_STARTS[i];
    if (pageStart.s < surah || (pageStart.s === surah && pageStart.a <= ayah)) {
      return pageStart.page;
    }
  }
  return 1; // Default to page 1 if not found (e.g., for Surah Al-Fatiha)
};

// حساب مجاميع السور التي تشترك في نفس عدد الآيات تلقائياً
const surahVerseCounts = {};
QURAN_VERSES.forEach(v => {
  if (!surahVerseCounts[v.s] || v.a > surahVerseCounts[v.s]) {
    surahVerseCounts[v.s] = v.a;
  }
});

const countGroups = {};
Object.keys(surahVerseCounts).forEach(s => {
  const count = surahVerseCounts[s];
  if (!countGroups[count]) countGroups[count] = [];
  countGroups[count].push(Number(s));
});

const SHARED_VERSE_GROUPS = Object.keys(countGroups)
  .map(Number)
  .filter(count => countGroups[count].length > 1) // نأخذ فقط من يشتركون
  .sort((a, b) => a - b)
  .map(count => ({ count, surahs: countGroups[count] }));

const HIJRI_MONTHS_AR = ['محرم','صفر','ربيع الأول','ربيع الثاني','جمادى الأولى','جمادى الثانية','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
const HIJRI_WEEKDAYS_AR = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

// تقويم أم القرى الدقيق المدمج في النظام (بلا انحراف، يصحّح خطأ ±يوم في التقريب القديم)
const HIJRI_UMALQURA_FMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric', month: 'numeric', year: 'numeric',
});

// الهجري من جدول بدايات الأشهر المعتمد أوّلاً؛ خارجه تقويم أم القرى
function calcHijriOffline(date) {
  let day, month, year;
  const approved = hijriFromTable(date);
  if (approved) ({ day, month, year } = approved);
  else try {
    const parts = HIJRI_UMALQURA_FMT.formatToParts(date);
    const get = (t) => parts.find((p) => p.type === t)?.value;
    day = parseInt(get('day'), 10);
    month = parseInt(get('month'), 10); // 1..12
    year = parseInt(get('year'), 10);
  } catch {
    // احتياط لبيئة لا تدعم التقويم: تقريب بسيط
    const diffDays = Math.round((date.getTime() - new Date(2024, 6, 7).getTime()) / 86400000);
    const mc = Math.floor(diffDays / 29.530588853);
    day = Math.max(1, Math.floor((diffDays / 29.530588853 - mc) * 29.530588853) + 1);
    month = ((mc % 12) + 12) % 12 + 1;
    year = 1446 + Math.floor(mc / 12);
  }
  const dayName = HIJRI_WEEKDAYS_AR[date.getDay()].replace('ال', '').trim();
  return [dayName, String(day), HIJRI_MONTHS_AR[month - 1], String(year)];
}

function formatHijriTimestamp(ms) {
  const d = new Date(ms);
  const [dayName, day, month, year] = calcHijriOffline(d);
  const hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'م' : 'ص';
  const hour12 = hours % 12 || 12;
  return `${dayName} ${day} ${month} ${year} — ${hour12}:${minutes} ${period}`;
}

// الشاشات التي تقلّبها الضغطة المطوّلة وأزرار الصوت
const PAGE_NAV_VIEWS = ['khmasiyat', 'surah-fives', 'page-starts', 'page-ends', 'night-counter'];

function App() {
  const [persistedAppState] = useState(() => loadStoredState(APP_STORAGE_KEY) || {});

  // قارئ محفوظ حُذف من القائمة (مثل أصوات المرتّل القديمة) يعود للافتراضي
  const [activeReciter, setActiveReciter] = useState(() => (
    RECITERS.some(r => r.id === persistedAppState.activeReciter) ? persistedAppState.activeReciter : DEFAULT_RECITER
  ));
  const [isAudioSettingsOpen, setIsAudioSettingsOpen] = useState(false);

  // State Management: This holds our current Khmasiyat index (starts at 0)
  const [currentIndex, setCurrentIndex] = useState(() => (
    Number.isInteger(persistedAppState.currentIndex) ? persistedAppState.currentIndex : 0
  ));
  const [viewMode, setViewMode] = useState(() => (
    typeof persistedAppState.viewMode === 'string' ? persistedAppState.viewMode : 'khmasiyat'
  )); // 'khmasiyat', 'shared-verses', 'starred', 'surah-pages'
  const [surahFivesIndex, setSurahFivesIndex] = useState(() => (
    Number.isInteger(persistedAppState.surahFivesIndex) ? persistedAppState.surahFivesIndex : 0
  ));
  const [sharedGroupIndex, setSharedGroupIndex] = useState(() => {
    const saved = persistedAppState.sharedGroupIndex;
    return Number.isInteger(saved) && saved >= 0 && saved < SHARED_VERSE_GROUPS.length ? saved : 0;
  });
  // خطوة التنقّل: 1 آية بعد آية، 2 كل آيتين، 3، 5 (الخماسيات، الافتراض)، 7
  const [stepSize, setStepSize] = useState(() => normalizeStep(persistedAppState.stepSize));
  // المثبّتات لكل خطوة على حدة: المثبّت رقم ٧ في الخماسيات ليس آية المثبّت رقم ٧
  // في السباعيات. المفتاح رقم الخطوة، والقيمة مصفوفة فهارس.
  // ترحيل: starredIndices القديمة (خماسيات دائماً) تصير المفتاح 5.
  const [starredByStep, setStarredByStep] = useState(() => {
    const saved = persistedAppState.starredByStep;
    const migrated = { [DEFAULT_STEP]: new Set(Array.isArray(persistedAppState.starredIndices) ? persistedAppState.starredIndices : []) };
    if (saved && typeof saved === 'object') {
      Object.keys(saved).forEach((key) => {
        const step = normalizeStep(Number(key));
        const existing = migrated[step] || new Set();
        (Array.isArray(saved[key]) ? saved[key] : []).forEach(i => existing.add(i));
        migrated[step] = existing;
      });
    }
    return migrated;
  });
  const [activeTooltip, setActiveTooltip] = useState(null);
  const [jumpInput, setJumpInput] = useState(() => (
    typeof persistedAppState.jumpInput === 'string' ? persistedAppState.jumpInput : ''
  ));
  const [jumpError, setJumpError] = useState('');
  const [pageJumpInput, setPageJumpInput] = useState(() => (
    typeof persistedAppState.pageJumpInput === 'string' ? persistedAppState.pageJumpInput : ''
  ));
  const [pageJumpError, setPageJumpError] = useState('');
  const [nightCounters, setNightCounters] = useState(() => {
    if (Array.isArray(persistedAppState.nightCounters) && persistedAppState.nightCounters.length > 0) {
      return persistedAppState.nightCounters;
    }
    const initialValue = Number.isInteger(persistedAppState.nightCounterValue)
      ? persistedAppState.nightCounterValue
      : 0;
    return [
      {
        id: 'counter-1',
        name: 'العداد',
        value: initialValue,
        limit: null
      }
    ];
  });
  const [activeNightCounterId, setActiveNightCounterId] = useState(() => {
    if (typeof persistedAppState.activeNightCounterId === 'string') {
      return persistedAppState.activeNightCounterId;
    }
    if (Array.isArray(persistedAppState.nightCounters) && persistedAppState.nightCounters[0]?.id) {
      return persistedAppState.nightCounters[0].id;
    }
    return 'counter-1';
  });
  const [isNightCounterSettingsOpen, setIsNightCounterSettingsOpen] = useState(false);
  const [nightCounterNameInput, setNightCounterNameInput] = useState('');
  const [nightCounterValueInput, setNightCounterValueInput] = useState('0');
  const [nightCounterLimitInput, setNightCounterLimitInput] = useState('');
  // إعدادات ساعة الحفظ: الهدف لكل صفحة (ثانية) والأفضلان الشخصيان (متوسط الصفحة + زمن الجزء)
  const [stopwatchTargetSeconds, setStopwatchTargetSeconds] = useState(() => (
    Number.isFinite(persistedAppState.stopwatchTargetSeconds) ? persistedAppState.stopwatchTargetSeconds : 60
  ));
  const [stopwatchBestAvgMs, setStopwatchBestAvgMs] = useState(() => (
    Number.isFinite(persistedAppState.stopwatchBestAvgMs) ? persistedAppState.stopwatchBestAvgMs : null
  ));
  const [stopwatchBestJuzMs, setStopwatchBestJuzMs] = useState(() => (
    Number.isFinite(persistedAppState.stopwatchBestJuzMs) ? persistedAppState.stopwatchBestJuzMs : null
  ));
  const [stopwatchTargetInput, setStopwatchTargetInput] = useState(() => {
    const v = persistedAppState.stopwatchTargetSeconds;
    return Number.isFinite(v) && v >= 1 ? String(v) : '60';
  });
  const [isLapSheetOpen, setIsLapSheetOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  // التاريخ الهجري للمشهد الرئيسي: من جدول الأهلّة المعتمد محلياً، ويتجدّد كل يوم وحده
  const hijriData = useHijriToday(calcHijriOffline);
  // سجلّ الختمات خاص الآن: لا يُحفظ في الحالة المشتركة بل يُحمَّل من الخادم بعد الدخول
  const [khatmaList, setKhatmaList] = useState([]);
  // قفل الختمات: يُفتح بحساب المستخدم (useAccount) بعد تحميل سجلّه
  const [khitmaUnlocked, setKhitmaUnlocked] = useState(false);
  const [khitmaAuthError, setKhitmaAuthError] = useState('');
  const [khitmaLoading, setKhitmaLoading] = useState(false);
  const khitmaCredsRef = useRef(null);      // بيانات الدخول المعتمدة للجلسة
  const khitmaSyncReadyRef = useRef(false);  // لتفادي رفع القائمة فور تحميلها
  const khitmaBaseRef = useRef(0);           // طابع آخر نسخة سحبها الجهاز (أساس الرفع)
  const khitmaBaseVerifiedRef = useRef(false); // هل تمّ سحب ناجح؟ لا رفع قبله
  const khitmaPendingRef = useRef([]);       // تعديلات محلية بانتظار أوّل سحب ناجح
  const [showKhatmaInput, setShowKhatmaInput] = useState(false);
  const [khatmaIntentionInput, setKhatmaIntentionInput] = useState('');
  const [pendingKhatmaTime, setPendingKhatmaTime] = useState(null);
  const [isKhatmaListOpen, setIsKhatmaListOpen] = useState(false);
  const [isFiqhOpen, setIsFiqhOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);   // «دفتر التحديثات» للمالك
  const notebookBackRef = useRef(null);
  const [isErrorLogOpen, setIsErrorLogOpen] = useState(false);   // «سجل الأخطاء» للمالك
  const errorLogBackRef = useRef(null);
  const closeErrorLog = useCallback(() => setIsErrorLogOpen(false), []);
  const [isSecurityLogOpen, setIsSecurityLogOpen] = useState(false);   // «سجل الأمان» للمالك
  const securityLogBackRef = useRef(null);
  const closeSecurityLog = useCallback(() => setIsSecurityLogOpen(false), []);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);   // «المكتبة» — لمن أذن له المشرف
  const libraryBackRef = useRef(null);
  const [isAgentOpen, setIsAgentOpen] = useState(false);   // «المساعد» — لمن أذن له المشرف
  const agentBackRef = useRef(null);
  const [agentDraft, setAgentDraft] = useState('');   // سؤال جاهز للمساعد (من «وثائقي»)
  const [isDocsOpen, setIsDocsOpen] = useState(false);   // «وثائقي» — للمالك
  const docsBackRef = useRef(null);
  const [isVersesReadOpen, setIsVersesReadOpen] = useState(false);   // «الآيات المقروءة»
  const versesReadBackRef = useRef(null);
  const closeVersesRead = useCallback(() => setIsVersesReadOpen(false), []);
  const [isVirtuesOpen, setIsVirtuesOpen] = useState(false);   // «خواص السور»
  const virtuesBackRef = useRef(null);
  const closeVirtues = useCallback(() => setIsVirtuesOpen(false), []);
  const [isAmuletsOpen, setIsAmuletsOpen] = useState(false);   // «الأحراز والتعاويذ» بالصلاحية نفسها
  const amuletsBackRef = useRef(null);
  const closeAmulets = useCallback(() => setIsAmuletsOpen(false), []);
  const appScale = useAppScale();   // «حجم العرض»
  const [isScaleOpen, setIsScaleOpen] = useState(false);
  const scaleBackRef = useRef(null);
  const [isSplashSettingsOpen, setIsSplashSettingsOpen] = useState(false);
  const splashSettingsBackRef = useRef(null);
  const splashPrefs = useSplashPrefs();
  const [isContactOpen, setIsContactOpen] = useState(false);
  const contactBackRef = useRef(null);
  const welcomeBackRef = useRef(null);
  const [isIjazatOpen, setIsIjazatOpen] = useState(false);
  const ijazatBackRef = useRef(null); // يضعه IjazatScreen ما دام خارج قائمة الإجازات
  const [expandedFiqhId, setExpandedFiqhId] = useState(null);
  const [editingKhatmaId, setEditingKhatmaId] = useState(null);
  const [editKhatmaIntention, setEditKhatmaIntention] = useState('');
  const [deletingKhatmaId, setDeletingKhatmaId] = useState(null);
  const [deleteKhatmaPassword, setDeleteKhatmaPassword] = useState('');
  const [deleteKhatmaError, setDeleteKhatmaError] = useState(false);

  // إعدادات الخط
  const [isAyahMenuOpen, setIsAyahMenuOpen] = useState(false);
  const [activeAyahTest, setActiveAyahTest] = useState(() => (
    typeof persistedAppState.activeAyahTest === 'string' ? persistedAppState.activeAyahTest : null
  ));
  const [activePageStartsTest, setActivePageStartsTest] = useState(() => (
    typeof persistedAppState.activePageStartsTest === 'string' ? persistedAppState.activePageStartsTest : null
  ));
  const [isPageStartsMenuOpen, setIsPageStartsMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [pageStartsData, setPageStartsData] = useState([]);
  const [isPageStartsLoading, setIsPageStartsLoading] = useState(false);
  const [pageStartsError, setPageStartsError] = useState('');
  const [currentPageIndex, setCurrentPageIndex] = useState(() => (
    Number.isInteger(persistedAppState.currentPageIndex) ? persistedAppState.currentPageIndex : 0
  ));
  const [pageEndsData, setPageEndsData] = useState([]);
  const [isPageEndsLoading, setIsPageEndsLoading] = useState(false);
  const [pageEndsError, setPageEndsError] = useState('');
  const [currentPageEndIndex, setCurrentPageEndIndex] = useState(() => (
    Number.isInteger(persistedAppState.currentPageEndIndex) ? persistedAppState.currentPageEndIndex : 0
  ));
  const [starredPages, setStarredPages] = useState(() => (
    new Set(Array.isArray(persistedAppState.starredPages) ? persistedAppState.starredPages : [])
  ));
  const [starredPageEnds, setStarredPageEnds] = useState(() => (
    new Set(Array.isArray(persistedAppState.starredPageEnds) ? persistedAppState.starredPageEnds : [])
  ));
  const [isFontMenuOpen, setIsFontMenuOpen] = useState(false);
  const [fontSize, setFontSize] = useState(() => (
    Number.isInteger(persistedAppState.fontSize) ? persistedAppState.fontSize : 38
  ));
  const [fontFamily, setFontFamily] = useState(() => (
    typeof persistedAppState.fontFamily === 'string' ? persistedAppState.fontFamily : "'Tajawal', sans-serif"
  ));
  const [fontWeight, setFontWeight] = useState(() => (
    typeof persistedAppState.fontWeight === 'string' ? persistedAppState.fontWeight : 'bold'
  ));
  const [fontColor, setFontColor] = useState(() => (
    typeof persistedAppState.fontColor === 'string' ? persistedAppState.fontColor : 'darkgreen'
  ));
  // يتبع الوضع الليلي وضع النظام الداكن تلقائياً؛ وزرّ «الوضع الليلي» يقلبه يدوياً
  const [isNightMode, setIsNightMode] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [accentTheme, setAccentTheme] = useAccentTheme(persistedAppState.accentTheme);
  const [isSavedSessionsOpen, setIsSavedSessionsOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [isKhatmaCongratsOpen, setIsKhatmaCongratsOpen] = useState(false); // تهنئة إتمام آخر صفحة في العدّاد
  const closeKhatmaCongrats = useCallback(() => setIsKhatmaCongratsOpen(false), []);
  const [isKhatmaProgressOpen, setIsKhatmaProgressOpen] = useState(false); // تقدّم الختمة ومعدّل الختمات (من دائرة «ختماتي»)
  const closeKhatmaProgress = useCallback(() => setIsKhatmaProgressOpen(false), []);
  // المكتبة و«وثائقي» تُفتحان من «المزيد»: الإغلاق يعود إليها لا إلى الخماسيات (ملاحظتا التجربة 2 و3)
  const closeLibrary = useCallback(() => { setIsLibraryOpen(false); setIsMoreMenuOpen(true); }, []);
  const closeDocs = useCallback(() => { setIsDocsOpen(false); setIsMoreMenuOpen(true); }, []);
  // جلسات الجزء (المصدر: محلي، append-only، تُرفع مع المزامنة)
  const [sessions, setSessions] = useState(() => (
    Array.isArray(persistedAppState.sessions) ? persistedAppState.sessions : []
  ));
  const [activeResultSession, setActiveResultSession] = useState(null);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const liveCardLinkRef = useRef(null);  // بطاقة الجزء الجارية في العداد ↔ نسختها في المحفوظات (وقت الانتهاء + أوّل صفحة)
  // المصحف: آخر صفحة مقروءة تُحفظ وتُستعاد
  const [isMushafOpen, setIsMushafOpen] = useState(false);
  const [mushafPage, setMushafPage] = useState(() => (
    Number.isInteger(persistedAppState.mushafPage) && persistedAppState.mushafPage >= 1 ? persistedAppState.mushafPage : 1
  ));
  const mushafBackRef = useRef(null);    // يضعه MushafReader حين تكون نافذة الانتقال مفتوحة
  // برنامج الحفظ: حالته تُحفظ وتُزامن مع بقية التطبيق
  const hifz = useHifz(persistedAppState.hifz);
  // حفظٌ لما يُزامَن خارج حالة التطبيق (اختبار، سرعة تشغيل) يعيد اللقطة والرفع
  const [localSyncTick, setLocalSyncTick] = useState(0);
  useEffect(() => {
    const bump = () => setLocalSyncTick((n) => n + 1);
    window.addEventListener(LOCAL_SYNC_EVENT, bump);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, bump);
  }, []);
  const hifzTrial = useHifzTrial();   // وضع التجربة للمشرف: برنامج منفصل على الجهاز، لا يُزامَن
  const hifzContacts = useHifzContacts(persistedAppState.hifzContacts);
  const webUpdateBackRef = useRef(null); // نافذة «تحديث الموقع»
  const celebrationBackRef = useRef(null); // نافذة تهنئة مفتوحة (نتيجة اختبار، ختمة) — تضع هنا دالّة إغلاقها
  const hifzBackRef = useRef(null);      // يضعه HifzScreen حين يكون فوقه شيء مفتوح
  const cornerNavBackRef = useRef(null); // يضعه CornerNav حين تكون قائمة السور أو الخطوة مفتوحة
  const counterSessionBackRef = useRef(null); // CounterVerseSession: آية البدء والتوقّف
  const counterSwitchRef = useRef(null); // CounterVerseSession: «أين توقّفت؟» قبل تبديل القسم
  const counterMarksBackRef = useRef(null); // يضعه CounterFivesMarks حين تكون قائمة «…» مفتوحة
  const reviewRecordingsBackRef = useRef(null); // يضعه ReviewRecorder حين تكون «تسجيلات المراجعة» مفتوحة
  const returnToCounterRef = useRef(false); // خماسية فُتحت من أيقونات العدّاد: الرجوع يعيد إليه
  const resumeStopwatchRef = useRef(false); // والساعة كانت تعمل عند فتحها: تُستأنف مع الرجوع
  const [quranicWondersNotes, setQuranicWondersNotes] = useState(() => (
    Array.isArray(persistedAppState.quranicWondersNotes) ? persistedAppState.quranicWondersNotes : []
  ));
  // ملاحظات الآيات المكتوبة باليد (ظهر البطاقة) — مفتاحها سورة:آية
  const pageStartNumbers = usePageStartNumbers();   // «بدايات الصفحات»: رقم الآية ظاهر دائماً أو باللمس
  const verseStyle = useVerseStyle();   // بطاقة الآيات: نصّ أو مصحف مدني
  const { verseNotes, saveNote: saveVerseNote, mergeNotes: mergeVerseNotes, flippedCardKey, setFlippedCardKey } = useVerseNotes(persistedAppState.verseNotes);
  const [activeSurahNamesQuiz, setActiveSurahNamesQuiz] = useState(false);
  const [isUserManualOpen, setIsUserManualOpen] = useState(false);
  // مرساة الموضع قبل دخول مراجعة المثبتات { mode, index } للعودة إليه لاحقاً
  const [reviewAnchor, setReviewAnchor] = useState(null);
  // مؤشّر تحميل أثناء توليد صورة الختمة (PNG) قبل المشاركة
  const [isPreparingShare, setIsPreparingShare] = useState(false);
  const [isQRSyncOpen, setIsQRSyncOpen] = useState(false);
  const [isFalOpen, setIsFalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  // حساب واحد يفتح المزامنة وسجلّ الختمات معاً؛ المزامنة تعمل ما دام المستخدم داخلاً
  const auth = useAccount();
  const { account, signOut } = auth;
  const appSection = useAppSection(account);
  const isHifzOpen = appSection.isHifz;   // قسم الحفظ: شاشته هي التطبيق
  useHifzReminder({ enabled: isHifzOpen, hasProgram: Boolean(hifz.program), todayDone: Boolean(hifz.plan?.complete) });
  // حالة الحساب على الخادم: { approved, admin }. الحساب الجديد لا يزامن قبل موافقة المشرف.
  const [accountStatus, setAccountStatus] = useState(readAccountStatus);   // آخر حالة معروفة، تعمل بلا شبكة
  useGoogleDailyBackup(Boolean(accountStatus?.googleBackup));
  // «فقهيات» محتوى خاص بالمالك: لا يظهر لغير حسابه
  const isOwner = Boolean(account && accountStatus?.admin);
  // بلا حساب لا خروج يُبدَّل به، فالتنقّل مفتوح للزائر
  const canSwitchSection = !account || Boolean(accountStatus?.sectionSwitch);
  const khatmaPages = useKhatmaPages();   // الصفحات المنقورة في العدّادات: مصدر تقدّم الختمة
  const canVirtues = Boolean(account && (accountStatus?.virtues || accountStatus?.admin));   // «خواص السور» بإذن المشرف، والمالك دائماً (ولو كان الخادم أقدم)
  const canAgent = Boolean(account && (accountStatus?.agent || accountStatus?.admin));   // «المساعد» بإذن المشرف، والمالك دائماً
  // ميزات المالك تُفتح لغيره بإذن في «المستخدمون» (2026-12-14)؛ السجلّان يبقيان للمالك
  const canDocs = Boolean(account && (accountStatus?.docs || accountStatus?.admin));
  const canNotebook = Boolean(account && (accountStatus?.notebook || accountStatus?.admin));
  const canFiqh = Boolean(account && (accountStatus?.fiqh || accountStatus?.admin));
  const canLibrary = Boolean(account && accountStatus?.library);   // «المكتبة» بإذن المشرف (والمشرف دائماً)   // بإذن المشرف: حفظ ⇄ خماسيات بلا خروج
  const hifzHome = useHifzHome();
  const hijriReminder = useHijriReminder(isOwner);   // المشرف: إضافة بدايات الأشهر الهجرية كل شهر
  const ijazatStore = useIjazat(persistedAppState.ijazat);   // إجازاتي: تُزامَن مع الحساب
  const [syncCheckNonce, setSyncCheckNonce] = useState(0);   // يعيد فحص الفتح («تحقّق الآن»)
  const [isAdminUsersOpen, setIsAdminUsersOpen] = useState(false);
  const adminUsersBackRef = useRef(null); // يضعه AdminUsersPage ما دامت صفحة حساب مفتوحة
  const syncUnlocked = Boolean(account);
  // «الدخول بحساب آخر» يعيد التحميل بعد مسح الجهاز، ثم تُفتح اللوحة على نموذج الدخول
  const [isSyncPanelOpen, setIsSyncPanelOpen] = useState(() => {
    try {
      const reopen = sessionStorage.getItem(REOPEN_SYNC_PANEL_KEY) === '1';
      sessionStorage.removeItem(REOPEN_SYNC_PANEL_KEY);
      return reopen;
    } catch { return false; }
  });
  // المزامنة اليدوية بخطوتين: تأكيد قبل التنفيذ، ونتيجة صريحة بعده
  // «زامن الآن» في لوحة المزامنة: نتيجة آخر ضغطة { ok, text }
  const [syncNowResult, setSyncNowResult] = useState(null);
  const [remoteSyncInfo, setRemoteSyncInfo] = useState(null);       // معلومات الخادم للعرض
  // قرار المزامنة عند الفتح: يُعرض عند اختلاف نسخة السحابة، ولا شيء يُطبَّق قبله
  const [startupSyncChoice, setStartupSyncChoice] = useState(null); // { remoteUpdatedAt, localUpdatedAt }
  const [startupSyncBusy, setStartupSyncBusy] = useState(null);     // 'push' | 'pull' | null
  const [startupSyncError, setStartupSyncError] = useState('');
  const [counterConfirm, setCounterConfirm] = useState({ type: null, id: null });
  const [surahToast, setSurahToast] = useState(null);
  const [isKhRevealed, setIsKhRevealed] = useState(false);
  const [isPageRevealed, setIsPageRevealed] = useState(false);
  const [isPageEndRevealed, setIsPageEndRevealed] = useState(false);

  const actionButtonsRef = useRef(null);
  const audioRef = useRef(null);
  const nightCounterAudioCtxRef = useRef(null);
  const navAudioCtxRef = useRef(null);
  const lastKhmasiyatIndexRef = useRef(currentIndex);
  const skipKhmasiyatNavSoundRef = useRef(true);
  const lastPageIndexRef = useRef(currentPageIndex);
  const skipPageNavSoundRef = useRef(true);
  const lastSurahFivesIndexRef = useRef(surahFivesIndex);
  const skipSurahFivesNavSoundRef = useRef(true);
  const moreMenuRef = useRef(null);
  const pageStartsMenuRef = useRef(null);
  const ayahMenuRef = useRef(null);
  const swipeStartRef = useRef(null);
  const backHandlerRef = useRef();
  const prevSurahRef = useRef(null);
  const skipSurahToastRef = useRef(true);
  const cloudSyncReadyRef = useRef(false);
  const cloudPushSeqRef = useRef(0);
  const cloudPushBusyRef = useRef(false);   // رفعة جارية — لا نطلق ثانية بالتوازي
  const signOutBackRef = useRef(null);      // يضعه useSignOut ما دامت خطوات الخروج مفتوحة
  const driveOfferBackRef = useRef(null);   // يضعه DriveRestoreOffer ما دام معروضاً
  const noteEditorBackRef = useRef(null);   // يضعه VerseNoteEditor ما دامت نافذة التفسير مفتوحة
  const cloudPushPendingRef = useRef(null); // آخر لقطة وصلت أثناء الانشغال، تُرفع بعده
  const lastSnapshotRef = useRef(null);
  const accountSignOut = useSignOut({
    account, signOut, status: accountStatus, snapshotRef: lastSnapshotRef,
    serverReadyRef: cloudSyncReadyRef, pushBusyRef: cloudPushBusyRef, backRef: signOutBackRef,
  });

  // ─── الخطوة الحالية: العدد الكلّي للمجموعات ومثبّتات هذه الخطوة ───
  const TOTAL_GROUPS = totalGroups(stepSize);
  const stepName = STEP_LABELS[stepSize];
  const starredIndices = starredByStep[stepSize] || EMPTY_STARRED;

  // واجهة setStarredIndices القديمة نفسها (تقبل دالّة أو Set)، لكنّها تكتب
  // في خانة الخطوة النشطة فقط — فتبقى بقيّة الشيفرة كما هي بلا تعديل.
  const setStarredIndices = (updater) => {
    setStarredByStep(prev => {
      const current = prev[stepSize] || EMPTY_STARRED;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [stepSize]: next };
    });
  };

  // تبديل الخطوة مع الحفاظ على موضع القراءة: نحوّل (سورة + آية) الحالية
  // إلى أقرب مجموعة تقابلها في الخطوة الجديدة بدل القفز لفهرس عشوائي.
  const handleStepChange = (nextStepRaw) => {
    const nextStep = normalizeStep(nextStepRaw);
    if (nextStep === stepSize) return;
    const here = getSurahAndRange(currentIndex, stepSize);
    setCurrentIndex(here.surah ? indexForSurahAyah(here.surah, here.end, nextStep) : 0);
    setStepSize(nextStep);
    setReviewAnchor(null);   // المرساة محسوبة بفهارس الخطوة السابقة
    setJumpInput('');
    setJumpError('');
  };

  // أيقونة آية من أيقونات العدّاد (5، 10، 15…): الانتقال إلى خماسيتها، وزرّ الرجوع يعيد إلى العدّاد.
  // الخطوة تصير 5 (الأيقونات خماسيات) فيُحسب الفهرس بها
  // مغادرة القراءة إلى أيّ شاشة أخرى تُسقط العودة إلى العدّاد
  useEffect(() => {
    if (viewMode !== 'khmasiyat') {
      if (viewMode !== 'night-counter') dropCounterReturn();
      returnToCounterRef.current = false;
      resumeStopwatchRef.current = false;
    }
  }, [viewMode]);
  const openFivesFromCounter = ({ surah, ayah }) => {
    resumeStopwatchRef.current = stopwatch.isRunning;
    holdCounterReturn();
    stopwatch.leaveScreen();
    if (stepSize !== DEFAULT_STEP) {
      setStepSize(DEFAULT_STEP);
      setReviewAnchor(null);   // المرساة محسوبة بفهارس الخطوة السابقة
    }
    setCurrentIndex(indexForSurahAyah(surah, ayah, DEFAULT_STEP));
    setViewMode('khmasiyat');
    returnToCounterRef.current = true;
  };

  // مطلع الصفحة فوق دائرة العدّاد: يفتح آيته نفسها في الخماسيات بخطوة 1 (طلب المالك 2026-12-06)،
  // والرجوع إلى العدّاد يعيد الخطوة السابقة محوَّلةً بالسورة والآية (restoreStepRef).
  const restoreStepRef = useRef(null);
  const openVerseFromCounter = (page) => {
    const start = PAGE_STARTS[page - 1];
    if (!start) return;
    resumeStopwatchRef.current = stopwatch.isRunning;
    holdCounterReturn();
    stopwatch.leaveScreen();
    if (stepSize !== 1) {
      restoreStepRef.current = restoreStepRef.current ?? stepSize;
      setStepSize(1);
      setReviewAnchor(null);   // المرساة محسوبة بفهارس الخطوة السابقة
    }
    setCurrentIndex(indexForSurahAyah(start.s, start.a, 1));
    setViewMode('khmasiyat');
    returnToCounterRef.current = true;
  };
  const restoreCounterStep = () => {
    const prev = restoreStepRef.current;
    if (prev == null) return;
    restoreStepRef.current = null;
    const here = getSurahAndRange(currentIndex, stepSize);
    setCurrentIndex(here.surah ? indexForSurahAyah(here.surah, here.end, prev) : 0);
    setStepSize(prev);
    setReviewAnchor(null);
  };

  // الانتقال إلى أوّل مجموعة في سورة (أوّل خماسية عند الخطوة 5)
  const handleSurahJump = (surahNumber) => {
    const target = firstIndexOfSurah(surahNumber, stepSize);
    if (target === null) return;
    setCurrentIndex(target);
    setViewMode('khmasiyat');
  };

  const starredArray = Array.from(starredIndices).sort((a, b) => a - b);
  const starredPagesArray = Array.from(starredPages).sort((a, b) => a - b);
  const starredPageEndsArray = Array.from(starredPageEnds).sort((a, b) => a - b);

  const isPageStartsMode = viewMode === 'page-starts' || viewMode === 'page-starred';
  const isPageEndsMode = viewMode === 'page-ends' || viewMode === 'page-ends-starred';

  // موضع المرساة الحالي حسب الوضع، وشرط ظهور زر العودة لموضع ما قبل المراجعة
  const indexForReviewMode = (mode) => (
    mode === 'khmasiyat' ? currentIndex : mode === 'page-starts' ? currentPageIndex : currentPageEndIndex
  );
  const showReturnToAnchor = Boolean(
    reviewAnchor &&
    viewMode === reviewAnchor.mode &&
    indexForReviewMode(reviewAnchor.mode) !== reviewAnchor.index
  );

  const handleReturnToAnchor = () => {
    if (!reviewAnchor) return;
    if (reviewAnchor.mode === 'khmasiyat') setCurrentIndex(reviewAnchor.index);
    else if (reviewAnchor.mode === 'page-starts') setCurrentPageIndex(reviewAnchor.index);
    else if (reviewAnchor.mode === 'page-ends') setCurrentPageEndIndex(reviewAnchor.index);
    setReviewAnchor(null);
  };

  // زر «آخر آية»: يظهر بين حقل الإدخال وشريط النسبة، يعيدك لموضعك قبل مراجعة المثبتات
  const renderReturnToAnchor = () => (
    showReturnToAnchor ? (
      <div className="last-verse-bar">
        <button type="button" className="last-verse-btn" onClick={handleReturnToAnchor}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span>آخر آية</span>
        </button>
      </div>
    ) : null
  );

  // إلغاء المرساة عند العودة لموضعها يدوياً أو مغادرة أقسام المراجعة لقسم آخر
  useEffect(() => {
    if (!reviewAnchor) return;
    const listMode = reviewAnchor.mode === 'khmasiyat' ? 'starred'
      : reviewAnchor.mode === 'page-starts' ? 'page-starred' : 'page-ends-starred';
    if (viewMode !== reviewAnchor.mode && viewMode !== listMode) {
      setReviewAnchor(null);
      return;
    }
    if (viewMode === reviewAnchor.mode && indexForReviewMode(reviewAnchor.mode) === reviewAnchor.index) {
      setReviewAnchor(null);
    }
  }, [viewMode, currentIndex, currentPageIndex, currentPageEndIndex]); // eslint-disable-line react-hooks/exhaustive-deps
  const isNightCounterMode = viewMode === 'night-counter';
  const isSurahFivesMode = viewMode === 'surah-fives';
  const clampedSurahFivesIndex = Math.min(
    Math.max(surahFivesIndex, 0),
    SURAH_FIVES_ORDER.length - 1
  );
  const surahFivesSurahNumber = SURAH_FIVES_ORDER[clampedSurahFivesIndex];
  const surahFivesSurahName = SURAH_NAMES[surahFivesSurahNumber - 1];
  const activeNightCounter = nightCounters.find(counter => counter.id === activeNightCounterId) || nightCounters[0];

  // ساعة الحفظ: الهدف بالمللي ثانية + منطق التوقيت/الجولات/الأجزاء
  const targetMs = Math.max(1, stopwatchTargetSeconds) * 1000;
  const stopwatch = useStopwatch({
    onJuzComplete: useCallback(({ ms, avgPerPage, complete }) => {
      // الأفضلان الشخصيان من جزء كامل فقط — جزء ناقص الصفحات لا يصير «الأسرع»
      if (complete) {
        setStopwatchBestJuzMs(prev => (prev == null ? ms : Math.min(prev, ms)));
        setStopwatchBestAvgMs(prev => (prev == null ? avgPerPage : Math.min(prev, avgPerPage)));
      }
    }, []),
    onBlockComplete: useCallback(({ laps, startedAt }) => {
      // بطاقة كل جزء (صفحاته وحدها): تُحفظ في المحفوظات وتُفتح
      const session = buildSessionFromLaps(laps, startedAt, Date.now());
      if (session) {
        liveCardLinkRef.current = session;
        setSessions(prev => [...prev, session]);
        setActiveResultSession(session);
        setIsResultsOpen(true);
      }
    }, []),
  });
  const applyStopwatchTarget = useCallback(() => {
    const n = parseInt(stopwatchTargetInput, 10);
    const clamped = Number.isFinite(n) && n >= 1 ? Math.min(n, 600) : 60;
    setStopwatchTargetSeconds(clamped);
    setStopwatchTargetInput(String(clamped));
  }, [stopwatchTargetInput]);

  // فتح شاشة النتائج (من صندوق الوقت) بجلسة حيّة من جولات الجزء الجاري وحده
  const handleOpenResults = useCallback(() => {
    const lastLap = stopwatch.laps[stopwatch.laps.length - 1];
    const currentBlockLaps = lastLap ? lapsOfBlock(stopwatch.laps, blockEndOf(lastLap.page)) : [];
    let session = buildSessionFromLaps(currentBlockLaps, null, null);
    // بطاقة هذا الجزء حُفظت من قبل: تأخذ هويّتها من نسختها في المحفوظات
    const link = liveCardLinkRef.current;
    const archived = session && link && blockEndOf(link.startPage) === blockEndOf(session.startPage)
      ? sessions.find(s => sameSession(s, link)) : null;
    if (archived) session = { ...session, startPage: archived.startPage, finishedAt: archived.finishedAt };
    if (session) {
      setActiveResultSession(session);
      setIsResultsOpen(true);
    } else {
      setIsLapSheetOpen(true);
    }
  }, [stopwatch.laps, sessions]);

  // مشاركة نتيجة العداد كملف PDF (مسار أندرويد الأصلي عبر Capacitor)
  const handleShareCounterPdf = useCallback(() => {
    const completedMs = stopwatch.laps.reduce((sum, l) => sum + l.ms, 0);
    shareCounterResultsPdf({
      laps: stopwatch.laps,
      juzTimes: stopwatch.juzTimes,
      totalMs: completedMs,
    });
  }, [stopwatch.laps, stopwatch.juzTimes]);

  // فتح جلسة محفوظة من قائمة المحفوظات — تبقى القائمة مفتوحة تحت البطاقة
  // كي يعود زرّ الرجوع إليها بدل القفز إلى الرئيسية
  const handleOpenSavedSession = useCallback((session) => {
    setActiveResultSession(session);
    setIsResultsOpen(true);
  }, []);

  // إغلاق المحفوظات يعيد القائمة التي فُتحت منها
  const closeSavedSessions = useCallback(() => {
    setIsSavedSessionsOpen(false);
    setIsMoreMenuOpen(true);
  }, []);

  // حذف جلسة محفوظة من القائمة
  const handleDeleteSavedSession = useCallback((session) => {
    setSessions(prev => prev.filter(s => s !== session));
  }, []);

  // ─── جلسات الجزء: حفظ/حذف/مشاركة/مدينة ───
  const handleSaveSession = useCallback((session) => {
    liveCardLinkRef.current = session;
    setSessions(prev => {
      const exists = prev.some(s => sameSession(s, session));
      if (!exists) return [...prev, session];
      return prev.map(s => (sameSession(s, session) ? { ...s, bookmarked: !s.bookmarked } : s));
    });
  }, []);

  const handleDeleteSession = useCallback((session) => {
    setSessions(prev => prev.filter(s => !sameSession(s, session)));
    setActiveResultSession(null);
    setIsResultsOpen(false);
  }, []);

  const handleShareSession = useCallback((session) => {
    const el = document.querySelector('.jz-card');
    shareElementAsImage(el, `juz-${session.juzNumber}`);
  }, []);



  useEffect(() => {
    if (isPageStartsMode || isPageEndsMode) setIsFontMenuOpen(false);
  }, [isPageStartsMode, isPageEndsMode]);

  useEffect(() => {
    if (surahFivesIndex < 0 || surahFivesIndex >= SURAH_FIVES_ORDER.length) {
      setSurahFivesIndex(Math.min(Math.max(surahFivesIndex, 0), SURAH_FIVES_ORDER.length - 1));
    }
  }, [surahFivesIndex]);

  useEffect(() => {
    if (!nightCounters.length) {
      setNightCounters([{
        id: 'counter-1',
        name: 'العداد',
        value: 0,
        limit: null
      }]);
      setActiveNightCounterId('counter-1');
      return;
    }
    // معرّف العدّاد النشط قد يشير إلى عدّاد محذوف: الشاشة تعرض الأول احتياطاً بينما الضغط
    // يحدّث المعرّف الضائع فلا يتحرّك الرقم. نعيده إلى عدّاد موجود
    if (!nightCounters.some(counter => counter.id === activeNightCounterId)) {
      setActiveNightCounterId(nightCounters[0].id);
    }
  }, [activeNightCounterId, nightCounters]);

  useEffect(() => {
    if (!activeNightCounter) return;
    setNightCounterNameInput(activeNightCounter.name || '');
    setNightCounterValueInput(String(activeNightCounter.value ?? 0));
    setNightCounterLimitInput(
      Number.isInteger(activeNightCounter.limit) ? String(activeNightCounter.limit) : ''
    );
  }, [activeNightCounterId, activeNightCounter]);

  // المزامنة التلقائية (autoSync.js): عند الفتح، وعند العودة إلى التطبيق، وبالسحب للتحديث.
  // تحدّث صلاحيات الحساب (fetchMe) ثم تدمج نسختي الجهاز والسحابة بلا سؤال. جهاز بلا محتوى
  // لا يرفع شيئاً؛ والسؤال الوحيد الباقي بيانات حساب آخر فوق سحابة فارغة (emptyCloud).
  // تعيد true حين تمّت المزامنة (لزرّ «زامن الآن»)
  const runSyncCheck = async (isCancelled = () => false) => {
    if (!SYNC_ENABLED || !syncUnlocked) return;
    // رفعة جارية: ننتظرها، فعمليّتان معاً تصطدمان بـ409
    for (let i = 0; i < 50 && cloudPushBusyRef.current; i++) await new Promise(r => setTimeout(r, 200));
    cloudPushBusyRef.current = true;
    setIsSyncing(true);
    try {
      const me = await fetchMe();
      if (isCancelled()) return;
      setAccountStatus(me);
      saveAccountStatus(me);
      // بانتظار موافقة المشرف: لا مزامنة ولا علامة فشل — التطبيق يعمل محلياً
      if (!me.approved) {
        cloudSyncReadyRef.current = false;
        setSyncFailed(false);
        return;
      }
      const snapshot = lastSnapshotRef.current ?? loadStoredState(APP_STORAGE_KEY);
      const result = await reconcile(snapshot);
      if (result === 'reload') { window.location.reload(); return; }   // لا await بين الكتابة وإعادة التحميل
      if (isCancelled()) return;
      if (result === 'emptyCloud') { cloudSyncReadyRef.current = false; setStartupSyncChoice({ emptyCloud: true }); return; }
      cloudSyncReadyRef.current = true;
      setSyncFailed(false);
      return true;
    } catch (e) {
      if (isCancelled()) return;
      // الخادم رفض بيانات الدخول: نُخرج الحساب ليُطلب الدخول من جديد (401 وحده)
      if (e?.status === 401) { signOut(); return; }
      logError('sync', e, 'runSyncCheck');
      // فشل الفحص: لا رفع قبل أن يعرف الجهاز حالة الخادم، وإلا كتب نسخة قديمة فوق الأحدث
      cloudSyncReadyRef.current = false;
      setSyncFailed(true);
    } finally {
      cloudPushBusyRef.current = false;
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    // المزامنة لا تعمل إلا بعد دخول المستخدم بحسابه (syncUnlocked)
    if (!SYNC_ENABLED || !syncUnlocked) {
      cloudSyncReadyRef.current = false;
      setStartupSyncChoice(null);
      setSyncFailed(false);
      // خروج فعلي يمسح الحالة؛ نسخة بلا مزامنة (SYNC_ENABLED=false) تُبقي آخر حالة معروفة
      if (!syncUnlocked) { setAccountStatus(null); saveAccountStatus(null); }
      return;
    }
    let cancelled = false;
    runSyncCheck(() => cancelled);
    return () => { cancelled = true; };
  }, [syncUnlocked, syncCheckNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  // العودة إلى التطبيق من الخلفية: فحص جديد (ما كتبه جهاز آخر، وصلاحيات منحها المالك)
  useResumeSync(() => setSyncCheckNonce(n => n + 1));

  // ─── تنفيذ قرار المزامنة عند الفتح ───

  // «ابدأ حسابي فارغاً»: تُمسح بيانات الحساب السابق من هذا الجهاز وحده ثم يُعاد التحميل
  const handleStartupFresh = () => {
    removeStoredState(APP_STORAGE_KEY);
    clearSyncMeta();
    window.location.reload();
  };

  const handleStartupPush = async () => {
    if (startupSyncBusy) return;
    if (!lastSnapshotRef.current) {   // لا نرفع حالة فارغة فوق السحابة
      setStartupSyncError('لا توجد حالة جاهزة للرفع بعد — أعد المحاولة بعد لحظة');
      return;
    }
    setStartupSyncBusy('push');
    setStartupSyncError('');
    try {
      const updatedAt = await forcePushLocal(lastSnapshotRef.current);
      cloudSyncReadyRef.current = true;   // الجهاز والخادم متطابقان الآن
      setSyncFailed(false);
      setRemoteSyncInfo({ updatedAt, hasState: true, inSync: true });
      setStartupSyncChoice(null);
    } catch (e) {
      setStartupSyncError(e?.status === 401 ? 'بيانات الدخول غير مقبولة' : 'تعذّر الرفع — تحقّق من الاتصال');
    } finally {
      setStartupSyncBusy(null);
    }
  };

  // «لاحقاً»: نغلق النافذة ويبقى cloudSyncReadyRef معطّلاً، فلا يُرفع شيء ولا
  // يُكتب فوق شيء. المؤشّر يظهر متعثّراً وزرّه يعيد فتح القرار.
  const handleStartupLater = () => {
    setStartupSyncChoice(null);
    setStartupSyncError('');
    setSyncFailed(true);
  };

  // رفع موحّد للسحابة مع حارس تسلسل: آخر عملية رفع فقط هي التي تتحكّم بحالة الواجهة،
  // فلا يكتب رفعٌ قديم فاشل فوق نجاح رفعٍ أحدث (يمنع رسالة «لم تتم» الكاذبة).
  const runCloudPush = (snapshot) => {
    if (!SYNC_ENABLED || !syncUnlocked || !snapshot) return;
    if (isEmptyDevice(snapshot)) return;   // جهاز بلا محتوى لم يزامن قط: لا يرفع شيئاً أبداً
    // رفعة واحدة في كل لحظة: التوازي على شبكة بطيئة كان يجعل الرفعة الثانية
    // تصطدم بـ409 من الأولى (أساسها صار قديماً) فتتعطّل المزامنة بلا سبب حقيقي
    if (cloudPushBusyRef.current) { cloudPushPendingRef.current = snapshot; return; }
    cloudPushBusyRef.current = true;
    const token = ++cloudPushSeqRef.current;
    setIsSyncing(true);
    pushLocal(snapshot)
      .then(() => { if (token === cloudPushSeqRef.current) setSyncFailed(false); })
      .catch((e) => {
        // تعارض: جهاز آخر كتب بعدنا. يُدمج تلقائياً بعد انتهاء هذه الرفعة (runSyncCheck)
        if (e?.status === 409) { cloudPushPendingRef.current = null; setSyncCheckNonce(n => n + 1); return; }
        if (e?.status !== 401 && e?.status !== 403) logError('sync', e, 'runCloudPush');
        if (e?.status === 401) signOut();   // الخادم رفض بيانات الدخول
        if (e?.status === 403) setSyncCheckNonce(n => n + 1);   // سُحبت الموافقة: أعد فحص الحالة
        if (token === cloudPushSeqRef.current) setSyncFailed(true);
        cloudPushPendingRef.current = null; // بعد الفشل لا نكرّر تلقائياً — المعالجة يدوية
      })
      .finally(() => {
        cloudPushBusyRef.current = false;
        if (token === cloudPushSeqRef.current) setIsSyncing(false);
        // ما تجمّع أثناء الانشغال يُرفع الآن بأساس محدّث من الرفعة السابقة
        const pending = cloudPushPendingRef.current;
        cloudPushPendingRef.current = null;
        if (pending) runCloudPush(pending);
      });
  };

  // إعادة المحاولة يدوياً: إن لم يكتمل الفحص الأوّلي (أو حدث تعارض) نفحص أوّلاً،
  // فلا يُرفع شيء قبل أن يعرف الجهاز حالة الخادم. وإن كانت السحابة مختلفة أعدنا
  // عرض القرار بدل السحب فوق الحالة المحلية.
  const handleSyncRetry = async () => {
    if (isSyncing || startupSyncBusy) return;
    await runSyncCheck();
  };

  // بعد الدخول تُغلق لوحة المزامنة ليظهر الترحيب (WelcomeToast) على الشاشة الرئيسية
  const wasSignedInRef = useRef(Boolean(account));
  useEffect(() => {
    if (account && !wasSignedInRef.current) setIsSyncPanelOpen(false);
    wasSignedInRef.current = Boolean(account);
  }, [account]);

  const closeSyncPanel = () => {
    mainKeyboard.closeKeyboard();
    setIsSyncPanelOpen(false);
    auth.cancelPending();
    setSyncNowResult(null);
  };

  // «زامن الآن»: المزامنة التلقائية نفسها (runSyncCheck) بضغطة، ثمّ حالة الخادم من جديد.
  // لا رفع ولا تنزيل يدويّان بعد اليوم: الدمج يحسم الاختلاف (autoSync.js).
  const handleSyncNow = async () => {
    if (isSyncing) return;
    setSyncNowResult(null);
    const ok = await runSyncCheck();
    setSyncNowResult(ok ? { ok: true, text: 'تمّت المزامنة ✓' } : { ok: false, text: 'تعذّرت المزامنة — تحقّق من الاتصال' });
    fetchRemoteInfo().then(setRemoteSyncInfo).catch(() => setRemoteSyncInfo({ error: true }));
  };

  // معلومات الخادم عند فتح اللوحة: متى آخر تحديث، وهل يطابق هذا الجهاز
  useEffect(() => {
    if (!isSyncPanelOpen || !SYNC_ENABLED || !syncUnlocked) return;
    let cancelled = false;
    setRemoteSyncInfo(null);
    fetchRemoteInfo()
      .then(info => { if (!cancelled) setRemoteSyncInfo(info); })
      .catch(() => { if (!cancelled) setRemoteSyncInfo({ error: true }); });
    return () => { cancelled = true; };
  }, [isSyncPanelOpen, syncUnlocked]);

  // لا إعادة محاولة تلقائية عند الفشل — إعادة المحاولة يدوية فقط بالضغط على زر المؤشّر

  useEffect(() => {
    const appStateSnapshot = {
      activeReciter,
      currentIndex,
      viewMode,
      surahFivesIndex,
      sharedGroupIndex,
      stepSize,
      // مثبّتات كل خطوة على حدة. starredIndices تبقى محفوظة للتوافق مع النسخ
      // الأقدم من التطبيق التي تقرأ الخماسيات من هذا المفتاح.
      starredByStep: Object.fromEntries(
        Object.entries(starredByStep).map(([step, set]) => [step, Array.from(set)])
      ),
      starredIndices: Array.from(starredByStep[DEFAULT_STEP] || EMPTY_STARRED),
      jumpInput,
      pageJumpInput,
      nightCounters,
      activeNightCounterId,
      stopwatchTargetSeconds,
      stopwatchBestAvgMs,
      stopwatchBestJuzMs,
      activeAyahTest,
      activePageStartsTest,
      currentPageIndex,
      currentPageEndIndex,
      starredPages: Array.from(starredPages),
      starredPageEnds: Array.from(starredPageEnds),
      fontSize,
      fontFamily,
      fontWeight,
      fontColor,
      quranicWondersNotes, // إضافة الملاحظات للحفظ
      verseNotes,
      mushafPage,
      hifz: hifz.program,
      hifzContacts: hifzContacts.state,
      ijazat: ijazatStore.ijazat,
      isNightMode,
      accentTheme,
      sessions,
      // ملاحظة: khatmaList لم يعد ضمن الحالة المشتركة — صار خاصاً على الخادم خلف بيانات دخول
      // تقدّم الاختبارات وسرعة التشغيل: محفوظة خارج هذه الحالة، وتُزامَن معها (SYNCED_LOCAL_KEYS)
      localStores: readSyncedLocal(),
    };
    saveStoredState(APP_STORAGE_KEY, appStateSnapshot);
    if (lastSnapshotRef.current) noteLocalEdit();
    // اللقطة الأولى تحميلٌ لا تعديل: إن لم يُعدَّل شيء منذ آخر مزامنة صارت هي الأساس، فما يضيفه
    // التحميل من قيم افتراضية لا يُعدّ تغييراً يُرفع (وإلا تبادل جهازان الرفع وإعادة التحميل بلا نهاية)
    else if (!lastLocalEdit() && getSyncBase()) setSyncBase(appStateSnapshot);
    lastSnapshotRef.current = appStateSnapshot;
  }, [
    activeReciter,
    activeAyahTest,
    activePageStartsTest,
    currentIndex,
    currentPageIndex,
    currentPageEndIndex,
    fontColor,
    fontFamily,
    fontSize,
    fontWeight,
    isNightMode,
    accentTheme,
    jumpInput,
    pageJumpInput,
    nightCounters,
    activeNightCounterId,
    stopwatchTargetSeconds,
    stopwatchBestAvgMs,
    stopwatchBestJuzMs,
    sessions,
    sharedGroupIndex,
    quranicWondersNotes, // إضافة الملاحظات إلى مصفوفة التبعيات
    verseNotes,
    mushafPage,
    hifz.program,
    hifzContacts.state,
    ijazatStore.ijazat,
    starredByStep,
    starredPages,
    starredPageEnds,
    stepSize,
    surahFivesIndex,
    viewMode,
    localSyncTick,
  ]);

  // رفع فوري للسحابة عند كل تغيير حقيقي — دون دقّات ساعة الحفظ عمداً:
  // دقّات المؤقّت (زمن الجولة/الإجمالي كل ~33ms) كانت ستعيد ضبط مهلة الرفع إلى
  // الأبد فلا يُرفع شيء ما دامت الساعة تعمل. الجولات جلسةٌ محلية وحدها، والأفضلان
  // الشخصيان (stopwatchBestAvgMs/JuzMs) والهدف يركبان مع أول رفعة تالية،
  // وحارس cloudPushBusyRef يجمع التغييرات المتتابعة في رفعة واحدة.
  useEffect(() => {
    if (SYNC_ENABLED && cloudSyncReadyRef.current) {
      runCloudPush(lastSnapshotRef.current);
    }
  }, [ // eslint-disable-line react-hooks/exhaustive-deps
    activeReciter,
    activeAyahTest,
    activePageStartsTest,
    currentIndex,
    currentPageIndex,
    currentPageEndIndex,
    fontColor,
    fontFamily,
    fontSize,
    fontWeight,
    isNightMode,
    accentTheme,
    jumpInput,
    pageJumpInput,
    nightCounters,
    activeNightCounterId,
    stopwatchTargetSeconds,
    stopwatchBestAvgMs,
    stopwatchBestJuzMs,
    sessions,
    sharedGroupIndex,
    quranicWondersNotes,
    verseNotes,
    mushafPage,
    hifz.program,
    hifzContacts.state,
    ijazatStore.ijazat,
    starredByStep,
    starredPages,
    starredPageEnds,
    stepSize,
    surahFivesIndex,
    viewMode,
    localSyncTick,
  ]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('night-mode', isNightMode);
    // الخلفية تتبع الوضع واللون معاً، وإلّا ظهرت حوافّ رمادية باردة حول التشكيلة الذهبية
    const pageBg = getPageBg(isNightMode, accentTheme);
    document.documentElement.style.backgroundColor = pageBg;
    // meta[theme-color] وأيقونات أشرطة النظام وخلفية النافذة الأصلية في أندرويد
    applySystemBars(pageBg, isNightMode);
  }, [isNightMode, accentTheme]);

  // اتّباع وضع النظام الداكن دائماً — زرّ الهاتف يقلب وضع التطبيق في كل مرة
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setIsNightMode(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Logic: We pass the state to our pure function to get the exact Surah details
  // Effect to prevent body scrolling and ensure app fills viewport
  useEffect(() => {
    document.documentElement.style.height = '100%';
    document.body.style.height = '100%';
    document.body.style.overflow = 'hidden';

    const blockContextMenu = (e) => e.preventDefault();
    document.addEventListener('contextmenu', blockContextMenu);

    return () => {
      document.documentElement.style.height = '';
      document.body.style.height = '';
      document.body.style.overflow = '';
      document.removeEventListener('contextmenu', blockContextMenu);
    };
  }, []);
  const currentKhmasiyat = getSurahAndRange(currentIndex, stepSize);
  const lastVerseIndex = currentKhmasiyat.absoluteEndIndex - 1;
  
  let khmasiyatVersesText = [];
  if (QURAN_VERSES[lastVerseIndex]) {
    khmasiyatVersesText.push(QURAN_VERSES[lastVerseIndex]);
    // قائمة محسوبة لفهارس الخماسيات وحدها، فلا معنى لها عند خطوة أخرى
    const similarKhmasiyatIndices = [962, 963, 965, 966, 968, 970, 972, 1095, 1100, 1101];
    if (stepSize === DEFAULT_STEP && similarKhmasiyatIndices.includes(currentIndex) && QURAN_VERSES[lastVerseIndex + 1]) {
      khmasiyatVersesText.push(QURAN_VERSES[lastVerseIndex + 1]);
    }
  }
  const currentPageStartVerse = pageStartsData[currentPageIndex] || null;
  const currentPageEndVerse = pageEndsData[currentPageEndIndex] || null;
  const currentVersesText = isPageStartsMode
    ? (currentPageStartVerse ? [currentPageStartVerse] : [])
    : isPageEndsMode
    ? (currentPageEndVerse ? [currentPageEndVerse] : [])
    : khmasiyatVersesText;

  const lastVerseOfKhmasiya = QURAN_VERSES[currentKhmasiyat.absoluteEndIndex - 1];
  const khmasiyatPageNumber = (viewMode === 'khmasiyat' && lastVerseOfKhmasiya)
    ? getPageNumberForVerse(lastVerseOfKhmasiya.s, lastVerseOfKhmasiya.a)
    : null;

  // Data: Calculate total verses in the currently displayed Surah
  const currentSurahNumber = currentVersesText[0]?.s;
  const verseCount = QURAN_VERSES.filter(v => v.s === currentSurahNumber).length;

  const currentSurahPageCount = currentSurahNumber ? (SURAH_PAGE_COUNTS[currentSurahNumber - 1] || 0) : 0;

  // Auto-hide tooltip after 3 seconds
  useEffect(() => {
    if (activeTooltip) {
      const timer = setTimeout(() => setActiveTooltip(null), 3000);
      return () => clearTimeout(timer); // Cleanup prevents memory leaks
    }
  }, [activeTooltip]);

  // Auto-hide jump error after 3 seconds
  useEffect(() => {
    if (jumpError) {
      const timer = setTimeout(() => setJumpError(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [jumpError]);

  useEffect(() => {
    if (pageJumpError) {
      const timer = setTimeout(() => setPageJumpError(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [pageJumpError]);

  // Hide tooltip when clicking/touching anywhere else outside the container
  useEffect(() => {
    function handleClickOutside(event) {
      if (actionButtonsRef.current && !actionButtonsRef.current.contains(event.target)) {
        setActiveTooltip(null);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
        setIsMoreMenuOpen(false);
        setIsFontMenuOpen(false);
      }
      if (ayahMenuRef.current && !ayahMenuRef.current.contains(event.target)) {
        setIsAyahMenuOpen(false);
      }
      if (pageStartsMenuRef.current && !pageStartsMenuRef.current.contains(event.target)) {
        setIsPageStartsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  const ayahTestOptions = [
    { id: 'khmasiyat', label: 'اختبار خماسيات' },
    { id: 'random-ayat', label: 'اختبار آيات عشوائي' },
    { id: 'surah-count', label: 'اختبار سور - عدد آيات' }
  ];
  const pageStartsOptions = ['بدايات صفحات', 'اختبار بدايات صفحات', 'نهايات صفحات'];
  const loadPageStartsData = async () => {
    if (isPageStartsLoading || pageStartsData.length > 0) return;
    setIsPageStartsLoading(true);
    setPageStartsError('');
    try {
      if (Array.isArray(PAGE_STARTS) && PAGE_STARTS.length === 604) {
        setPageStartsData(PAGE_STARTS);
        return;
      }

      const cachedRaw = localStorage.getItem('pageStartsDataV1');
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (Array.isArray(cached) && cached.length === 604) {
          setPageStartsData(cached);
          return;
        }
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('offline');
      }

      const res = await fetch('https://api.alquran.cloud/v1/quran/quran-uthmani');
      const json = await res.json();
      if (json.code !== 200 || !json.data?.surahs) {
        throw new Error('bad-response');
      }
      const firstAyahByPage = new Map();
      json.data.surahs.forEach((surah) => {
        surah.ayahs.forEach((ayah) => {
          if (!firstAyahByPage.has(ayah.page)) {
            firstAyahByPage.set(ayah.page, {
              page: ayah.page,
              s: surah.number,
              a: ayah.numberInSurah,
              t: ayah.text
            });
          }
        });
      });
      const ordered = [];
      for (let p = 1; p <= 604; p++) {
        const ayah = firstAyahByPage.get(p);
        if (ayah) ordered.push(ayah);
      }
      if (ordered.length !== 604) {
        throw new Error('missing-pages');
      }
      setPageStartsData(ordered);
      try {
        localStorage.setItem('pageStartsDataV1', JSON.stringify(ordered));
      } catch {
        // ignore
      }
    } catch {
      setPageStartsError('تعذر تحميل بدايات الصفحات حالياً. حاول مرة أخرى.');
    } finally {
      setIsPageStartsLoading(false);
    }
  };

  const loadPageEndsData = () => {
    if (isPageEndsLoading || pageEndsData.length > 0) return;
    setIsPageEndsLoading(true);
    setPageEndsError('');
    try {
      if (Array.isArray(PAGE_ENDS) && PAGE_ENDS.length === 604) {
        setPageEndsData(PAGE_ENDS);
      } else {
        setPageEndsError('تعذر تحميل نهايات الصفحات.');
      }
    } catch {
      setPageEndsError('تعذر تحميل نهايات الصفحات حالياً.');
    } finally {
      setIsPageEndsLoading(false);
    }
  };

  const handleAyahOptionClick = (optionId) => {
    if (['khmasiyat', 'random-ayat', 'surah-count'].includes(optionId)) {
      setActiveAyahTest(optionId);
    } else {
      setActiveAyahTest(null);
    }
    setIsAyahMenuOpen(false);
    setIsMoreMenuOpen(false);
  };
  const handlePageStartsOptionClick = (option) => {
    if (option === 'بدايات صفحات') {
      setViewMode('page-starts');
      loadPageStartsData();
    } else if (option === 'اختبار بدايات صفحات') {
      setActivePageStartsTest('page-starts');
    } else if (option === 'نهايات صفحات') {
      setViewMode('page-ends');
      loadPageEndsData();
    }
    setIsPageStartsMenuOpen(false);
    setIsMoreMenuOpen(false);
  };

  const isQuizMode =
    activeAyahTest === 'khmasiyat' ||
    activeAyahTest === 'random-ayat' ||
    activeAyahTest === 'surah-count' ||
    activePageStartsTest === 'page-starts' ||
    activeSurahNamesQuiz;

  useEffect(() => {
    if (viewMode === 'page-starts' || viewMode === 'page-starred') {
      loadPageStartsData();
    }
    if (viewMode === 'page-ends' || viewMode === 'page-ends-starred') {
      loadPageEndsData();
    }
  }, [viewMode]);


  // إيقاف الصوت تلقائياً عند الانتقال لخماسية أخرى أو تغيير وضع العرض
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [currentIndex, currentPageIndex, viewMode]);

  useEffect(() => {
    if (viewMode !== 'khmasiyat') {
      lastKhmasiyatIndexRef.current = currentIndex;
      return;
    }
    if (skipKhmasiyatNavSoundRef.current) {
      skipKhmasiyatNavSoundRef.current = false;
      lastKhmasiyatIndexRef.current = currentIndex;
      return;
    }
    if (currentIndex === lastKhmasiyatIndexRef.current) return;
    playKhmasiyatNavSound();
    lastKhmasiyatIndexRef.current = currentIndex;
  }, [currentIndex, viewMode]);

  // أمان: فهرس مستعاد (سحابة/رمز QR/حالة قديمة) قد يتجاوز مدى الخطوة النشطة
  useEffect(() => {
    if (currentIndex > TOTAL_GROUPS - 1) setCurrentIndex(TOTAL_GROUPS - 1);
    else if (currentIndex < 0) setCurrentIndex(0);
  }, [currentIndex, TOTAL_GROUPS]);

  useEffect(() => { setIsKhRevealed(false); }, [currentIndex]);
  useEffect(() => { setIsPageRevealed(false); }, [currentPageIndex]);
  useEffect(() => { setIsPageEndRevealed(false); }, [currentPageEndIndex]);

  useEffect(() => {
    const toArabicNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    // خارج وضع الخماسيات: لا إشعار، أبقِ المرجع متزامناً واطلب تخطّي أول استقرار عند العودة
    if (viewMode !== 'khmasiyat') {
      prevSurahRef.current = currentKhmasiyat.surah;
      skipSurahToastRef.current = true;
      setSurahToast(null);
      return;
    }
    // أول استقرار بعد الدخول/العودة لوضع الخماسيات: مزامنة فقط دون إشعار
    if (skipSurahToastRef.current) {
      skipSurahToastRef.current = false;
      prevSurahRef.current = currentKhmasiyat.surah;
      return;
    }
    if (prevSurahRef.current !== currentKhmasiyat.surah) {
      setSurahToast({
        message: `انتقلت إلى سورة ${currentKhmasiyat.name} • ${toArabicNum(currentKhmasiyat.surah)}`,
        id: Date.now(),
      });
    }
    prevSurahRef.current = currentKhmasiyat.surah;
  }, [currentIndex, viewMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // تشغيل المؤثر الصوتي عند التنقل بين الصفحات
  useEffect(() => {
    if (viewMode !== 'page-starts') {
      lastPageIndexRef.current = currentPageIndex;
      return;
    }
    if (skipPageNavSoundRef.current) {
      skipPageNavSoundRef.current = false;
      lastPageIndexRef.current = currentPageIndex;
      return;
    }
    if (currentPageIndex === lastPageIndexRef.current) return;
    playKhmasiyatNavSound();
    lastPageIndexRef.current = currentPageIndex;
  }, [currentPageIndex, viewMode]);

  // تشغيل المؤثر الصوتي عند التنقل في وضع خماسيات - سور
  useEffect(() => {
    if (viewMode !== 'surah-fives') {
      lastSurahFivesIndexRef.current = surahFivesIndex;
      return;
    }
    if (skipSurahFivesNavSoundRef.current) {
      skipSurahFivesNavSoundRef.current = false;
      lastSurahFivesIndexRef.current = surahFivesIndex;
      return;
    }
    if (surahFivesIndex === lastSurahFivesIndexRef.current) return;
    playKhmasiyatNavSound();
    lastSurahFivesIndexRef.current = surahFivesIndex;
  }, [surahFivesIndex, viewMode]);

  const toggleAudio = async () => {
    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
    } else {
      const verse = currentVersesText[0];
      if (verse) {
        // تنسيق رقم السورة والآية ليكون من 3 خانات (مثال: السورة 1 الآية 2 تصبح 001002)
        const surah = verse.s.toString().padStart(3, '0');
        const ayah = verse.a.toString().padStart(3, '0');
        const url = getAudioUrl(verse.s, verse.a, activeReciter);
        
        if (!audioRef.current) {
          audioRef.current = new Audio();
          audioRef.current.onended = () => setIsPlaying(false); // إعادة الأيقونة عند انتهاء التلاوة
        }
        
        // استخدام Cache API لحفظ الصوتيات وتوفير الإنترنت
        if ('caches' in window) {
          try {
            const cache = await caches.open('quran-audio-cache');
            const cachedResponse = await cache.match(url);
            
            if (cachedResponse) {
              // التشغيل من الذاكرة المحلية فوراً
              const blob = await cachedResponse.blob();
              audioRef.current.src = URL.createObjectURL(blob);
            } else {
              // التشغيل من الإنترنت مع الحفظ في الخلفية للمرات القادمة
              if (!audioRef.current.src.includes(`${surah}${ayah}.mp3`)) audioRef.current.src = url;
              fetch(url).then(response => {
                if (response.ok) cache.put(url, response.clone());
              }).catch(e => console.error("Error caching audio in background", e));
            }
          } catch (e) {
            console.error("Cache error", e);
            if (!audioRef.current.src.includes(`${surah}${ayah}.mp3`)) audioRef.current.src = url;
          }
        } else {
          if (!audioRef.current.src.includes(`${surah}${ayah}.mp3`)) audioRef.current.src = url;
        }

        audioRef.current.play().catch(err => console.error("Error playing audio:", err));
        setIsPlaying(true);
      }
    }
  };

  const toggleStar = (index) => {
    setStarredIndices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const togglePageStar = (index) => {
    setStarredPages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const togglePageEndStar = (index) => {
    setStarredPageEnds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) newSet.delete(index);
      else newSet.add(index);
      return newSet;
    });
  };

  const playNightCounterSound = async (type) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!nightCounterAudioCtxRef.current) {
        nightCounterAudioCtxRef.current = new AudioCtx();
      }
      const ctx = nightCounterAudioCtxRef.current;
      if (ctx.state === 'suspended') await ctx.resume();

      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(type === 'up' ? 0.5 : 0.3, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (type === 'up' ? 0.06 : 0.12));
      gain.connect(ctx.destination);

      if (type === 'up') {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.08);
      } else {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.08);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch {
      // ignore
    }
  };

  const playKhmasiyatNavSound = async () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!navAudioCtxRef.current) {
        navAudioCtxRef.current = new AudioCtx();
      }
      const ctx = navAudioCtxRef.current;
      if (ctx.state === 'suspended') await ctx.resume();

      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.4, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.06);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch {
      // ignore
    }
  };

  // نقرة دائرة العدّاد (ومثلها الضغط المطوّل وزرّ خفض الصوت): تُنهي الصفحة الجارية
  const counterStepUp = () => {
    if (!activeNightCounter) return;
    const finishedPage = activeNightCounter.value;
    const wasRunning = stopwatch.isRunning;
    const hasLimit = Number.isInteger(activeNightCounter.limit);
    const nextValue = hasLimit
      ? Math.min(activeNightCounter.limit, finishedPage + 1)
      : finishedPage + 1;
    // آخر صفحة ناقصة من المصحف منذ آخر ختمة: تهنئة بالختمة، أيّاً كانت بداية الأقسام
    if (completesKhatma(khatmaPages.pages, finishedPage, lastKhatmaTime(khatmaList))) setIsKhatmaCongratsOpen(true);
    // سجّل زمن الصفحة المنتهية إن وُجدت صفحة فعلية
    if (finishedPage >= 1) {
      stopwatch.recordLap(finishedPage);
      khatmaPages.mark(finishedPage);
    }
    setNightCounters(prev => prev.map(counter => (
      counter.id === activeNightCounterId ? { ...counter, value: nextValue } : counter
    )));
    // إن كانت الساعة متوقفة (جديدة أو مؤقّتة)، شغّلها للصفحة الجديدة
    if (!wasRunning) {
      stopwatch.start();
    }
    playNightCounterSound('up');
  };

  const counterStepDown = () => {
    if (!activeNightCounter) return;
    const nextValue = stepDownValue(activeNightCounter);
    if (nextValue === null) return;
    playNightCounterSound('down');
    stopwatch.resetCurrentLap();
    khatmaPages.unmark(activeNightCounter.value - 1);
    setNightCounters(prev => prev.map(counter => (
      counter.id === activeNightCounterId ? { ...counter, value: nextValue } : counter
    )));
  };

  // الضغط المطوّل وأزرار الصوت: المصحف إن كان مفتوحاً، وإلا العدّاد أو البطاقات
  const navigatePage = (direction) => {
    if (isMushafOpen) {
      setMushafPage(p => Math.min(MUSHAF.totalPages, Math.max(1, p + (direction === 'next' ? 1 : -1))));
      return;
    }
    if (viewMode === 'night-counter') {
      if (direction === 'next') counterStepUp(); else counterStepDown();
      return;
    }
    handleSwipeNav(direction);
  };
  const pageNav = usePageNavSettings();
  const pageNavScreen = !isHifzOpen && !appSection.needsChoice
    && (isMushafOpen || PAGE_NAV_VIEWS.includes(viewMode));
  useLongPressNav(pageNav.longPress && pageNavScreen, navigatePage);
  // أثناء التلاوة يبقى الزرّان للصوت
  useVolumeNav(pageNav.volume && pageNavScreen && !isPlaying, navigatePage);
  // الإمساك بدائرة العدّاد أو «−» يكرّر الخطوة
  const counterUpHold = useHoldRepeat(counterStepUp, pageNav.longPress);
  const counterDownHold = useHoldRepeat(counterStepDown, pageNav.longPress);

  const handleSwipeNav = (direction) => {
    if (viewMode === 'khmasiyat') {
      if (direction === 'next') setCurrentIndex(prev => Math.min(TOTAL_GROUPS - 1, prev + 1));
      if (direction === 'prev') setCurrentIndex(prev => Math.max(0, prev - 1));
      return;
    }
    if (viewMode === 'surah-fives') {
      if (direction === 'next') setSurahFivesIndex(prev => Math.min(SURAH_FIVES_ORDER.length - 1, prev + 1));
      if (direction === 'prev') setSurahFivesIndex(prev => Math.max(0, prev - 1));
      return;
    }
    if (viewMode === 'page-starts') {
      if (direction === 'next') setCurrentPageIndex(prev => Math.min(pageStartsData.length - 1, prev + 1));
      if (direction === 'prev') setCurrentPageIndex(prev => Math.max(0, prev - 1));
    }
    if (viewMode === 'page-ends') {
      if (direction === 'next') setCurrentPageEndIndex(prev => Math.min(pageEndsData.length - 1, prev + 1));
      if (direction === 'prev') setCurrentPageEndIndex(prev => Math.max(0, prev - 1));
    }
  };

  const onSwipeTouchStart = (e) => {
    if (viewMode !== 'khmasiyat' && viewMode !== 'page-starts' && viewMode !== 'page-ends' && viewMode !== 'surah-fives') return;
    const t = e.touches?.[0];
    if (!t) return;
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onSwipeTouchEnd = (e) => {
    if (viewMode !== 'khmasiyat' && viewMode !== 'page-starts' && viewMode !== 'page-ends' && viewMode !== 'surah-fives') return;
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;

    const t = e.changedTouches?.[0];
    if (!t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (absX < 60 || absX < absY * 1.4) return;

    // Requested behavior: swipe right => next, swipe left => past
    if (dx > 0) handleSwipeNav('next');
    else handleSwipeNav('prev');
  };

  const clearSavedSession = () => {
    SESSION_STORAGE_KEYS.forEach(storageKey => removeStoredState(storageKey));
  };

  const handleStartFresh = () => {
    clearSavedSession();
    if (audioRef.current) audioRef.current.pause();
    setCurrentIndex(0);
    setViewMode('khmasiyat');
    setSurahFivesIndex(0);
    setSharedGroupIndex(0);
    setStepSize(DEFAULT_STEP);
    setStarredByStep({});
    setActiveTooltip(null);
    setJumpInput('');
    setJumpError('');
    setPageJumpInput('');
    setPageJumpError('');
    setNightCounters([{
      id: 'counter-1',
      name: 'العداد',
      value: 0,
      limit: null
    }]);
    setActiveNightCounterId('counter-1');
    setNightCounterNameInput('العداد');
    setNightCounterValueInput('0');
    setNightCounterLimitInput('');
    setIsNightCounterSettingsOpen(false);
    stopwatch.reset();
    liveCardLinkRef.current = null;
    setIsPlaying(false);
    setIsAyahMenuOpen(false);
    setActiveAyahTest(null);
    setActivePageStartsTest(null);
    setIsPageStartsMenuOpen(false);
    setPageStartsError('');
    setCurrentPageIndex(0);
    setStarredPages(new Set());
    setStarredPageEnds(new Set());
    setIsFontMenuOpen(false);
    setFontSize(38);
    setFontFamily("'Tajawal', sans-serif");
    setFontWeight('bold');
    setFontColor('darkgreen');
    setActiveSurahNamesQuiz(false);
    setQuranicWondersNotes([]); // إعادة تعيين الملاحظات
    setIsNightMode(
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : false
    );
  };

  const counterRangeEdit = useCounterRangeEdit(activeNightCounter, { setValue: setNightCounterValueInput, setLimit: setNightCounterLimitInput, setName: setNightCounterNameInput });
  const applyNightCounterInputs = () => {
    if (!activeNightCounter) return;
    const name = nightCounterNameInput.trim() || 'العداد';
    const parsedValue = parseInt(nightCounterValueInput, 10);
    const parsedLimit = parseInt(nightCounterLimitInput, 10);
    const value = Number.isFinite(parsedValue) ? Math.max(0, parsedValue) : 0;
    const limit = Number.isFinite(parsedLimit) ? Math.max(0, parsedLimit) : null;
    const finalValue = limit !== null ? Math.min(value, limit) : value;
    const rangeFields = counterRangeEdit.fields({ value: finalValue, limit });

    setNightCounters(prev => prev.map(counter => (
      counter.id === activeNightCounterId
        ? { ...counter, name, value: finalValue, limit, ...rangeFields }
        : counter
    )));
    setNightCounterNameInput(name);
    setNightCounterValueInput(String(finalValue));
    setNightCounterLimitInput(limit !== null ? String(limit) : '');
  };

  const handleAddNightCounter = () => {
    const nextIndex = nightCounters.length + 1;
    const newCounter = {
      id: `counter-${Date.now()}`,
      name: `عداد ${nextIndex}`,
      value: 0,
      limit: null
    };
    setNightCounters(prev => [...prev, newCounter]);
    setActiveNightCounterId(newCounter.id);
    setIsNightCounterSettingsOpen(true);
    setNightCounterNameInput(newCounter.name);
    setNightCounterValueInput('0');
    setNightCounterLimitInput('');
  };

  const handleEditNightCounter = (counterId) => {
    setActiveNightCounterId(counterId);
  };

  const handleResetNightCounter = (counterId) => {
    setCounterConfirm({ type: 'reset', id: counterId });
  };

  const handleDeleteNightCounter = (counterId) => {
    setCounterConfirm({ type: 'delete', id: counterId });
  };

  const handlePageJump = () => {
    setPageJumpError('');

    const page = parseInt(pageJumpInput, 10);
    if (!Number.isInteger(page) || page < 1 || page > 604) {
      setPageJumpError('الرجاء إدخال رقم صفحة من 1 إلى 604');
      return;
    }

    if (viewMode === 'page-ends') {
      setCurrentPageEndIndex(page - 1);
    } else {
      setCurrentPageIndex(page - 1);
    }
    setPageJumpInput('');
  };

  const handleJump = () => {
    setJumpError('');

    const parts = jumpInput.split(':');

    if (parts.length === 1) {
      const khmasiyatNum = parseInt(parts[0], 10);
      if (isNaN(khmasiyatNum)) {
        setJumpError('الرجاء إدخال أرقام صحيحة');
        return;
      }
      if (khmasiyatNum < 1 || khmasiyatNum > TOTAL_GROUPS) {
        setJumpError(`رقم ال${stepName} يجب أن يكون بين 1 و ${TOTAL_GROUPS}`);
        return;
      }
      setCurrentIndex(khmasiyatNum - 1);
      setViewMode('khmasiyat');
      setJumpInput('');
      return;
    }

    if (parts.length !== 2) {
      setJumpError('الرجاء استخدام الصيغة الصحيحة، مثلاً 2:10 أو 700');
      return;
    }

    const surahNum = parseInt(parts[0], 10);
    const verseNum = parseInt(parts[1], 10);

    if (isNaN(surahNum) || isNaN(verseNum)) {
      setJumpError('الرجاء إدخال أرقام صحيحة');
      return;
    }

    if (surahNum < 1 || surahNum > 114) {
      setJumpError('رقم السورة يجب أن يكون بين 1 و 114');
      return;
    }

    // رقم الآية لا بدّ أن يكون على حدّ الخطوة الحالية (5، 10، 15... عند الخماسيات)
    if (verseNum % stepSize !== 0 || verseNum <= 0) {
      setJumpError(`رجاء أدخل رقم آية من مضاعفات ${stepSize}`);
      return;
    }

    const surahMeta = SURAH_METADATA[surahNum - 1];
    const lastValidEndVerse = Math.floor(surahMeta.verseCount / stepSize) * stepSize;
    if (lastValidEndVerse === 0) {
      setJumpError(`سورة ${surahMeta.name} أقصر من ${stepSize} آيات`);
      return;
    }
    if (verseNum > lastValidEndVerse) {
      setJumpError(`آخر ${stepName} في سورة ${surahMeta.name} تنتهي عند الآية ${lastValidEndVerse}`);
      return;
    }

    const newIndex = firstIndexOfSurah(surahNum, stepSize) + (verseNum / stepSize) - 1;

    setCurrentIndex(newIndex);
    setViewMode('khmasiyat');
    setJumpInput('');
  };

  const resolvedFontColor = isNightMode && fontColor === 'darkgreen'
    ? 'var(--app-accent)'
    : fontColor;
  const mainKeyboard = useCustomKeyboard({
    jump: {
      value: jumpInput,
      setValue: setJumpInput,
      allowColon: true,
      maxLength: 8,
      label: 'إدخال خماسية أو سورة:خماسية',
      showPlaceholder: false,
      submitLabel: 'اذهب',
      onSubmit: handleJump,
    },
    pageJump: {
      value: pageJumpInput,
      setValue: setPageJumpInput,
      allowColon: false,
      maxLength: 3,
      label: 'إدخال رقم الصفحة',
      submitLabel: 'اذهب',
      onSubmit: handlePageJump,
    },
    counterValue: {
      value: nightCounterValueInput,
      setValue: setNightCounterValueInput,
      allowColon: false,
      maxLength: 7,
      label: 'العدد الحالي',
      submitLabel: 'حفظ',
      onSubmit: applyNightCounterInputs,
    },
    counterLimit: {
      value: nightCounterLimitInput,
      setValue: setNightCounterLimitInput,
      allowColon: false,
      maxLength: 7,
      label: 'الهدف (اختياري)',
      submitLabel: 'حفظ',
      onSubmit: applyNightCounterInputs,
    },
    deletePassword: {
      value: deleteKhatmaPassword,
      setValue: (updater) => { setDeleteKhatmaPassword(updater); setDeleteKhatmaError(false); },
      allowColon: false,
      maxLength: 8,
      label: 'كلمة المرور',
      submitLabel: 'حذف',
      closeOnSubmit: false,
      onSubmit: () => confirmDeleteKhatma(),
    },
  });

  const handleHardwareBack = () => {
    // شاشة البداية فوق كل شيء: الرجوع يتخطّاها ويعود إلى ما تحتها
    if (splashBackRef.current) {
      splashBackRef.current();
      return true;
    }
    // النوافذ الحاجبة (ModalDialog) فوق كل شيء، فهي أوّل ما يغلقه الرجوع.
    // قرار المزامنة لا يُغلق بالرجوع: يُختار منه صراحةً، والزرّ لا يفعل شيئاً تحته.
    if (startupSyncChoice) return true;
    // خطوات الخروج وعرض الاسترجاع فوق لوحة المزامنة وكل ما تحتها
    if (signOutBackRef.current) {
      signOutBackRef.current();
      return true;
    }
    if (driveOfferBackRef.current) {
      driveOfferBackRef.current();
      return true;
    }
    // اختيار القسم يُجاب ولا يُغلق، كقرار المزامنة
    if (appSection.needsChoice) return true;
    if (noteEditorBackRef.current) {
      noteEditorBackRef.current();
      return true;
    }
    if (webUpdateBackRef.current) {
      webUpdateBackRef.current();
      return true;
    }
    // نافذة التهنئة (نتيجة اختبار، محطّة، ختمة)
    if (celebrationBackRef.current) {
      celebrationBackRef.current();
      return true;
    }
    if (scaleBackRef.current) {
      scaleBackRef.current();
      return true;
    }
    if (splashSettingsBackRef.current) {
      splashSettingsBackRef.current();
      return true;
    }
    // شاشة الترحيب فوق التطبيق: نموذج الحساب فيها، وإلا «ابدأ بدون حساب»
    if (welcomeBackRef.current) {
      welcomeBackRef.current();
      return true;
    }
    if (contactBackRef.current) {
      contactBackRef.current();
      return true;
    }
    // قائمة السور أو خطوة التنقّل (من اسم السورة ورقمها أسفل البطاقة)
    if (cornerNavBackRef.current) {
      cornerNavBackRef.current();
      return true;
    }
    // «تسجيلات المراجعة» فوق العدّاد
    if (reviewRecordingsBackRef.current) {
      reviewRecordingsBackRef.current();
      return true;
    }
    // قائمة «…» لآيات الخمسات حول دائرة العدّاد
    if (counterMarksBackRef.current) {
      counterMarksBackRef.current();
      return true;
    }
    // قائمة المستخدمين مفتوحة فوق لوحة المزامنة: تُغلق وحدها أوّلاً
    if (adminUsersBackRef.current) {
      adminUsersBackRef.current();
      return true;
    }
    if (isAdminUsersOpen) {
      setIsAdminUsersOpen(false);
      return true;
    }

    // الأولوية 0: إغلاق لوحة المفاتيح المنبثقة ورسالة الجلسة السابقة ومربعات التأكيد
    if (counterConfirm.type) {
      setCounterConfirm({ type: null, id: null });
      return true;
    }
    if (isResultsOpen) {
      setIsResultsOpen(false);
      setActiveResultSession(null);
      return true;
    }
    if (isLapSheetOpen) {
      setIsLapSheetOpen(false);
      return true;
    }
    if (isHifzOpen && !isSyncPanelOpen && !isExitConfirmOpen) {
      // ما فُتح فوق شاشة الحفظ (استماع، نموذج، تنبيه) يُغلق وحده أولاً، ولا شيء تحتها يُرجع إليه
      if (hifzBackRef.current) hifzBackRef.current();
      else setIsExitConfirmOpen(true);
      return true;
    }
    if (isMushafOpen) {
      // نافذة الانتقال مفتوحة فوق المصحف: الرجوع يغلقها وحدها
      if (mushafBackRef.current) mushafBackRef.current();
      else setIsMushafOpen(false);
      return true;
    }
    if (isSavedSessionsOpen) {
      closeSavedSessions();
      return true;
    }
    if (isExitConfirmOpen) {
      setIsExitConfirmOpen(false);
      return true;
    }
    if (isResetConfirmOpen) {
      setIsResetConfirmOpen(false);
      return true;
    }
    if (mainKeyboard && mainKeyboard.showKeyboard) {
      mainKeyboard.closeKeyboard();
      return true;
    }

    // الأولوية 1: إغلاق القوائم والنوافذ المنبثقة المفتوحة
    if (deletingKhatmaId !== null) {
      cancelDeleteKhatma();
      return true;
    }
    if (showKhatmaInput) {
      setShowKhatmaInput(false);
      setPendingKhatmaTime(null);
      setKhatmaIntentionInput('');
      return true;
    }
    if (editingKhatmaId !== null) {
      setEditingKhatmaId(null);
      return true;
    }
    if (isKhatmaListOpen) {
      setIsKhatmaListOpen(false);
      return true;
    }
    if (isFiqhOpen) {
      setIsFiqhOpen(false);
      return true;
    }
    if (notebookBackRef.current) {
      notebookBackRef.current();
      return true;
    }
    if (errorLogBackRef.current) {
      errorLogBackRef.current();
      return true;
    }
    if (securityLogBackRef.current) {
      securityLogBackRef.current();
      return true;
    }
    if (versesReadBackRef.current) {
      versesReadBackRef.current();
      return true;
    }
    if (amuletsBackRef.current) {
      amuletsBackRef.current();
      return true;
    }
    if (virtuesBackRef.current) {
      virtuesBackRef.current();
      return true;
    }
    if (libraryBackRef.current) {
      libraryBackRef.current();
      return true;
    }
    if (agentBackRef.current) {
      agentBackRef.current();
      return true;
    }
    if (docsBackRef.current) {
      docsBackRef.current();
      return true;
    }
    // إجازاتي: داخل القسم يرجع درجةً درجة، ومن قائمته يُغلق
    if (ijazatBackRef.current) {
      ijazatBackRef.current();
      return true;
    }
    if (isIjazatOpen) {
      setIsIjazatOpen(false);
      return true;
    }
    if (isFalOpen) {
      setIsFalOpen(false);
      return true;
    }
    if (isSearchOpen) {
      setIsSearchOpen(false);
      return true;
    }
    if (isSyncPanelOpen) {
      closeSyncPanel();
      return true;
    }
    if (isNightCounterSettingsOpen) {
      setIsNightCounterSettingsOpen(false);
      return true;
    }
    if (isAudioSettingsOpen) {
      setIsAudioSettingsOpen(false);
      return true;
    }
    if (isQRSyncOpen) {
      setIsQRSyncOpen(false);
      return true;
    }
    if (isMoreMenuOpen || isFontMenuOpen || isPageStartsMenuOpen || isAyahMenuOpen) {
      setIsMoreMenuOpen(false);
      setIsFontMenuOpen(false);
      setIsPageStartsMenuOpen(false);
      setIsAyahMenuOpen(false);
      return true;
    }

    // الأولوية 2: الخروج من أوضاع الاختبار والأدلة
    if (activeAyahTest) {
      setActiveAyahTest(null);
      return true;
    }
    if (activePageStartsTest) {
      setActivePageStartsTest(null);
      return true;
    }
    if (activeSurahNamesQuiz) {
      setActiveSurahNamesQuiz(false);
      return true;
    }
    if (isUserManualOpen) {
      setIsUserManualOpen(false);
      return true;
    }

    // بطاقة مقلوبة على ظهرها (ملاحظات الآيات): الرجوع يعيدها إلى وجهها
    if (
      flippedCardKey
      && (viewMode === 'khmasiyat' || viewMode === 'page-starts' || viewMode === 'page-ends')
      && flippedCardKey === cardKeyOf(currentVersesText)
    ) {
      setFlippedCardKey(null);
      return true;
    }

    // الأولوية 3: الرجوع من الشاشات الفرعية إلى الرئيسية
    if (viewMode === 'page-starred') {
      setViewMode('page-starts');
      return true;
    }
    if (viewMode === 'page-ends-starred') {
      setViewMode('page-ends');
      return true;
    }
    if (viewMode === 'quranic-wonders') {
      setViewMode('khmasiyat');
      return true;
    }
    if (viewMode === 'night-counter' && counterSessionBackRef.current) {
      counterSessionBackRef.current();
      return true;
    }
    // خماسية أو مطلع صفحة فُتح من العدّاد: الرجوع يعيد إلى العدّاد على صفحته
    if (viewMode === 'khmasiyat' && returnToCounterRef.current) {
      returnToCounterRef.current = false;
      restoreCounterStep();
      if (resumeStopwatchRef.current) stopwatch.start();
      resumeStopwatchRef.current = false;
      setViewMode('night-counter');
      return true;
    }
    if (viewMode === 'starred' || viewMode === 'shared-verses' || viewMode === 'night-counter' || viewMode === 'page-starts' || viewMode === 'page-ends' || viewMode === 'surah-fives' || viewMode === 'surah-pages') {
      // مغادرة العدّاد: إيقاف مؤقت + تصفير الجولة الحالية فقط — تبقى الجولات المحفوظة
      if (viewMode === 'night-counter') stopwatch.leaveScreen();
      setViewMode('khmasiyat');
      return true;
    }


    // على الشاشة الرئيسية: عرض تأكيد خروج احترافي بدل التوست الأصلي
    setIsExitConfirmOpen(true);
    return true;
  };

  backHandlerRef.current = handleHardwareBack;
  useBrowserBack(backHandlerRef);

  // ─── زرّ الرئيسية ───
  // «الرئيسية» هي ما ينتهي إليه زرّ الرجوع بعد استنفاد أولويّاته الثلاث:
  // وضع القراءة، بلا اختبار ولا دليل ولا شاشة فرعية.
  const isHomeScreen = (
    viewMode === 'khmasiyat'
    && !activeAyahTest
    && !activePageStartsTest
    && !activeSurahNamesQuiz
    && !isUserManualOpen
  );

  // زرّ الرئيسية العائم لا يظهر داخل العدّاد — هناك زرّ رئيسية في منتصف شريطه العلوي
  const showFloatingHome = !isHomeScreen && viewMode !== 'night-counter';

  // ضغطة واحدة تقابل ٢-٤ ضغطات رجوع. تُغلق القوائم والنوافذ أيضاً كي لا تبقى
  // مفتوحة فوق الشاشة الرئيسية بعد الوصول إليها.
  const goHome = () => {
    mainKeyboard.closeKeyboard();
    returnToCounterRef.current = false;
    restoreCounterStep();
    dropCounterReturn();
    setIsMoreMenuOpen(false);
    setIsFontMenuOpen(false);
    setIsPageStartsMenuOpen(false);
    setIsAyahMenuOpen(false);
    setActiveAyahTest(null);
    setActivePageStartsTest(null);
    setActiveSurahNamesQuiz(false);
    setIsUserManualOpen(false);
    setIsIjazatOpen(false);
    stopwatch.leaveScreen();
    setViewMode('khmasiyat');
  };

  // ─── قفل الختمات: تحميل/مزامنة قائمة الحساب من الخادم ───
  const KHITMA_CACHE_KEY = 'quran-fives-khitma-cache-v1';

  // نسخة محلية من السجلّ: تفتح القفل فوراً عند بدء التطبيق فيظهر عدّاد «ختماتي»
  // وقائمة الختمات بلا انتظار الشبكة، ثمّ تُحدَّث من الخادم في الخلفية.
  const readKhitmaCache = () => {
    try {
      const cached = JSON.parse(localStorage.getItem(KHITMA_CACHE_KEY));
      return Array.isArray(cached?.list) ? cached.list : null;
    } catch { return null; }
  };

  const writeKhitmaCache = (list) => {
    try { localStorage.setItem(KHITMA_CACHE_KEY, JSON.stringify({ list })); } catch { /* تجاهل */ }
  };

  const loadKhitmaWithCreds = useCallback(async (creds, { silent = false } = {}) => {
    if (!silent) setKhitmaLoading(true);
    setKhitmaAuthError('');
    try {
      const { list, updatedAt } = await getKhitma(creds); // يرمي 401 إن كانت البيانات خاطئة
      khitmaCredsRef.current = creds;
      khitmaBaseRef.current = updatedAt;             // أساس الرفع = ما سحبناه للتو
      khitmaSyncReadyRef.current = false;            // أول setState تحميل لا رفع

      // دمج ما أُضيف على هذا الجهاز أثناء انقطاع الشبكة (لم يُرفع بعد) مع نسخة
      // الخادم بالاتحاد على المعرّف، فلا تضيع ختمة سُجّلت بلا اتّصال.
      const pending = khitmaPendingRef.current;
      const serverIds = new Set(list.map(k => k.id));
      const merged = pending.length
        ? [...list, ...pending.filter(k => !serverIds.has(k.id))].sort((a, b) => a.timestamp - b.timestamp)
        : list;
      khitmaPendingRef.current = [];
      const hadPending = merged.length !== list.length;

      khitmaBaseVerifiedRef.current = true;          // عرفنا حالة الخادم: الرفع مسموح
      setKhatmaList(merged);
      writeKhitmaCache(merged);
      setKhitmaUnlocked(true);
      if (hadPending) khitmaSyncReadyRef.current = true;   // ادفع المدموج للخادم فوراً
      return true;
    } catch (e) {
      const msg = String(e?.message || '');
      const isAuthFailure = msg.includes('401');
      const isPending = msg.includes('403');   // الحساب بانتظار موافقة المشرف
      // بيانات الدخول تُمسح عند رفض الخادم لها وحده. مسحها عند انقطاع الشبكة
      // كان يُخرِج المستخدم ويطلب الدخول من جديد في كل مرّة.
      // الخروج من الحساب يُغلق القفل ويمسح النسخة المحلية (انظر أثر account أدناه)
      if (isAuthFailure) signOut();
      if (!silent) setKhitmaAuthError(isAuthFailure ? 'بيانات الدخول غير صحيحة' : isPending ? 'حسابك بانتظار موافقة المشرف' : 'تعذّر الاتصال بالخادم');
      return false;
    } finally {
      if (!silent) setKhitmaLoading(false);
    }
  }, [signOut]);

  // دخول واحد يكفي: عند بدء التطبيق أو بعد الدخول، نفتح القفل فوراً من النسخة
  // المحلية إن وُجدت (بلا شبكة)، ثمّ نحدّث من الخادم بصمت. وعند الخروج من الحساب
  // يُغلق القفل وتُمسح النسخة المحلية حتى لا يراها الحساب التالي على هذا الجهاز.
  useEffect(() => {
    if (!account) {
      khitmaCredsRef.current = null;
      khitmaSyncReadyRef.current = false;
      khitmaBaseVerifiedRef.current = false;
      khitmaBaseRef.current = 0;
      khitmaPendingRef.current = [];
      try { localStorage.removeItem(KHITMA_CACHE_KEY); } catch { /* تجاهل */ }
      setKhitmaUnlocked(false);
      setKhatmaList(prev => (prev.length ? [] : prev));
      return;
    }
    khitmaCredsRef.current = account;
    const cached = readKhitmaCache();
    if (cached) {
      khitmaSyncReadyRef.current = false;
      setKhatmaList(cached);
      setKhitmaUnlocked(true);
    }
    loadKhitmaWithCreds(account, { silent: true });
  }, [account]); // eslint-disable-line react-hooks/exhaustive-deps

  // فتح قسم الختمات دون قفل مفتوح: محاولة تحميل أخيرة بالحساب المحفوظ (شبكة عادت)
  useEffect(() => {
    if (!isKhatmaListOpen || khitmaUnlocked || !account) return;
    loadKhitmaWithCreds(account);
  }, [isKhatmaListOpen, khitmaUnlocked, account, loadKhitmaWithCreds]);

  // رفع أي تغيير على القائمة للخادم (بعد التحميل الأولي) — تأخير بسيط لتجميع التعديلات
  useEffect(() => {
    if (!khitmaUnlocked || !khitmaCredsRef.current) return;
    if (!khitmaSyncReadyRef.current) { khitmaSyncReadyRef.current = true; return; }
    writeKhitmaCache(khatmaList);
    // قفل مفتوح من النسخة المحلية دون سحب ناجح: أساس الرفع (khitmaBaseRef) غير
    // موثوق، والكتابة به تُخاطر بمسح ما على الخادم. نحتفظ بالتعديل معلّقاً حتى
    // أوّل سحب ناجح ثمّ يُدمج ويُرفع هناك.
    if (!khitmaBaseVerifiedRef.current) {
      khitmaPendingRef.current = khatmaList;
      return;
    }
    const t = setTimeout(() => {
      const creds = khitmaCredsRef.current;
      putKhitma(creds, khatmaList, khitmaBaseRef.current)
        .then((r) => { khitmaBaseRef.current = r.updatedAt; })
        .catch(async (e) => {
          // تعارض: جهاز آخر عدّل السجلّ بعد سحبنا. الخادم رفض الكتابة فوقه،
          // فنعيد تحميل الأحدث بدل إبقاء الجهاز على نسخة مخالفة.
          if (e?.status !== 409) return; // فشل شبكة عابر: سيُعاد الرفع مع أي تعديل تالٍ
          try {
            const { list, updatedAt } = await getKhitma(creds);
            khitmaBaseRef.current = updatedAt;
            khitmaSyncReadyRef.current = false; // التحميل لا يُطلق رفعاً جديداً
            setKhatmaList(list);
            writeKhitmaCache(list);
          } catch { /* تجاهل: سيُعاد المحاولة عند فتح السجلّ لاحقاً */ }
        });
    }, 1500);
    return () => clearTimeout(t);
  }, [khatmaList, khitmaUnlocked]);

  // ─── دوال ختماتي ───
  const addKhatmaEntry = (intention) => {
    setKhatmaList(prev => [...prev, {
      id: String(pendingKhatmaTime),
      intention,
      timestamp: pendingKhatmaTime,
    }]);
    setShowKhatmaInput(false);
    setPendingKhatmaTime(null);
    setKhatmaIntentionInput('');
  };

  const handleSaveKhatma = () => {
    addKhatmaEntry(khatmaIntentionInput.trim());
  };

  const handleCancelKhatmaInput = () => {
    setShowKhatmaInput(false);
    setPendingKhatmaTime(null);
    setKhatmaIntentionInput('');
  };

  const startEditKhatma = (khatma) => {
    setEditingKhatmaId(khatma.id);
    setEditKhatmaIntention(khatma.intention || '');
  };

  const saveEditKhatma = (id) => {
    setKhatmaList(prev => prev.map(k => k.id === id ? { ...k, intention: editKhatmaIntention.trim() } : k));
    setEditingKhatmaId(null);
  };

  const cancelEditKhatma = () => { setEditingKhatmaId(null); };

  // حذف ختمة محميّ بكلمة مرور لمنع الحذف العَرَضي
  const requestDeleteKhatma = (id) => {
    setDeletingKhatmaId(id);
    setDeleteKhatmaPassword('');
    setDeleteKhatmaError(false);
  };

  const cancelDeleteKhatma = () => {
    mainKeyboard.closeKeyboard();
    setDeletingKhatmaId(null);
    setDeleteKhatmaPassword('');
    setDeleteKhatmaError(false);
  };

  const confirmDeleteKhatma = () => {
    if (deleteKhatmaPassword !== KHATMA_DELETE_PASSWORD) {
      setDeleteKhatmaError(true);
      setDeleteKhatmaPassword('');
      return;
    }
    setKhatmaList(prev => prev.filter(k => k.id !== deletingKhatmaId));
    cancelDeleteKhatma();
  };

  const handleShareKhatma = async (k) => {
    setIsPreparingShare(true);
    try {
    await document.fonts.ready;
    try {
      await Promise.all([
        document.fonts.load('bold 54px Tajawal'),
        document.fonts.load('28px Amiri'),
      ]);
    } catch { /* continue with system fonts if needed */ }

    const khatmaIndex = khatmaList.findIndex(item => item.id === k.id);
    const num = khatmaIndex >= 0 ? khatmaIndex + 1 : 1;
    const ORDINALS = ['','الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'];
    const toAr = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
    const khatmaLabel = num <= 10 ? `الختمة ${ORDINALS[num]}` : `الختمة ${toAr(num)}`;
    const khatmaDate = new Date(k.timestamp);
    const [, hDay, hMonth, hYear] = calcHijriOffline(khatmaDate);
    // التاريخ والوقت على البطاقة بأرقام إنجليزية
    const hijriDate = `${hDay} ${hMonth} ${hYear} هـ`;
    const hour12 = khatmaDate.getHours() % 12 || 12;
    const timeLabel = `${hour12}:${String(khatmaDate.getMinutes()).padStart(2, '0')} ${khatmaDate.getHours() >= 12 ? 'pm' : 'am'}`;

    const rrect = (c, x, y, w, h, r) => {
      c.beginPath();
      c.moveTo(x + r, y); c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    };
    const diamond = (c, cx, cy, r) => {
      c.beginPath();
      c.moveTo(cx, cy - r); c.lineTo(cx + r, cy);
      c.lineTo(cx, cy + r); c.lineTo(cx - r, cy);
      c.closePath();
    };
    const drawStar = (c, cx, cy, spikes, ro, ri) => {
      let a = -Math.PI / 2;
      const step = Math.PI / spikes;
      c.beginPath();
      c.moveTo(cx + ro * Math.cos(a), cy + ro * Math.sin(a));
      for (let i = 0; i < spikes; i++) {
        a += step; c.lineTo(cx + ri * Math.cos(a), cy + ri * Math.sin(a));
        a += step; c.lineTo(cx + ro * Math.cos(a), cy + ro * Math.sin(a));
      }
      c.closePath();
    };
    const wrapText = (c, text, maxW) => {
      const words = text.split(' ');
      const lines = [];
      let cur = '';
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word;
        if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = word; }
        else { cur = test; }
      }
      if (cur) lines.push(cur);
      return lines;
    };

    const W = 600, H = 900;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    // Background
    ctx.fillStyle = '#1c3d0d';
    ctx.fillRect(0, 0, W, H);

    // Gold top bar
    ctx.fillStyle = '#c9a84c';
    ctx.fillRect(0, 0, W, 12);

    // Header bg
    ctx.fillStyle = '#152e09';
    ctx.fillRect(0, 12, W, 155);

    // Header bottom border
    ctx.strokeStyle = 'rgba(201,168,76,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 167); ctx.lineTo(W, 167); ctx.stroke();

    // Geometric ornament row
    ctx.strokeStyle = 'rgba(201,168,76,0.55)';
    ctx.lineWidth = 1;
    [60, 90, 120].forEach(x => { diamond(ctx, x, 42, 10); ctx.stroke(); });
    [480, 510, 540].forEach(x => { diamond(ctx, x, 42, 10); ctx.stroke(); });
    ctx.setLineDash([4, 8]);
    ctx.strokeStyle = 'rgba(201,168,76,0.3)';
    ctx.beginPath(); ctx.moveTo(140, 42); ctx.lineTo(282, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(318, 42); ctx.lineTo(460, 42); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(201,168,76,0.75)';
    ctx.beginPath(); ctx.arc(300, 42, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(201,168,76,0.4)';
    ctx.beginPath(); ctx.arc(280, 42, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(320, 42, 3, 0, Math.PI * 2); ctx.fill();

    // App name
    ctx.fillStyle = '#c9a84c';
    ctx.font = 'bold 54px Tajawal, Arial';
    ctx.fillText('خماسيات', 300, 116);

    // Subtitle
    ctx.fillStyle = 'rgba(201,168,76,0.45)';
    ctx.font = '22px Tajawal, Arial';
    ctx.fillText('تطبيق القرآن الكريم', 300, 150);

    // Quran book icon
    const ic = { x: 272, y: 192, w: 56, h: 62, r: 6 };
    ctx.fillStyle = 'rgba(201,168,76,0.1)';
    rrect(ctx, ic.x, ic.y, ic.w, ic.h, ic.r); ctx.fill();
    ctx.strokeStyle = '#c9a84c'; ctx.lineWidth = 1.5;
    rrect(ctx, ic.x, ic.y, ic.w, ic.h, ic.r); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,168,76,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(300, ic.y + 4); ctx.lineTo(300, ic.y + ic.h - 4); ctx.stroke();
    ctx.fillStyle = 'rgba(201,168,76,0.5)';
    [0, 8, 16, 24].forEach(o => {
      ctx.fillRect(ic.x + 7, ic.y + 14 + o, 13, 2);
      ctx.fillRect(300 + 7, ic.y + 14 + o, 13, 2);
    });

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Tajawal, Arial';
    ctx.fillText('ختمة القرآن الكريم', 300, 312);

    // Khatma badge
    ctx.font = '26px Tajawal, Arial';
    const bw = Math.max(ctx.measureText(khatmaLabel).width + 60, 180);
    const bx = 300 - bw / 2, by = 328, bh = 44;
    ctx.fillStyle = 'rgba(201,168,76,0.08)';
    rrect(ctx, bx, by, bw, bh, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,76,0.45)'; ctx.lineWidth = 1.5;
    rrect(ctx, bx, by, bw, bh, 22); ctx.stroke();
    ctx.fillStyle = '#d4b060';
    ctx.fillText(khatmaLabel, 300, by + 30);

    // Divider with star
    ctx.strokeStyle = 'rgba(201,168,76,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(80, 402); ctx.lineTo(270, 402); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(330, 402); ctx.lineTo(520, 402); ctx.stroke();
    ctx.fillStyle = 'rgba(201,168,76,0.55)';
    drawStar(ctx, 300, 402, 5, 9, 4); ctx.fill();

    // Dynamic content
    let curY = 448;

    if (k.intention) {
      ctx.fillStyle = '#d4b060';
      ctx.font = '22px Tajawal, Arial';
      ctx.fillText('النية', 300, curY); curY += 42;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '30px Tajawal, Arial';
      wrapText(ctx, k.intention, 460).slice(0, 2).forEach(line => {
        ctx.fillText(line, 300, curY); curY += 44;
      });
      curY += 10;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.font = '24px Tajawal, Arial';
    ctx.fillText(`${hijriDate} — ${timeLabel}`, 300, curY); curY += 55;

    // Verse box
    const verseBoxX = 56, verseBoxW = 488;
    const verse = '﴿وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ﴾';
    ctx.font = '28px Amiri, serif';
    const verseLines = wrapText(ctx, verse, 420);
    const verseBoxH = verseLines.length * 48 + 62;
    const verseBoxY = curY;

    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    rrect(ctx, verseBoxX, verseBoxY, verseBoxW, verseBoxH, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(201,168,76,0.15)'; ctx.lineWidth = 1;
    rrect(ctx, verseBoxX, verseBoxY, verseBoxW, verseBoxH, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,168,76,0.65)'; ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(verseBoxX + verseBoxW - 3, verseBoxY + 18);
    ctx.lineTo(verseBoxX + verseBoxW - 3, verseBoxY + verseBoxH - 18);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '28px Amiri, serif';
    verseLines.forEach((line, i) => { ctx.fillText(line, 300, verseBoxY + 46 + i * 48); });
    ctx.fillStyle = 'rgba(201,168,76,0.4)';
    ctx.font = '20px Tajawal, Arial';
    ctx.fillText('الإسراء: ٨٢', 300, verseBoxY + verseBoxH - 14);

    // Footer ornament
    ctx.strokeStyle = 'rgba(201,168,76,0.3)'; ctx.lineWidth = 0.9;
    [260, 300, 340].forEach(x => { diamond(ctx, x, H - 34, 7); ctx.stroke(); });
    ctx.fillStyle = 'rgba(201,168,76,0.18)';
    ctx.font = '16px Tajawal, Arial';
    ctx.fillText('خماسيات', 300, H - 18);

    // Gold bottom bar
    ctx.fillStyle = '#c9a84c';
    ctx.fillRect(0, H - 12, W, 12);

    // Share / download
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) { alert('تعذّر إنشاء الصورة'); return; }

    // ── Native Android/iOS via Capacitor ──────────────────────────────────
    if (Capacitor.isNativePlatform()) {
      try {
        const base64 = canvas.toDataURL('image/png').split(',')[1];
        const fileName = `khatma_${Date.now()}.png`;
        await Filesystem.writeFile({ path: fileName, data: base64, directory: Directory.Cache });
        const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        setIsPreparingShare(false);
        await Share.share({ title: 'ختمة القرآن الكريم', files: [uri] });
        await Filesystem.deleteFile({ path: fileName, directory: Directory.Cache });
      } catch (e) {
        if (e?.message !== 'Share canceled') alert('تعذّر المشاركة: ' + (e?.message || ''));
      }
      return;
    }

    // ── Web browser fallback ──────────────────────────────────────────────
    setIsPreparingShare(false);
    const file = new File([blob], 'khatma.png', { type: 'image/png' });
    let shared = false;
    if (navigator.share) {
      try {
        const canShare = !navigator.canShare || navigator.canShare({ files: [file] });
        if (canShare) {
          await navigator.share({ files: [file], title: 'ختمة القرآن الكريم' });
          shared = true;
        }
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    if (!shared) {
      const a = document.createElement('a');
      a.download = 'khatma.png';
      a.href = canvas.toDataURL('image/png');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    } finally {
      setIsPreparingShare(false);
    }
  };

  // تجهيز الدالة ليتم استدعاؤها من كود الجافا في أندرويد ستوديو
  useEffect(() => {
    window.handleAndroidBack = () => {
      return backHandlerRef.current();
    };

    return () => {
      delete window.handleAndroidBack;
    };
  }, []);

  return (
    <div className={`app-container ${isNightMode ? 'night-mode' : ''}${showFloatingHome ? ' has-home-btn' : ''}`} data-accent={accentTheme} style={{
      '--app-font-size': `${fontSize}px`,
      '--app-font-family': fontFamily,
      '--app-font-weight': fontWeight,
      '--app-font-color': resolvedFontColor,
      display: 'flex',
      flexDirection: 'column'
    }}>
      {counterConfirm.type && (
        <div className="session-overlay" dir="rtl" style={{ zIndex: 10001, backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
          <div style={{
            background: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
            padding: '24px',
            borderRadius: '16px',
            maxWidth: '320px',
            width: '90%',
            textAlign: 'center',
            boxShadow: '0 10px 40px rgba(0,0,0,0.4)'
          }}>
            <h3 style={{ marginTop: 0, color: 'var(--app-text)', fontSize: '18px', marginBottom: '12px' }}>
              {counterConfirm.type === 'reset' ? 'تصفير العداد' : 'مسح العداد'}
            </h3>
            <p style={{ color: 'var(--app-muted)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.6' }}>
              {counterConfirm.type === 'reset' 
                ? 'هل أنت متأكد أنك تريد تصفير هذا العداد والبدء من جديد؟' 
                : 'هل أنت متأكد أنك تريد مسح هذا العداد نهائياً؟'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                className="night-counter-chip active"
                style={{ flex: 1, margin: 0, background: 'var(--app-danger)', color: '#fff', border: 'none' }}
                onClick={() => {
                  if (counterConfirm.type === 'reset') {
                    setNightCounters(prev => prev.map(counter => (counter.id === counterConfirm.id ? { ...counter, value: counterStart(counter) } : counter)));
                  } else if (counterConfirm.type === 'delete') {
                    setNightCounters(prev => (prev.length <= 1 ? prev : prev.filter(counter => counter.id !== counterConfirm.id)));
                  }
                  setCounterConfirm({ type: null, id: null });
                }}
              >
                {counterConfirm.type === 'reset' ? 'تصفير' : 'مسح'}
              </button>
              <button type="button" className="night-counter-chip" style={{ flex: 1, margin: 0 }} onClick={() => setCounterConfirm({ type: null, id: null })}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
      {hijriReminder.open && (
        <HijriMonthsReminder
          message={hijriReminder.message}
          onClose={hijriReminder.close}
          onPostpone={hijriReminder.postpone}
          backRef={celebrationBackRef}
        />
      )}
      {!hijriReminder.open && <WebUpdateBar backRef={celebrationBackRef} />}
      <WebUpdateSheet backRef={webUpdateBackRef} />
      {isKhatmaProgressOpen && (
        <KhatmaProgressDialog
          khatmas={khatmaList}
          pages={khatmaPages.pages}
          onReset={() => { khatmaPages.reset(); clearReadRanges(); }}
          today={dayKey()}
          onClose={closeKhatmaProgress}
          backRef={celebrationBackRef}
        />
      )}
      {isKhatmaCongratsOpen && (
        <CelebrationDialog
          title={KHATMA_DONE_TITLE}
          message={khatmaDoneMessage(khitmaUnlocked ? khatmaList.length : null, MUSHAF.totalPages)}
          primaryLabel={KHATMA_DONE_BUTTON}
          onPrimary={closeKhatmaCongrats}
          onClose={closeKhatmaCongrats}
          backRef={celebrationBackRef}
        />
      )}
      {isExitConfirmOpen && (
        <div className="session-overlay" dir="rtl" style={{ zIndex: isHifzOpen ? 11700 : 10002, backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
          <div style={{
            background: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
            padding: '24px',
            borderRadius: '16px',
            maxWidth: '320px',
            width: '90%',
            textAlign: 'center',
            boxShadow: '0 10px 40px rgba(0,0,0,0.4)'
          }}>
            <h3 style={{ marginTop: 0, color: 'var(--app-text)', fontSize: '18px', marginBottom: '12px' }}>الخروج من التطبيق</h3>
            <p style={{ color: 'var(--app-muted)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.6' }}>هل تريد الخروج من التطبيق؟</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                className="night-counter-chip active"
                style={{ flex: 1, margin: 0, background: 'var(--app-danger)', color: '#fff', border: 'none' }}
                onClick={() => { if (window.AndroidApp && window.AndroidApp.finishApp) window.AndroidApp.finishApp(); else leaveSite(); }}
              >
                خروج
              </button>
              <button type="button" className="night-counter-chip" style={{ flex: 1, margin: 0 }} onClick={() => setIsExitConfirmOpen(false)}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
      {isResetConfirmOpen && (
        <div className="session-overlay" dir="rtl" style={{ zIndex: 10001, backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
          <div style={{
            background: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
            padding: '24px',
            borderRadius: '16px',
            maxWidth: '380px',
            width: '90%',
            textAlign: 'center',
            boxShadow: '0 10px 40px rgba(0,0,0,0.4)'
          }}>
            <h3 style={{ marginTop: 0, color: 'var(--app-text)', fontSize: '18px', marginBottom: '12px' }}>إعادة تعيين التطبيق</h3>
            <p style={{ color: 'var(--app-muted)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.6' }}>
              سيتم مسح كل البيانات المحفوظة على هذا الجهاز (موضع القراءة، المثبّتات، الاختبارات، العدادات، الخطّ…) والبدء من جديد. لا يمكن التراجع.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                className="night-counter-chip active"
                style={{ flex: 1, margin: 0, background: 'var(--app-danger)', color: '#fff', border: 'none' }}
                onClick={() => { handleStartFresh(); setIsResetConfirmOpen(false); }}
              >
                إعادة تعيين
              </button>
              <button type="button" className="night-counter-chip" style={{ flex: 1, margin: 0 }} onClick={() => setIsResetConfirmOpen(false)}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
      {/* الأزرار العلوية */}
      {!isQuizMode && viewMode !== 'starred' && viewMode !== 'page-starred' && viewMode !== 'page-ends-starred' && viewMode !== 'night-counter' && viewMode !== 'quranic-wonders' && viewMode !== 'surah-pages' && (
      <div className="action-buttons-container upper-actions">
        {(isPageStartsMode || isPageEndsMode || isNightCounterMode || isSurahFivesMode) && (
          <>
            {!isNightCounterMode && (
              <button
                className="action-icon"
                title="العودة للقراءة"
                onClick={() => setViewMode('khmasiyat')}
              >
                <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
                  <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                </svg>
              </button>
            )}
            {viewMode === 'page-starts' && <PageNumbersToggle on={pageStartNumbers.always} onToggle={pageStartNumbers.toggle} />}
          </>
        )}
        {viewMode === 'shared-verses' && (
          <button
            className="action-icon"
            title="العودة للقراءة"
            onClick={() => backHandlerRef.current()}
          >
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
          </button>
        )}
        {!isPageStartsMode && !isPageEndsMode && !isNightCounterMode && !isSurahFivesMode && viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
          <>
            <div className="icon-wrapper" ref={moreMenuRef}>
              <button
                className="action-icon"
                title="المزيد"
                onClick={() => {
                  setIsMoreMenuOpen(prev => !prev);
                  setIsFontMenuOpen(false);
                  setIsPageStartsMenuOpen(false);
                  setIsAyahMenuOpen(false);
                }}
                style={{ backgroundColor: isMoreMenuOpen ? 'var(--app-warn)' : '' }}
              >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                  <circle cx="12" cy="5" r="2.2" />
                  <circle cx="12" cy="12" r="2.2" />
                  <circle cx="12" cy="19" r="2.2" />
                </svg>
              </button>
              {isMoreMenuOpen && (
                <div className="ayah-menu-popover more-menu-popover more-menu-list" dir="rtl" style={{ minWidth: '180px' }}>
                  {['المصحف', 'العداد', 'ختماتي', 'الآيات المقروءة', 'المحفوظات', 'إجازاتي', ...(canFiqh ? ['فقهيات'] : []), ...(canNotebook ? ['دفتر التحديثات'] : []), ...(canDocs ? ['وثائقي'] : []), ...(isOwner ? ['سجل الأخطاء', 'سجل الأمان'] : []), ...(canLibrary ? ['المكتبة'] : []), ...(canAgent ? ['المساعد'] : []), ...(canVirtues ? ['خواص السور', 'الأحراز والتعاويذ'] : []), 'فأل القرآن', 'البحث في القرآن', 'الوضع الليلي', ACCENT_THEME_LABEL, 'الخط', 'حجم العرض', 'شاشة البداية', 'إعدادات الصوت', 'خماسيات - سور', 'اختبار سور', 'عجائب قرآنية', 'شرح البرنامج', 'تواصل معنا', 'مزامنة QR', 'المزامنة السحابية', 'السور المتشابهة في العدد', ...(Capacitor.isNativePlatform() ? [] : ['تحديث الموقع']), 'إعادة تعيين التطبيق'].map(option => (
                    <button
                      key={`more-${option}`}
                      type="button"
                      className={`ayah-menu-item more-menu-row ${(option === 'الوضع الليلي' && isNightMode) || (option === 'السور المتشابهة في العدد' && viewMode === 'shared-verses') ? 'active' : ''}`}
                      onClick={() => {
                        if (option === 'المصحف') { mainKeyboard.closeKeyboard(); setIsMushafOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'العداد') { setViewMode('night-counter'); setIsMoreMenuOpen(false); return; }
                        if (option === 'الآيات المقروءة') { mainKeyboard.closeKeyboard(); setIsVersesReadOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'ختماتي') { mainKeyboard.closeKeyboard(); setIsKhatmaListOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'إجازاتي') { mainKeyboard.closeKeyboard(); setIsIjazatOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'المحفوظات') { setIsSavedSessionsOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'دفتر التحديثات') { mainKeyboard.closeKeyboard(); setIsNotebookOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'سجل الأخطاء') { setIsErrorLogOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'سجل الأمان') { setIsSecurityLogOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'خواص السور') { mainKeyboard.closeKeyboard(); setIsVirtuesOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'الأحراز والتعاويذ') { mainKeyboard.closeKeyboard(); setIsAmuletsOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'وثائقي') { mainKeyboard.closeKeyboard(); setIsDocsOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'المكتبة') { mainKeyboard.closeKeyboard(); setIsLibraryOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'المساعد') { mainKeyboard.closeKeyboard(); setIsAgentOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'فقهيات') { mainKeyboard.closeKeyboard(); setIsFiqhOpen(true); setIsMoreMenuOpen(false); return; }
                        if (option === 'فأل القرآن') { mainKeyboard.closeKeyboard(); setIsFalOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'البحث في القرآن') { mainKeyboard.closeKeyboard(); setIsSearchOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'خماسيات - سور') { mainKeyboard.closeKeyboard(); setSurahFivesIndex(0); setViewMode('surah-fives'); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'الوضع الليلي') { setIsNightMode(prev => !prev); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === ACCENT_THEME_LABEL) { setAccentTheme(nextAccentTheme); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'إعدادات الصوت') { mainKeyboard.closeKeyboard(); setIsAudioSettingsOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'تواصل معنا') { mainKeyboard.closeKeyboard(); setIsContactOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'شاشة البداية') { mainKeyboard.closeKeyboard(); setIsSplashSettingsOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'حجم العرض') { mainKeyboard.closeKeyboard(); setIsScaleOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'الخط') { mainKeyboard.closeKeyboard(); setIsMoreMenuOpen(false); setIsFontMenuOpen(true); return; }
                        if (option === 'عجائب قرآنية') { mainKeyboard.closeKeyboard(); setViewMode('quranic-wonders'); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'اختبار سور') { mainKeyboard.closeKeyboard(); setActiveSurahNamesQuiz(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'شرح البرنامج') { mainKeyboard.closeKeyboard(); setIsUserManualOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'مزامنة QR') { mainKeyboard.closeKeyboard(); setIsQRSyncOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'المزامنة السحابية') { mainKeyboard.closeKeyboard(); setIsSyncPanelOpen(true); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'السور المتشابهة في العدد') { setViewMode(prev => prev === 'shared-verses' ? 'khmasiyat' : 'shared-verses'); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); return; }
                        if (option === 'تحديث الموقع') { mainKeyboard.closeKeyboard(); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); openWebUpdateSheet(); return; }
                        if (option === 'إعادة تعيين التطبيق') { mainKeyboard.closeKeyboard(); setIsMoreMenuOpen(false); setIsFontMenuOpen(false); setIsResetConfirmOpen(true); return; }
                        setIsMoreMenuOpen(false);
                      }}
                    >
                      <MoreMenuItemContent option={option} label={option === ACCENT_THEME_LABEL ? `${option}: ${ACCENT_THEME_NAMES[accentTheme]}` : option} />
                    </button>
                  ))}
                </div>
              )}
              {isFontMenuOpen && (
                <div className="settings-popover more-menu-settings">
                  <div className="settings-row font-size-ctrl">
                    <button type="button" onClick={() => setFontSize(s => Math.max(16, s - 2))}>-</button>
                    <span>{fontSize}</span>
                    <button type="button" onClick={() => setFontSize(s => Math.min(100, s + 2))}>+</button>
                  </div>
                  <div className="settings-row">
                    <select className="font-family-select" value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
                      <option value="'Tajawal', sans-serif">تجوال</option>
                      <option value="'Amiri Quran', serif">أميري قرآني</option>
                      <option value="'Scheherazade New', serif">شهرزاد</option>
                      <option value="'Noto Naskh Arabic', serif">نوتو نسخ</option>
                      <option value="'Amiri', serif">أميري (عادي)</option>
                    </select>
                  </div>
                  <div className="segmented-control">
                    <button type="button" className={fontWeight === 'normal' ? 'active' : ''} onClick={() => setFontWeight('normal')}>عادي</button>
                    <button type="button" className={fontWeight === 'bold' ? 'active' : ''} onClick={() => setFontWeight('bold')}>عريض</button>
                  </div>
                  <div className="settings-row colors-row">
                    {['#000000', 'darkgreen', '#d9534f', '#007bff', '#ffffff', '#be185d', '#b45309'].map(c => (
                      <button
                        key={c}
                        style={{ backgroundColor: c, border: c === '#ffffff' && fontColor !== '#ffffff' ? '1px solid #ccc' : '' }}
                        className={`color-btn ${fontColor === c ? 'active' : ''}`}
                        onClick={() => setFontColor(c)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="icon-wrapper" ref={pageStartsMenuRef}>
              <button
                className="action-icon menu-main-btn"
                title="القائمة"
                onClick={() => {
                  setIsPageStartsMenuOpen(prev => !prev);
                  setIsMoreMenuOpen(false);
                  setIsAyahMenuOpen(false);
                  setIsFontMenuOpen(false);
                }}
                style={{ backgroundColor: isPageStartsMenuOpen ? 'var(--app-warn)' : '' }}
              >
                <img src={menuMainIcon} alt="القائمة" className="menu-main-icon" />
              </button>
              {isPageStartsMenuOpen && (
                <div className="ayah-menu-popover popover-align-right" dir="rtl">
                  {pageStartsOptions.map(option => (
                    <button
                      key={option}
                      type="button"
                      className="ayah-menu-item"
                      onClick={() => handlePageStartsOptionClick(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="icon-wrapper" ref={ayahMenuRef}>
              <button
                className="action-icon"
                title="اختبارات الآيات"
                onClick={() => {
                  setIsAyahMenuOpen(prev => !prev);
                  setIsPageStartsMenuOpen(false);
                  setIsMoreMenuOpen(false);
                  setIsFontMenuOpen(false);
                }}
                style={{ backgroundColor: isAyahMenuOpen ? 'var(--app-warn)' : '' }}
              >
                <span
                  style={{
                    fontSize: '22px',
                    fontWeight: 800,
                    lineHeight: 1,
                    letterSpacing: '0.5px',
                    display: 'inline-block',
                    transform: 'scaleX(1.12)'
                  }}
                >
                  آية
                </span>
              </button>
              {isAyahMenuOpen && (
                <div className="ayah-menu-popover" dir="rtl">
                  {ayahTestOptions.map(option => (
                    <button
                      key={option.id}
                      type="button"
                      className="ayah-menu-item"
                      onClick={() => handleAyahOptionClick(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      )}

      {viewMode === 'quranic-wonders' && (
        <QuranicWonders
          onClose={() => setViewMode('khmasiyat')}
          notes={quranicWondersNotes}
          setNotes={setQuranicWondersNotes}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fontWeight={fontWeight}
          fontColor={fontColor}
          isNightMode={isNightMode}
        />
      )}
      {activeAyahTest === 'khmasiyat' && (
        <div style={{ flexGrow: 1, overflowY: 'auto' }}>
          <KhmasiyatQuiz onClose={() => setActiveAyahTest(null)} backRef={celebrationBackRef} />
        </div>
      )}

      {activeAyahTest === 'random-ayat' && (
        <div style={{ flexGrow: 1, overflowY: 'auto' }}>
          <RandomAyahQuiz onClose={() => setActiveAyahTest(null)} backRef={celebrationBackRef} />
        </div>
      )}

      {activeAyahTest === 'surah-count' && (
        <div style={{ flexGrow: 1, overflowY: 'auto' }}>
          <SurahCountQuiz onClose={() => setActiveAyahTest(null)} backRef={celebrationBackRef} />
        </div>
      )}

      {activePageStartsTest === 'page-starts' && (
        <div style={{ flexGrow: 1, overflowY: 'auto' }}>
          <PageStartsQuiz onClose={() => setActivePageStartsTest(null)} backRef={celebrationBackRef} />
        </div>
      )}

      {activeSurahNamesQuiz && (
        <div style={{ flexGrow: 1, overflowY: 'auto' }}>
          <SurahNamesQuiz onClose={() => setActiveSurahNamesQuiz(false)} backRef={celebrationBackRef} />
        </div>
      )}

      {isUserManualOpen && (
        <div className="shared-verses-container" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, backgroundColor: 'var(--app-bg)', overflowY: 'auto' }}>
          <UserManual onClose={() => setIsUserManualOpen(false)} />
          <button className="khmasiyat-quiz-btn secondary" onClick={() => setIsUserManualOpen(false)} style={{ margin: '20px auto', display: 'block' }}>إغلاق</button>
        </div>
      )}

      {!isQuizMode && viewMode !== 'quranic-wonders' && ( // إخفاء هذا القسم عند تفعيل عجائب قرآنية
        <>
      {viewMode === 'starred' || viewMode === 'page-starred' || viewMode === 'page-ends-starred' ? (
        <>
          <div className="top-stars-container starred-mode-stars">
            <button
              className="top-star-btn"
              title="العودة للقراءة"
              onClick={() => setViewMode(viewMode === 'page-starred' ? 'page-starts' : viewMode === 'page-ends-starred' ? 'page-ends' : 'khmasiyat')}
              style={{ color: 'var(--app-warn)' }}
            >
              <span style={{ fontSize: '26px', fontWeight: 'bold', paddingTop: '2px' }}>{viewMode === 'page-starred' ? starredPages.size : viewMode === 'page-ends-starred' ? starredPageEnds.size : starredIndices.size}</span>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
              </svg>
            </button>
            <button 
              className="top-star-btn"
              disabled={true}
              style={{ color: 'var(--app-accent)', opacity: 0.5 }}
            >
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>
            </button>
          </div>
          <div className="starred-list-container">
          {viewMode === 'page-starred' ? (
            starredPagesArray.length === 0 ? (
              <div className="empty-starred">لا توجد صفحات مثبتة بعد</div>
            ) : (
              starredPagesArray.map(index => {
                const verse = pageStartsData[index];
                return (
                  <div
                    key={index}
                    className="starred-rectangle"
                    onClick={() => {
                      setCurrentPageIndex(index);
                      setViewMode('page-starts');
                    }}
                  >
                    <div className="starred-title">سورة {SURAH_NAMES[verse.s - 1]} - صفحة {verse.page}</div>
                    <div className="starred-preview starred-preview--blurred">
                      {verse?.t} <span className="starred-verse-num">﴿{verse?.a}﴾</span>
                    </div>
                  </div>
                );
              })
            )
          ) : viewMode === 'page-ends-starred' ? (
            starredPageEndsArray.length === 0 ? (
              <div className="empty-starred">لا توجد نهايات صفحات مثبتة بعد</div>
            ) : (
              starredPageEndsArray.map(index => {
                const verse = pageEndsData[index];
                if (!verse) return null;
                return (
                  <div
                    key={index}
                    className="starred-rectangle"
                    onClick={() => { setCurrentPageEndIndex(index); setViewMode('page-ends'); }}
                  >
                    <div className="starred-title">سورة {SURAH_NAMES[verse.s - 1]} - صفحة {verse.page}</div>
                    <div className="starred-preview starred-preview--blurred">
                      {verse?.t} <span className="starred-verse-num">﴿{verse?.a}﴾</span>
                    </div>
                  </div>
                );
              })
            )
          ) : (
            starredArray.length === 0 ? (
              <div className="empty-starred">لا توجد خماسيات مثبتة بعد</div>
            ) : (
              starredArray.map(index => {
                const kh = getSurahAndRange(index, stepSize);
                const lastVerseIdx = kh.absoluteEndIndex - 1;
                const verse = QURAN_VERSES[lastVerseIdx];
                return (
                  <div
                    key={index}
                    className="starred-rectangle"
                    onClick={() => { setCurrentIndex(index); setViewMode('khmasiyat'); }}
                  >
                    <div className="starred-title">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style={{ verticalAlign: 'middle', marginLeft: '6px', color: 'var(--app-warn)' }}>
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                      </svg>
                      سورة {kh.name}
                    </div>
                    <div className="starred-preview starred-preview--blurred">
                      {verse?.t} <span className="starred-verse-num">﴿{verse?.a}﴾</span>
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>
      </>
      ) : (
        <div className={`content-layout ${viewMode === 'night-counter' ? 'night-counter-layout' : ''}`} onTouchStart={onSwipeTouchStart} onTouchEnd={onSwipeTouchEnd} style={{ flexGrow: 1, overflow: 'hidden', minHeight: 0 }}>
          {viewMode !== 'shared-verses' && viewMode !== 'night-counter' && viewMode !== 'surah-fives' && viewMode !== 'surah-pages' && <div className="top-stars-container inside-text-field">
            <button
              className="top-star-btn"
              title={isPageStartsMode ? "قائمة الصفحات للتثبيت" : isPageEndsMode ? "قائمة نهايات صفحات" : "قائمة الخماسيات للتثبيت"}
              onClick={() => {
                // تحديد الوضع والموضع الحاليين للقراءة
                const readMode = isPageStartsMode ? 'page-starts' : viewMode === 'page-ends' ? 'page-ends' : 'khmasiyat';
                const readIndex = readMode === 'page-starts' ? currentPageIndex : readMode === 'page-ends' ? currentPageEndIndex : currentIndex;
                // التقاط مرساة جديدة إن لم توجد مرساة أو كانت لقسم مختلف (يمنع بقاء مرساة قديمة من قسم آخر)
                if (!reviewAnchor || reviewAnchor.mode !== readMode) {
                  setReviewAnchor({ mode: readMode, index: readIndex });
                }
                if (isPageStartsMode) setViewMode('page-starred');
                else if (viewMode === 'page-ends') setViewMode('page-ends-starred');
                else setViewMode('starred');
              }}
              style={{ color: 'var(--app-accent)' }}
            >
              <span style={{ fontSize: '26px', fontWeight: 'bold', paddingTop: '2px' }}>
                {isPageStartsMode ? starredPages.size : viewMode === 'page-ends' ? starredPageEnds.size : starredIndices.size}
              </span>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
              </svg>
            </button>
            {viewMode === 'khmasiyat' && khmasiyatPageNumber && (
              <div className="khmasiyat-page-display">
                صفحة {khmasiyatPageNumber}
              </div>
            )}
            {isPageStartsMode && pageStartsData.length > 0 && (
              <div className="khmasiyat-page-display">
                صفحة {currentPageIndex + 1}
              </div>
            )}
            {viewMode === 'page-ends' && pageEndsData.length > 0 && (
              <div className="khmasiyat-page-display">
                صفحة {currentPageEndIndex + 1}
              </div>
            )}
            <button
              className="top-star-btn"
              title={isPageStartsMode ? "تثبيت الصفحة" : viewMode === 'page-ends' ? "تثبيت نهاية الصفحة" : "تثبيت الخماسية"}
              onClick={() => {
                if (isPageStartsMode) togglePageStar(currentPageIndex);
                else if (viewMode === 'page-ends') togglePageEndStar(currentPageEndIndex);
                else toggleStar(currentIndex);
              }}
              style={{ color: (
                isPageStartsMode ? starredPages.has(currentPageIndex) :
                viewMode === 'page-ends' ? starredPageEnds.has(currentPageEndIndex) :
                starredIndices.has(currentIndex)
              ) ? 'var(--app-warn)' : 'var(--app-accent)' }}
            >
              {(
                isPageStartsMode ? starredPages.has(currentPageIndex) :
                viewMode === 'page-ends' ? starredPageEnds.has(currentPageEndIndex) :
                starredIndices.has(currentIndex)
              ) ? (
                <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>
              )}
            </button>
          </div>}

          {viewMode !== 'night-counter' && viewMode !== 'surah-pages' && (
            <button
              onClick={() => {
                if (viewMode === 'khmasiyat') {
                  setCurrentIndex(prev => Math.max(0, prev - 1));
                } else if (viewMode === 'shared-verses') {
                  setSharedGroupIndex(prev => Math.max(0, prev - 1));
                } else if (viewMode === 'page-starts') {
                  setCurrentPageIndex(prev => Math.max(0, prev - 1));
                } else if (viewMode === 'page-ends') {
                  setCurrentPageEndIndex(prev => Math.max(0, prev - 1));
                } else if (viewMode === 'surah-fives') {
                  setSurahFivesIndex(prev => Math.max(0, prev - 1));
                }
              }}
              className="nav-arrow prev-arrow"
              disabled={(viewMode === 'khmasiyat' && currentIndex === 0) ||
                        (viewMode === 'shared-verses' && sharedGroupIndex === 0) ||
                        (viewMode === 'page-starts' && currentPageIndex === 0) ||
                        (viewMode === 'page-ends' && currentPageEndIndex === 0) ||
                        (viewMode === 'surah-fives' && clampedSurahFivesIndex === 0)}
              title="السابق">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          )}
          
          {viewMode === 'night-counter' ? (
            <div className="night-counter-mode">
              <div className="night-counter-toolbar">
                <div className="night-counter-toolbar-side night-counter-toolbar-left">
                  <button
                    className="action-icon night-counter-top-btn"
                    title="الإعدادات"
                    onClick={() => setIsNightCounterSettingsOpen(prev => !prev)}
                    style={{ backgroundColor: isNightCounterSettingsOpen ? 'var(--app-warn)' : '' }}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                      <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.42 7.42 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7.42 7.42 0 0 0-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.81 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.5.38 1.05.7 1.63.94l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54c.58-.24 1.13-.56 1.63-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/>
                    </svg>
                  </button>
                </div>

                <div className="night-counter-toolbar-side night-counter-toolbar-center">
                  <button
                    className="action-icon night-counter-top-btn"
                    title="الشاشة الرئيسية"
                    onClick={goHome}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3.5 10.7 12 4.2l8.5 6.5" />
                      <path d="M5.9 9.7v9.5c0 .7.5 1.2 1.2 1.2h9.8c.7 0 1.2-.5 1.2-1.2V9.7" />
                      <path d="M9.9 20.4v-4.7h4.2v4.7" />
                    </svg>
                  </button>
                </div>

                <div className="night-counter-toolbar-side night-counter-toolbar-right">
                  <button
                    className="action-icon night-counter-top-btn"
                    title="العودة للقراءة"
                    onClick={() => {
                      if (counterSessionBackRef.current) { counterSessionBackRef.current(); return; }
                      stopwatch.leaveScreen(); setViewMode('khmasiyat');
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                      <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                    </svg>
                  </button>
                </div>
              </div>

              <StopwatchBar
                totalMs={stopwatch.totalMs}
                currentLapMs={stopwatch.currentLapMs}
                isRunning={stopwatch.isRunning}
                targetMs={targetMs}
                onToggle={stopwatch.toggle}
                onReset={stopwatch.reset}
                onOpenLapSheet={() => setIsLapSheetOpen(true)}
                onOpenResults={handleOpenResults}
                keepLap={stopwatch.keepLap}
                onToggleKeepLap={stopwatch.toggleKeepLap}
              />

              <ReviewRecorder page={activeNightCounter?.value ?? 0} backRef={reviewRecordingsBackRef} />
              <CounterVerseSession
                page={activeNightCounter?.value ?? 0}
                backRef={counterSessionBackRef}
                switchRef={counterSwitchRef}
                readSinceAt={lastKhatmaTime(khatmaList)}
                onLeave={() => { stopwatch.leaveScreen(); setViewMode('khmasiyat'); }}
              />
              <CounterPageHead page={activeNightCounter?.value ?? 0} onOpen={openVerseFromCounter} />
              <div className="night-counter-screen">
                <CounterFivesMarks
                  page={activeNightCounter?.value ?? 0}
                  onOpen={openFivesFromCounter}
                  backRef={counterMarksBackRef}
                >
                <button
                  type="button"
                  className="night-counter-circle"
                  style={{ background: 'none', border: 'none' }}
                  {...counterUpHold}
                  aria-label="night counter"
                >
                  <CounterRing value={activeNightCounter?.value ?? 0} status={lapStatus(stopwatch.currentLapMs, targetMs)} />
                </button>
                <CounterSectionName counters={nightCounters} activeId={activeNightCounterId} />
                </CounterFivesMarks>
                <CounterSectionArrows
                  counters={nightCounters}
                  activeId={activeNightCounterId}
                  onSelect={(id) => (counterSwitchRef.current
                    ? counterSwitchRef.current(() => setActiveNightCounterId(id), nightCounters.find((c) => c.id === id)?.name)
                    : setActiveNightCounterId(id))}
                />
              </div>

              {Number.isInteger(activeNightCounter?.limit) && (
                <div className="night-counter-limit" dir="ltr">
                  <span className="night-counter-pagination">{activeNightCounter?.limit}</span>
                  <span className="night-counter-separator">/</span>
                  <span className="night-counter-pagination">{activeNightCounter?.value ?? 0}</span>
                </div>
              )}

              <div className="night-counter-actions">
                <button
                  type="button"
                  className="night-counter-btn"
                  onClick={() => {
                    if (!activeNightCounter) return;
                    setCounterConfirm({ type: 'reset', id: activeNightCounterId });
                  }}
                  aria-label="تصفير"
                >
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
                    <path d="M12 5V2L7 7l5 5V8c2.97 0 5.44 2.16 5.91 5h2.02A8.004 8.004 0 0 0 12 5zm-5.91 6H4.07A8.004 8.004 0 0 0 12 19v3l5-5-5-5v3c-2.97 0-5.44-2.16-5.91-5z"/>
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    mainKeyboard.closeKeyboard();
                    // السجلّ خاص: لا نسجّل ختمة قبل الدخول حتى لا نكتب فوق سجلّ الخادم بقائمة فارغة
                    if (!khitmaUnlocked) { setIsKhatmaListOpen(true); return; }
                    setPendingKhatmaTime(Date.now());
                    setKhatmaIntentionInput('');
                    setShowKhatmaInput(true);
                  }}
                  title="سجِّل ختمة جديدة"
                  className="nc-khitma-circle"
                >
                  {/* علامة صحّ: حلقة مفتوحة من أعلى اليمين وذيل العلامة يخرج منها */}
                  <svg
                    viewBox="0 0 24 24" width="72" height="72" aria-hidden="true"
                    fill="none" stroke="currentColor"
                    strokeLinecap="round" strokeLinejoin="round"
                  >
                    <path d="M15.25 5.14A8.5 8.5 0 1 0 19.47 11.76" strokeWidth="2" />
                    <path d="M6.5 12.5 10 16.5 20 4" strokeWidth="3.2" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={`${khatmaList.length} ختمة مسجلة — اعرض تقدّم الختمة`}
                  title="تقدّم الختمة ومعدّل الختمات"
                  className="nc-khitma-circle nc-khitma-circle--globe"
                  style={{ flexDirection: 'column', lineHeight: '1.2', gap: '1px' }}
                  onClick={() => {
                    mainKeyboard.closeKeyboard();
                    // التقدّم يُحسب من تاريخ آخر ختمة، والسجلّ خاص: الدخول أوّلاً
                    if (!khitmaUnlocked) { setIsKhatmaListOpen(true); return; }
                    setIsKhatmaProgressOpen(true);
                  }}
                >
                  <KhatmaCountGlobe count={khatmaList.length} />
                </button>
                <button
                  type="button"
                  className="night-counter-btn night-counter-minus-btn"
                  {...counterDownHold}
                >
                  -
                </button>
              </div>
            </div>
          ) : viewMode === 'shared-verses' ? (
            <div className="verse-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: '48px', marginBottom: '20px' }}>
                {SHARED_VERSE_GROUPS[sharedGroupIndex]?.count ?? ''}
              </div>
              <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)`, lineHeight: '1.8' }}>
                {(SHARED_VERSE_GROUPS[sharedGroupIndex]?.surahs ?? []).map(s => `[${SURAH_NAMES[s - 1]}]`).join(' ، ')}
              </div>
            </div>
          ) : viewMode === 'surah-pages' ? (
            <div style={{ overflowY: 'auto', padding: '8px 4px', width: '100%' }} dir="rtl">
              {SURAH_METADATA
                .map((surah, i) => ({ surah, i }))
                .filter(({ i }) => SURAH_PAGE_COUNTS[i] >= 3)
                .map(({ surah, i }) => (
                  <div
                    key={surah.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '5px 14px',
                      color: fontColor,
                      fontWeight: fontWeight,
                      fontSize: `calc(${fontSize}px * 0.78)`,
                      borderBottom: '1px solid var(--app-muted)',
                      lineHeight: '1.5',
                    }}
                  >
                    <span>{surah.id}. {surah.name}</span>
                    <span style={{ fontWeight: 'bold', minWidth: '40px', textAlign: 'left' }}>{SURAH_PAGE_COUNTS[i]}</span>
                  </div>
                ))}
            </div>
          ) : viewMode === 'surah-fives' ? (
            <div className="verse-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: '54px', marginBottom: '12px' }}>
                {surahFivesSurahNumber}
              </div>
              <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.95)`, lineHeight: '1.8' }}>
                سورة {surahFivesSurahName}
              </div>
              <div style={{ marginTop: '12px', color: 'var(--app-muted)', fontWeight: 800, fontSize: '18px' }} dir="ltr">
                {clampedSurahFivesIndex + 1} / {SURAH_FIVES_ORDER.length}
              </div>
            </div>
          ) : viewMode === 'page-starts' && isPageStartsLoading ? (
            <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>جاري تحميل بيانات الصفحات...</div>
            </div>
          ) : viewMode === 'page-starts' && pageStartsError ? (
            <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ color: 'var(--app-danger)', fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>{pageStartsError}</div>
            </div>
          ) : viewMode === 'page-ends' && isPageEndsLoading ? (
            <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>جاري تحميل بيانات الصفحات...</div>
            </div>
          ) : viewMode === 'page-ends' && pageEndsError ? (
            <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ color: 'var(--app-danger)', fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>{pageEndsError}</div>
            </div>
          ) : (() => {
            const showKhBlur = viewMode === 'khmasiyat'
              && starredIndices.has(currentIndex)
              && !isKhRevealed;
            const showPageBlur = viewMode === 'page-starts'
              && starredPages.has(currentPageIndex)
              && !isPageRevealed;
            const showPageEndBlur = viewMode === 'page-ends'
              && starredPageEnds.has(currentPageEndIndex)
              && !isPageEndRevealed;
            const cornerNumber = viewMode === 'khmasiyat'
              ? currentVersesText[0]?.a
              : undefined;
            // أدوات الزاوية (الانتقال لسورة + خطوة التنقّل) في وضع الخماسيات وحده،
            // ولا تظهر تحت الطمس كي لا تكشف السورة قبل الضغط على «كشف»
            const cornerAction = (viewMode === 'khmasiyat' && !showKhBlur) ? (
              <CornerNav
                surahNumber={currentKhmasiyat.surah}
                surahName={currentKhmasiyat.name}
                step={stepSize}
                onSelectSurah={handleSurahJump}
                onSelectStep={handleStepChange}
                backRef={cornerNavBackRef}
              />
            ) : undefined;
            const cardHead = (viewMode === 'page-starts' && currentPageStartVerse)
              ? <PageStartNumber key={currentPageIndex} surah={currentPageStartVerse.s} ayah={currentPageStartVerse.a} always={pageStartNumbers.always} />
              : undefined;
            const cardClass = (viewMode === 'page-starts' || viewMode === 'page-ends' || viewMode === 'khmasiyat') ? 'page-card-style' : '';
            if (showKhBlur || showPageBlur || showPageEndBlur) {
              return (
                <div className="kh-blur-wrapper">
                  <TextDisplay verses={currentVersesText} cornerNumber={cornerNumber} cardClassName={cardClass} head={cardHead} />
                  <div className="kh-blur-overlay">
                    <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor" style={{ color: 'var(--app-warn)' }}>
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                    </svg>
                    <button
                      className="kh-reveal-btn"
                      onClick={() => {
                        if (showKhBlur) setIsKhRevealed(true);
                        else if (showPageBlur) setIsPageRevealed(true);
                        else setIsPageEndRevealed(true);
                      }}
                    >
                      كشف
                    </button>
                  </div>
                </div>
              );
            }
            // قلب البطاقة لملاحظات الآيات — في أوضاع البطاقة فقط، ويعود الوجه عند التنقّل
            const cardKey = cardKeyOf(currentVersesText);
            const notesFlip = (cardClass && cardKey) ? {
              flipped: flippedCardKey === cardKey,
              onFlip: () => setFlippedCardKey(prev => (prev === cardKey ? null : cardKey)),
              notes: verseNotes,
              onSave: saveVerseNote,
              onImport: mergeVerseNotes,
              editorBackRef: noteEditorBackRef,
              virtues: canVirtues,
            } : undefined;
            return <TextDisplay verses={currentVersesText} cornerNumber={cornerNumber} cornerAction={cornerAction} cardClassName={cardClass} notesFlip={notesFlip} verseStyle={cardClass ? { style: verseStyle.style, onChange: verseStyle.setStyle } : undefined} shine={viewMode === 'khmasiyat'} head={cardHead} onAsk={canAgent ? () => { mainKeyboard.closeKeyboard(); setIsAgentOpen(true); } : undefined} />;
          })()}
          {/* The main content area (TextDisplay, shared-verses, surah-fives)
              needs to be scrollable if its content overflows.
              This is handled by making content-layout a flex container and its children
              (like TextDisplay's verse-container) scrollable. */}
          
          {viewMode !== 'night-counter' && viewMode !== 'surah-pages' && (
            <button
              onClick={() => {
                if (viewMode === 'khmasiyat') {
                  setCurrentIndex(prev => Math.min(TOTAL_GROUPS - 1, prev + 1));
                } else if (viewMode === 'shared-verses') {
                  setSharedGroupIndex(prev => Math.min(SHARED_VERSE_GROUPS.length - 1, prev + 1));
                } else if (viewMode === 'page-starts') {
                  setCurrentPageIndex(prev => Math.min(pageStartsData.length - 1, prev + 1));
                } else if (viewMode === 'page-ends') {
                  setCurrentPageEndIndex(prev => Math.min(pageEndsData.length - 1, prev + 1));
                } else if (viewMode === 'surah-fives') {
                  setSurahFivesIndex(prev => Math.min(SURAH_FIVES_ORDER.length - 1, prev + 1));
                }
              }}
              className="nav-arrow next-arrow"
              disabled={(viewMode === 'khmasiyat' && currentIndex >= TOTAL_GROUPS - 1) || 
                        (viewMode === 'shared-verses' && sharedGroupIndex === SHARED_VERSE_GROUPS.length - 1) ||
                        (viewMode === 'page-starts' && currentPageIndex === pageStartsData.length - 1) ||
                        (viewMode === 'page-ends' && currentPageEndIndex === pageEndsData.length - 1) ||
                        (viewMode === 'surah-fives' && clampedSurahFivesIndex === SURAH_FIVES_ORDER.length - 1)}
              title="التالي">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          )}
        </div>
      )}

      {/* إشعار الانتقال إلى سورة جديدة — يظهر بين عرض الآية وأزرار الإجراءات */}
      {viewMode === 'khmasiyat' && !isQuizMode && (
        <SurahTransitionToast toast={surahToast} />
      )}

      {!isPageStartsMode && !isPageEndsMode && !isNightCounterMode && viewMode !== 'starred' && viewMode !== 'surah-fives' && viewMode !== 'quranic-wonders' && ( // إخفاء الأزرار السفلية
      <div className="action-buttons-container" ref={actionButtonsRef}>
        {viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
          <>
            <div className="icon-wrapper">
              {activeTooltip === 'verses' && (() => {
                const sameCountSurahs = SURAH_METADATA.filter(s => s.verseCount === verseCount).map(s => s.name);
                return (
                  <div className="surah-tooltip" style={{ whiteSpace: 'pre-wrap', textAlign: 'center', lineHeight: '1.4' }}>
                    {sameCountSurahs.length > 1 ? sameCountSurahs.join(' - ') : `عدد الآيات: ${verseCount}`}
                  </div>
                );
              })()}
              <button
                className="action-icon"
                title="عدد الآيات"
                onClick={() => setActiveTooltip(activeTooltip === 'verses' ? null : 'verses')}
              >
                <span style={{ fontSize: '20px', fontWeight: 'bold' }}>
                  {verseCount || '-'}
                </span>
              </button>
            </div>
          </>
        )}

        {viewMode !== 'shared-verses' && currentSurahPageCount >= 3 && (
          <div className="icon-wrapper">
            {activeTooltip === 'pages' && (
              <div className="surah-tooltip" style={{ textAlign: 'center' }}>
                عدد الصفحات: {currentSurahPageCount}
              </div>
            )}
            <button
              className="action-icon"
              title="عدد صفحات السورة"
              onClick={() => setActiveTooltip(activeTooltip === 'pages' ? null : 'pages')}
            >
              <span style={{ fontSize: '20px', fontWeight: 'bold' }}>
                {currentSurahPageCount}
              </span>
            </button>
          </div>
        )}
        
        {viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
          <button
            className="action-icon"
            title={isPlaying ? "إيقاف الصوت" : "تشغيل الصوت"}
            onClick={toggleAudio}
            style={{ backgroundColor: isPlaying ? 'var(--app-warn)' : '' }}
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
            )}
          </button>
        )}
        {/* بإذن المشرف: الانتقال إلى قسم الحفظ بلا تسجيل خروج */}
        {canSwitchSection && !isSurahFivesMode && viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
          <SectionSwitchIcon to="hifz" onClick={() => appSection.choose(SECTION.HIFZ)} />
        )}
      </div>
      )}

      {viewMode === 'khmasiyat' && viewMode !== 'quranic-wonders' && ( // إخفاء هذا القسم عند تفعيل عجائب قرآنية
        <>
          <div className="jump-to-container">
            <div className="jump-input-wrapper">
              <div className={`input-inner-wrapper ${jumpError ? 'shake border-error' : ''}`}>
                {!jumpInput && !jumpError && (
                  <div className="marquee-text">
                    أدخل رقم السورة + : + رقم الآية، مثلاً 55 : {stepSize} أو أدخل رقم ال{stepName} مثلاً 120
                  </div>
                )}
                <input
                  type="text"
                  value={jumpInput}
                  dir="ltr"
                  {...mainKeyboard.getInputProps('jump', { className: 'jump-input' })}
                />
              </div>
              <button onClick={() => { mainKeyboard.closeKeyboard(); handleJump(); }} className="jump-button">اذهب</button>
            </div>
            <div className="jump-error-container">
              {jumpError && <p className="jump-error-message">{jumpError}</p>}
            </div>
          </div>
          {renderReturnToAnchor()}
          <div className="progress-wrapper big-progress">
            <div className="progress-container">
              <div className="progress-bar" style={{ width: `${Math.min(((currentIndex + 1) / TOTAL_GROUPS) * 100, 100)}%` }}></div>
            </div>
            <div className="progress-text">
              {currentIndex + 1} / {TOTAL_GROUPS}
            </div>
          </div>
          <HomeFooter hijri={hijriData}>
            <AccountBadge account={account} onOpen={() => setIsSyncPanelOpen(true)} syncing={isSyncing} failed={syncFailed} onRetry={handleSyncRetry} />
          </HomeFooter>
        </>
      )}

      {viewMode === 'page-ends' && !isPageEndsLoading && pageEndsData.length > 0 && (
        <>
        <div className="jump-to-container">
          <div className="jump-input-wrapper">
            <div className={`input-inner-wrapper ${pageJumpError ? 'shake border-error' : ''}`}>
              <input
                type="text"
                value={pageJumpInput}
                placeholder="1"
                min="1"
                max="604"
                dir="ltr"
                {...mainKeyboard.getInputProps('pageJump', { className: 'jump-input' })}
              />
            </div>
            <button onClick={() => { mainKeyboard.closeKeyboard(); handlePageJump(); }} className="jump-button">اذهب</button>
          </div>
          <div className="jump-error-container">
            {pageJumpError && <p className="jump-error-message">{pageJumpError}</p>}
          </div>
        </div>
        {renderReturnToAnchor()}
        <div className="progress-wrapper big-progress">
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${Math.min(((currentPageEndIndex + 1) / 604) * 100, 100)}%`, backgroundColor: 'var(--app-warn)' }}></div>
          </div>
          <div className="progress-text">
            صفحة {currentPageEndIndex + 1} / 604
          </div>
        </div>
        </>
      )}
      {viewMode === 'page-starts' && !isPageStartsLoading && pageStartsData.length > 0 && viewMode !== 'quranic-wonders' && ( // إخفاء هذا القسم عند تفعيل عجائب قرآنية
        <>
        <div className="jump-to-container">
          <div className="jump-input-wrapper">
            <div className={`input-inner-wrapper ${pageJumpError ? 'shake border-error' : ''}`}>
              <input
                type="text"
                value={pageJumpInput}
                placeholder="1"
                min="1"
                max="604"
                dir="ltr"
                {...mainKeyboard.getInputProps('pageJump', { className: 'jump-input' })}
              />
            </div>
            <button onClick={() => { mainKeyboard.closeKeyboard(); handlePageJump(); }} className="jump-button">اذهب</button>
          </div>
          <div className="jump-error-container">
            {pageJumpError && <p className="jump-error-message">{pageJumpError}</p>}
          </div>
        </div>
        {renderReturnToAnchor()}
        <div className="progress-wrapper big-progress">
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${Math.min(((currentPageIndex + 1) / 604) * 100, 100)}%`, backgroundColor: 'var(--app-warn)' }}></div>
          </div>
          <div className="progress-text">
            صفحة {currentPageIndex + 1} / 604
          </div>
        </div>
        </>
      )}
      {isAudioSettingsOpen && (
        <AudioSettings
          activeReciter={activeReciter}
          setActiveReciter={setActiveReciter}
          currentSurahNumber={currentSurahNumber}
          onClose={() => setIsAudioSettingsOpen(false)}
        />
      )}
      {isNightCounterSettingsOpen && (
        <div className="session-overlay" dir="rtl" style={{ zIndex: 10000, backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
          <div className="session-card" style={{ maxWidth: '420px', maxHeight: 'calc(90 * var(--vh))', overflowY: 'auto', padding: '24px', textAlign: 'right' }}>
            <h2 className="session-title" style={{ textAlign: 'center', marginBottom: '20px', fontSize: '24px' }}>إعدادات العدادات</h2>

            <div style={{ background: 'var(--app-surface-3)', borderRadius: '12px', padding: '14px', border: '1px solid var(--app-border)', marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--app-muted)', marginBottom: '6px' }}>
                الهدف لكل صفحة في ساعة الحفظ (بالثواني)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="text"
                  inputMode="numeric"
                  className="night-counter-input"
                  value={stopwatchTargetInput}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9]/g, '');
                    setStopwatchTargetInput(raw);
                    const n = parseInt(raw, 10);
                    if (Number.isFinite(n) && n >= 1) setStopwatchTargetSeconds(Math.min(n, 600));
                  }}
                  onBlur={applyStopwatchTarget}
                  onKeyDown={(e) => { if (e.key === 'Enter') applyStopwatchTarget(); }}
                  placeholder="60"
                />
                <span style={{ fontSize: '13px', color: 'var(--app-muted)' }}>ثانية</span>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--app-muted)' }}>
                أخضر أقل من 80% من الهدف · برتقالي 80%–100% · أحمر فوق الهدف
              </p>
            </div>
            
            <div className="night-counter-manager-header" style={{ marginBottom: '15px' }}>
              <div className="night-counter-manager-title">قائمة العدادات</div>
              <button
                type="button"
                className="night-counter-manager-add"
                onClick={handleAddNightCounter}
              >
                إضافة عداد
              </button>
            </div>
            
            <div className="night-counter-manager-list" style={{ marginBottom: '20px' }}>
              {nightCounters.map(counter => {
                const isActiveCounter = counter.id === activeNightCounterId;
                return (
                  <div
                    key={`manager-${counter.id}`}
                    className={`night-counter-manager-card ${isActiveCounter ? 'active' : ''}`}
                  >
                    <div className="night-counter-manager-card-head">
                      <div className="night-counter-manager-name">
                        {counter.name || 'عداد'}
                      </div>
                      {isActiveCounter && (
                        <span className="night-counter-manager-badge">نشط</span>
                      )}
                    </div>
                    <div className="night-counter-manager-meta">
                      <span>العد الحالي: {counter.value}</span>
                      <span>الحد: {Number.isInteger(counter.limit) ? counter.limit : '-'}</span>
                    </div>
                    <div className="night-counter-manager-actions">
                      <button
                        type="button"
                        className="night-counter-manager-btn primary"
                        onClick={() => handleEditNightCounter(counter.id)}
                        title="تعديل وتنشيط"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm2.92 2.83H5v-.92l9.06-9.06.92.92L5.92 20.08zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.12 1.12 3.75 3.75 1.12-1.12z"/>
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="night-counter-manager-btn"
                        onClick={() => handleResetNightCounter(counter.id)}
                        title="تصفير"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 5V2L7 7l5 5V8c2.97 0 5.44 2.16 5.91 5h2.02A8.004 8.004 0 0 0 12 5zm-5.91 6H4.07A8.004 8.004 0 0 0 12 19v3l5-5-5-5v3c-2.97 0-5.44-2.16-5.91-5z"/>
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="night-counter-manager-btn danger"
                        onClick={() => handleDeleteNightCounter(counter.id)}
                        disabled={nightCounters.length <= 1}
                        title="حذف"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM7 9h2v9H7V9z"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div style={{ background: 'var(--app-surface-3)', borderRadius: '12px', padding: '16px', border: '1px solid var(--app-border)' }}>
              <div className="night-counter-editor-label" style={{ marginBottom: '10px' }}>
                تعديل: <strong style={{ color: 'var(--app-text)' }}>{activeNightCounter?.name || 'عداد'}</strong>
              </div>
              <CounterRangePicker key={activeNightCounterId} initial={counterRangeEdit.initial} onFill={counterRangeEdit.fill} />
              
              <div className="settings-row" style={{ marginBottom: '10px' }}>
                <div style={{ width: '100%' }}>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--app-muted)', marginBottom: '5px' }}>الاسم</label>
                  <input
                    type="text"
                    className="night-counter-input"
                    value={nightCounterNameInput}
                    onChange={(e) => setNightCounterNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && applyNightCounterInputs()}
                    placeholder="اسم العداد"
                  />
                </div>
              </div>
              
              <div className="settings-row night-counter-numbers" style={{ marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--app-muted)', marginBottom: '5px' }}>العدد الحالي</label>
                  <input
                    type="text"
                    placeholder="العدد"
                    value={nightCounterValueInput}
                    {...mainKeyboard.getInputProps('counterValue', { className: 'night-counter-input' })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--app-muted)', marginBottom: '5px' }}>الهدف (اختياري)</label>
                  <input
                    type="text"
                    placeholder="الحد"
                    value={nightCounterLimitInput}
                    {...mainKeyboard.getInputProps('counterLimit', { className: 'night-counter-input' })}
                  />
                </div>
              </div>
              
              <button
                type="button"
                className="night-counter-apply"
                style={{ width: '100%' }}
                onClick={() => {
                  applyNightCounterInputs();
                  // optional: close after updating if desired
                  // setIsNightCounterSettingsOpen(false); 
                }}
              >
                حفظ التعديلات
              </button>
            </div>

            <div style={{ marginTop: '20px' }}>
              <button
                type="button"
                className="khmasiyat-quiz-btn secondary"
                style={{ width: '100%', fontSize: '16px' }}
                onClick={() => setIsNightCounterSettingsOpen(false)}
              >
                إغلاق النافذة
              </button>
            </div>
          </div>
        </div>
      )}
      {isLapSheetOpen && (
        <LapSheet
          laps={stopwatch.laps}
          juzTimes={stopwatch.juzTimes}
          onClose={() => setIsLapSheetOpen(false)}
          onSharePdf={handleShareCounterPdf}
        />
      )}
      {/* تحت اختيار القسم أيضاً: تكون جاهزة لحظة الضغط، فلا يظهر ما تحتها */}
      {(isHifzOpen || appSection.needsChoice) && (
        <Suspense fallback={<div className="section-cover" />}>
          <HifzScreen hifz={isOwner && hifzTrial.on ? hifzTrial.hifz : hifz} trial={isOwner && hifzTrial.on} onTrialStart={isOwner ? hifzTrial.start : undefined} onTrialEnd={hifzTrial.end} reciter={activeReciter} onReciterChange={setActiveReciter} contacts={hifzContacts} onOpenAccount={() => setIsSyncPanelOpen(true)} onSwitchSection={canSwitchSection ? () => appSection.choose(SECTION.FIVES) : undefined} homeData={hifzHome} backRef={hifzBackRef} onRefresh={account && !isSyncPanelOpen ? runSyncCheck : undefined} canTakeExtra={isOwner || Boolean(account && accountStatus?.hifzExtraPortion)} canCustomStart={Boolean(account && accountStatus?.hifzCustomStart)} />
        </Suspense>
      )}
      {isMushafOpen && (
        <Suspense fallback={null}>
          <MushafReader
            page={mushafPage}
            onPageChange={setMushafPage}
            onClose={() => setIsMushafOpen(false)}
            backRef={mushafBackRef}
          />
        </Suspense>
      )}
      {isSavedSessionsOpen && (
        <SavedSessionsSheet
          sessions={sessions}
          onClose={closeSavedSessions}
          onOpen={handleOpenSavedSession}
          onDelete={handleDeleteSavedSession}
          formatDate={formatHijriTimestamp}
        />
      )}
      {isResultsOpen && activeResultSession && (
        <JuzResults
          session={activeResultSession}
          sessions={sessions}
          target={stopwatchTargetSeconds}
          onSave={handleSaveSession}
          onDelete={handleDeleteSession}
          onShare={handleShareSession}
          onClose={() => { setIsResultsOpen(false); setActiveResultSession(null); }}
        />
      )}
      {isQRSyncOpen && (
        <QRSync
          appState={{
            currentIndex,
            currentPageIndex,
            stepSize,
            starredIndices,
            starredPages,
            starredPageEnds,
          }}
          onRestore={(data) => {
            // الخطوة أوّلاً: الفهرس والمثبّتات في الرمز محسوبة بها
            // (الرموز القديمة بلا حقل خطوة = خماسيات)
            const restoredStep = normalizeStep(data.st ?? DEFAULT_STEP);
            setStepSize(restoredStep);
            if (data.c !== undefined) setCurrentIndex(data.c);
            if (data.p !== undefined) setCurrentPageIndex(data.p);
            if (data.s !== undefined) {
              setStarredByStep(prev => ({ ...prev, [restoredStep]: new Set(data.s) }));
            }
            if (data.sp !== undefined) setStarredPages(new Set(data.sp));
            if (Array.isArray(data.spe)) setStarredPageEnds(new Set(data.spe));
            if (data.n !== undefined) setNightCounters(data.n);
            if (data.qw !== undefined) setQuranicWondersNotes(data.qw);
            if (Array.isArray(data.kl)) setKhatmaList(data.kl);
            
            // إغلاق النافذة بصمت بعد نجاح الاستعادة وبدون رسالة منبثقة مزعجة
            setIsQRSyncOpen(false);
          }}
          onClose={() => setIsQRSyncOpen(false)}
        />
      )}
      {deletingKhatmaId !== null && (
        <div
          dir="rtl"
          onClick={cancelDeleteKhatma}
          style={{
            position: 'fixed', inset: 0, zIndex: 12000,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
          }}
        >
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--app-surface)', borderRadius: '16px', padding: '22px',
            width: '100%', maxWidth: '320px', border: '1px solid var(--app-border)',
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '17px', color: 'var(--app-text-strong)', textAlign: 'center' }}>
              حذف الختمة
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: 'var(--app-muted)', textAlign: 'center', lineHeight: '1.6' }}>
              أدخل كلمة المرور لتأكيد الحذف. لا يمكن التراجع عن هذا الإجراء.
            </p>
            <input
              {...mainKeyboard.getInputProps('deletePassword')}
              type="password"
              value={deleteKhatmaPassword}
              placeholder="اضغط للإدخال"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '11px',
                borderRadius: '10px',
                border: `1.5px solid ${deleteKhatmaError ? 'var(--app-danger)' : 'var(--app-border)'}`,
                background: 'var(--app-surface-2)', color: 'var(--app-text)',
                fontSize: '16px', fontFamily: 'inherit', outline: 'none', textAlign: 'center',
                cursor: 'pointer',
              }}
            />
            {deleteKhatmaError && (
              <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--app-danger)', textAlign: 'center' }}>
                كلمة المرور غير صحيحة
              </p>
            )}
            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button type="button" onClick={confirmDeleteKhatma} style={{
                flex: 1, padding: '10px', borderRadius: '10px', border: 'none',
                background: 'var(--app-danger)', color: '#fff',
                fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit',
              }}>حذف</button>
              <button type="button" onClick={cancelDeleteKhatma} style={{
                flex: 1, padding: '10px', borderRadius: '10px',
                border: '1.5px solid var(--app-border)',
                background: 'var(--app-surface-2)', color: 'var(--app-muted)',
                fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit',
              }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
      {isFalOpen && <QuranFal onClose={() => setIsFalOpen(false)} />}
      {isSearchOpen && (
        <QuranSearch
          onClose={() => setIsSearchOpen(false)}
          onJump={(surah, ayah) => {
            setCurrentIndex(indexForSurahAyah(surah, ayah, stepSize));
            setViewMode('khmasiyat');
            setIsSearchOpen(false);
          }}
        />
      )}
      {isSyncPanelOpen && (
        <div className="audio-settings-overlay" dir="rtl" style={{ zIndex: isHifzOpen ? 11600 : 10000 }} onClick={closeSyncPanel}>
          <div className="audio-settings-card" style={{ maxWidth: '380px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
            <h2 className="audio-settings-title">المزامنة السحابية</h2>
            {syncUnlocked ? (
              <>
                <p className="account-welcome">مرحباً، {account.name || account.user}</p>
                {accountStatus && !accountStatus.approved ? (
                  <AccountPending onRecheck={() => setSyncCheckNonce(n => n + 1)} googleOnly={accountStatus.googleBackup} />
                ) : (
                  <>
                <p style={{ fontSize: '15px', color: 'var(--app-accent)', fontWeight: 800, margin: '0 0 6px' }}>
                  المزامنة مفعّلة ✓
                </p>
                <p style={{ fontSize: '13px', color: 'var(--app-muted)', margin: '0 0 16px', lineHeight: 1.7 }}>
                  بياناتك تُزامَن تلقائياً مع حسابك «{account.user}» بين أجهزتك، وما تغيّر في جهازين يُدمج وحده. اسحب الشاشة الرئيسية إلى الأسفل للتحديث فوراً.
                </p>

                <SyncScopeList />

                {/* ─── حالة المزامنة، و«زامن الآن» ─── */}
                <div className="manual-sync">
                  <div className="manual-sync-status" dir="rtl">
                    <div>
                      <span className="manual-sync-status-label">هذا الجهاز</span>
                      <span className="manual-sync-status-value">
                        {getSyncMeta().updatedAt ? formatHijriTimestamp(getSyncMeta().updatedAt) : 'لم يزامن بعد'}
                      </span>
                    </div>
                    <div>
                      <span className="manual-sync-status-label">السحابة</span>
                      <span className="manual-sync-status-value">
                        {remoteSyncInfo === null ? 'جارٍ القراءة…'
                          : remoteSyncInfo.error ? 'تعذّر الوصول للخادم'
                          : !remoteSyncInfo.hasState ? 'لا توجد نسخة بعد'
                          : formatHijriTimestamp(remoteSyncInfo.updatedAt)}
                      </span>
                    </div>
                    {remoteSyncInfo && !remoteSyncInfo.error && remoteSyncInfo.hasState && (
                      <div className={`manual-sync-badge${remoteSyncInfo.inSync ? ' is-ok' : ''}`}>
                        {remoteSyncInfo.inSync ? 'النسختان متطابقتان ✓' : 'تُدمج تلقائياً — أو اضغط «زامن الآن»'}
                      </div>
                    )}
                  </div>

                  <div className="manual-sync-actions">
                    <button type="button" className="manual-sync-btn manual-sync-btn--pull" disabled={isSyncing} onClick={handleSyncNow}>
                      <span className="manual-sync-btn-icon" aria-hidden="true">⟳</span>
                      <span>
                        <span className="manual-sync-btn-title">{isSyncing ? 'جارٍ المزامنة…' : 'زامن الآن'}</span>
                        <span className="manual-sync-btn-sub">يجلب الجديد من أجهزتك ويرفع ما تغيّر هنا</span>
                      </span>
                    </button>
                  </div>
                  {syncNowResult && (
                    <p className={`manual-sync-result${syncNowResult.ok ? ' is-ok' : ''}`}>{syncNowResult.text}</p>
                  )}
                </div>
                  </>
                )}

                {accountStatus?.googleBackup && <GoogleBackup />}
                {accountStatus?.admin && (
                  <button type="button" className="khmasiyat-quiz-btn secondary" onClick={() => setIsAdminUsersOpen(true)} style={{ width: '100%', marginBottom: '10px' }}>
                    إدارة المستخدمين
                  </button>
                )}
                <button type="button" className="khmasiyat-quiz-btn secondary" onClick={() => accountSignOut.open(true)} style={{ width: '100%', marginBottom: '10px' }}>
                  تبديل الحساب
                </button>
                <button type="button" className="khmasiyat-quiz-btn" onClick={() => accountSignOut.open(false)} style={{ width: '100%', marginBottom: '10px' }}>
                  تسجيل الخروج
                </button>
                {!accountStatus?.admin && <AccountDelete auth={auth} />}
              </>
            ) : (
              <>
                <p style={{ fontSize: '13px', color: 'var(--app-muted)', margin: '0 0 16px', lineHeight: 1.7 }}>
                  ادخل بحسابك أو أنشئ حساباً جديداً لتُحفظ بياناتك في السحابة وتنتقل بين أجهزتك.
                </p>
                <AccountPanel auth={auth} />
              </>
            )}
            <div className="audio-settings-actions" style={{ marginTop: '12px' }}>
              <button type="button" className="khmasiyat-quiz-btn secondary" onClick={closeSyncPanel} style={{ width: '100%' }}>
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
      {isPreparingShare && (
        <div className="share-prep-overlay" dir="rtl">
          <div className="share-prep-card">
            <div className="share-prep-spinner" aria-hidden="true"></div>
            <div className="share-prep-text">جارٍ تجهيز صورة الختمة…</div>
          </div>
        </div>
      )}
      <SyncStatusIndicator failed={syncFailed} syncing={isSyncing} onRetry={handleSyncRetry} />
      <SignOutSheet signOut={accountSignOut} status={accountStatus} />
      <DriveRestoreOffer status={accountStatus} user={account?.user} backRef={driveOfferBackRef} />
      <WelcomeToast account={account} />
      {isAdminUsersOpen && (
        <AdminUsersPage onClose={() => setIsAdminUsersOpen(false)} formatTime={formatHijriTimestamp} backRef={adminUsersBackRef} />
      )}
      <CustomKeyboard
        visible={mainKeyboard.showKeyboard}
        label={mainKeyboard.activeConfig?.label}
        value={mainKeyboard.activeConfig?.value}
        allowColon={Boolean(mainKeyboard.activeConfig?.allowColon)}
        submitLabel={mainKeyboard.activeConfig?.submitLabel}
        showPlaceholder={mainKeyboard.activeConfig?.showPlaceholder !== false}
        onInsert={mainKeyboard.handleKeyboardKeyPress}
        onBackspace={mainKeyboard.handleKeyboardBackspace}
        onSubmit={mainKeyboard.handleKeyboardSubmit}
        onClose={mainKeyboard.closeKeyboard}
      />
        </>
      )}
      {isIjazatOpen && (
        <IjazatScreen
          ijazat={ijazatStore.ijazat}
          onAdd={ijazatStore.addIjaza}
          onRemove={ijazatStore.removeIjaza}
          onSaveNote={ijazatStore.saveNote}
          onClose={() => setIsIjazatOpen(false)}
          backRef={ijazatBackRef}
        />
      )}
      {/* ─── قسم فقهيات ─── */}
      {isContactOpen && <ContactUs onClose={() => setIsContactOpen(false)} backRef={contactBackRef} />}
      <WelcomeScreen auth={auth} backRef={welcomeBackRef} />
      {appSection.needsChoice && <SectionChoice onChoose={appSection.choose} canSwitch={canSwitchSection} />}
      {isSplashSettingsOpen && (
        <SplashSettings
          theme={splashPrefs.theme}
          recite={splashPrefs.recite}
          onTheme={(id) => { splashPrefs.setTheme(id); replaySplash(); }}
          onRecite={splashPrefs.setRecite}
          onClose={() => setIsSplashSettingsOpen(false)}
          backRef={splashSettingsBackRef}
        />
      )}
      {isScaleOpen && <AppScaleSheet scale={appScale.scale} onChange={appScale.setScale} onClose={() => setIsScaleOpen(false)} backRef={scaleBackRef} />}
      {isNotebookOpen && canNotebook && <UpdatesNotebook onClose={() => setIsNotebookOpen(false)} backRef={notebookBackRef} />}
      {isErrorLogOpen && isOwner && <ErrorLogScreen onClose={closeErrorLog} backRef={errorLogBackRef} />}
      {isSecurityLogOpen && isOwner && <SecurityLogScreen onClose={closeSecurityLog} backRef={securityLogBackRef} />}
      {isLibraryOpen && canLibrary && <Library onClose={closeLibrary} backRef={libraryBackRef} isOwner={isOwner} canVoice={Boolean(accountStatus?.libraryVoice)} />}
      {isDocsOpen && canDocs && <DocsScreen onClose={closeDocs} backRef={docsBackRef} onAsk={canAgent ? (text) => { setAgentDraft(text); setIsAgentOpen(true); } : undefined} />}
      {isAgentOpen && canAgent && <AgentScreen initialQuestion={agentDraft} onClose={() => { setIsAgentOpen(false); setAgentDraft(''); }} backRef={agentBackRef} isOwner={isOwner} onJump={(surah, ayah) => { setCurrentIndex(indexForSurahAyah(surah, ayah, stepSize)); setViewMode('khmasiyat'); setIsAgentOpen(false); }} />}
      {isVersesReadOpen && <VersesReadPage onClose={closeVersesRead} backRef={versesReadBackRef} />}
      {isVirtuesOpen && canVirtues && <VirtuesPage onClose={closeVirtues} backRef={virtuesBackRef} />}
      {isAmuletsOpen && canVirtues && (
        <AmuletsPage
          onClose={closeAmulets}
          backRef={amuletsBackRef}
          onJump={(surah, ayah) => {
            setCurrentIndex(indexForSurahAyah(surah, ayah, stepSize));
            setViewMode('khmasiyat');
            setIsAmuletsOpen(false);
          }}
        />
      )}
      {isFiqhOpen && canFiqh && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--app-bg)',
          zIndex: 11000, display: 'flex', flexDirection: 'column', fontFamily: 'inherit',
        }} dir="rtl">

          {/* رأس الصفحة */}
          <div style={{
            padding: '20px 20px 14px', borderBottom: '1px solid var(--app-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
          }}>
            <div>
              <h2 style={{ margin: '0 0 2px', fontSize: '22px', color: 'var(--app-text)', fontWeight: 900 }}>فقهيات</h2>
              <span style={{ fontSize: '12px', color: 'var(--app-muted)' }}>
                مسائل من فقه الأئمة رضوان الله عليهم — {FIQH_DATA.length} مسألة
              </span>
            </div>
            <button onClick={() => setIsFiqhOpen(false)} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--app-muted)', fontSize: '28px', lineHeight: 1, padding: '4px',
            }}>×</button>
          </div>

          {/* القائمة */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
            {FIQH_DATA.map((item) => {
              const isOpen = expandedFiqhId === item.id;
              return (
                <div key={item.id} style={{
                  background: 'var(--app-surface)', borderRadius: '18px',
                  marginBottom: '12px', border: '1px solid var(--app-border)',
                  overflow: 'hidden',
                }}>

                  {/* رأس العنوان — قابل للضغط */}
                  <button
                    onClick={() => setExpandedFiqhId(isOpen ? null : item.id)}
                    style={{
                      width: '100%', background: 'none', border: 'none',
                      padding: '16px 18px', cursor: 'pointer', textAlign: 'right',
                      display: 'flex', flexDirection: 'column', gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{
                        display: 'inline-flex', alignItems: 'center',
                        background: 'var(--app-accent)', color: 'var(--app-accent-contrast)',
                        borderRadius: '20px', padding: '3px 12px',
                        fontSize: '12px', fontWeight: 'bold', flexShrink: 0,
                      }}>
                        {item.imam}
                      </div>
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none"
                        stroke="var(--app-muted)" strokeWidth="2.5" strokeLinecap="round"
                        style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </div>
                    <p style={{
                      margin: 0, fontSize: '15px', color: 'var(--app-text)',
                      lineHeight: '1.7', textAlign: 'right', fontWeight: isOpen ? 'bold' : 'normal',
                    }}>
                      {item.question}
                    </p>
                  </button>

                  {/* المحتوى المطوي */}
                  {isOpen && (
                    <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--app-border)' }}>

                      {/* الجواب */}
                      <div style={{ margin: '16px 0' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: 900, color: 'var(--app-accent)',
                          letterSpacing: '0.5px', display: 'block', marginBottom: '8px',
                        }}>الجواب</span>
                        <p style={{ margin: 0, fontSize: '15px', color: 'var(--app-text)', lineHeight: '1.9', whiteSpace: 'pre-wrap' }}>
                          {item.answer}
                        </p>
                      </div>

                      {/* مربع المصدر */}
                      <div style={{
                        background: 'var(--app-surface-2)', borderRadius: '12px',
                        padding: '14px 16px', border: '1px solid var(--app-border)',
                      }}>
                        <div style={{
                          fontSize: '11px', fontWeight: 900, color: 'var(--app-muted)',
                          marginBottom: '10px', letterSpacing: '0.5px',
                        }}>المصدر</div>
                        {[
                          ['الكتاب',      item.source.book],
                          ['المؤلف',      item.source.author],
                          ['الصفحة',      item.source.page],
                          ['تاريخ النشر', item.source.publishDate],
                          ['ملاحظات',     item.source.notes],
                        ].filter(([, v]) => v).map(([label, value]) => (
                          <div key={label} style={{
                            display: 'flex', gap: '10px', marginBottom: '5px',
                            fontSize: '13px', lineHeight: '1.5',
                          }}>
                            <span style={{ color: 'var(--app-muted)', flexShrink: 0, minWidth: '85px' }}>{label}</span>
                            <span style={{ color: 'var(--app-text)' }}>{value}</span>
                          </div>
                        ))}
                      </div>

                    </div>
                  )}

                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── نافذة تسجيل ختمة جديدة ─── */}
      {showKhatmaInput && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 12000, padding: '20px', fontFamily: 'inherit',
        }} dir="rtl">
          <div style={{
            background: 'var(--app-surface)', borderRadius: '22px',
            padding: '26px 22px', width: '100%', maxWidth: '320px',
            boxShadow: '0 16px 48px rgba(0,0,0,0.45)',
          }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '19px', color: 'var(--app-text)', textAlign: 'center', fontWeight: 900 }}>
              تسجيل ختمة جديدة
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '12px', color: 'var(--app-muted)', textAlign: 'center' }}>
              {formatHijriTimestamp(pendingKhatmaTime)}
            </p>

            <div style={{ marginBottom: '22px' }}>
              <label style={{ fontSize: '13px', color: 'var(--app-muted)', display: 'block', marginBottom: '6px' }}>
                النية
              </label>
              <textarea
                value={khatmaIntentionInput}
                onChange={e => setKhatmaIntentionInput(e.target.value)}
                placeholder="مثال: عن روح والدي رحمه الله"
                dir="rtl"
                rows={3}
                style={{
                  width: '100%', boxSizing: 'border-box', padding: '10px 13px',
                  borderRadius: '11px', border: '1.5px solid var(--app-border)',
                  background: 'var(--app-surface-2)', color: 'var(--app-text)',
                  fontSize: '14px', fontFamily: 'inherit', outline: 'none', resize: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={handleSaveKhatma}
                style={{
                  flex: 1, padding: '13px', borderRadius: '12px', border: 'none',
                  background: 'linear-gradient(145deg, var(--app-save-grad-from), var(--app-save-grad-to))',
                  color: '#fff', fontSize: '15px', fontWeight: 'bold',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >حفظ</button>
              <button
                type="button"
                onClick={handleCancelKhatmaInput}
                style={{
                  flex: 1, padding: '13px', borderRadius: '12px',
                  border: '1.5px solid var(--app-border)',
                  background: 'var(--app-surface-2)', color: 'var(--app-muted)',
                  fontSize: '15px', cursor: 'pointer', fontFamily: 'inherit',
                }}
              >إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── قسم ختماتي ─── */}
      {isKhatmaListOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--app-bg)',
          zIndex: 11000, display: 'flex', flexDirection: 'column', fontFamily: 'inherit',
        }} dir="rtl">
          <div style={{
            padding: '20px 20px 16px', borderBottom: '1px solid var(--app-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
          }}>
            <div>
              <h2 style={{ margin: '0 0 2px', fontSize: '22px', color: 'var(--app-text)', fontWeight: 900 }}>ختماتي</h2>
              <span style={{ fontSize: '13px', color: 'var(--app-muted)' }}>
                {khitmaUnlocked ? `${khatmaList.length} ختمة مسجلة` : '🔒 سجلّ خاص — يتطلّب الدخول'}
              </span>
            </div>
            <button
              onClick={() => { setIsKhatmaListOpen(false); setEditingKhatmaId(null); }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--app-muted)', fontSize: '28px', lineHeight: 1, padding: '4px',
              }}
            >×</button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
            {!khitmaUnlocked ? (
              <div style={{ maxWidth: '320px', margin: '40px auto 0', textAlign: 'center' }}>
                <div style={{ fontSize: '48px', marginBottom: '8px' }}>🔒</div>
                {!account ? (
                  <>
                    <p style={{ fontSize: '14px', color: 'var(--app-muted)', margin: '0 0 20px' }}>
                      سجلّ الختمات خاص بحسابك. ادخل أو أنشئ حساباً لعرضه.
                    </p>
                    <AccountPanel auth={auth} />
                  </>
                ) : (
                  <>
                    <p style={{ fontSize: '14px', color: khitmaAuthError ? 'var(--app-danger)' : 'var(--app-muted)', margin: '0 0 20px' }}>
                      {khitmaLoading ? 'جارٍ تحميل السجلّ…' : khitmaAuthError || 'تعذّر تحميل السجلّ'}
                    </p>
                    <button
                      type="button"
                      className="khmasiyat-quiz-btn"
                      onClick={() => loadKhitmaWithCreds(account)}
                      disabled={khitmaLoading}
                      style={{ width: '100%' }}
                    >
                      أعد المحاولة
                    </button>
                  </>
                )}
              </div>
            ) : khatmaList.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--app-muted)', marginTop: '80px', fontSize: '16px' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📖</div>
                لا توجد ختمات مسجلة بعد
              </div>
            ) : (
              khatmaList.map((k, i) => (
                <div key={k.id} style={{
                  background: 'var(--app-surface)', borderRadius: '16px',
                  padding: '16px', marginBottom: '12px', border: '1px solid var(--app-border)',
                }}>
                  {editingKhatmaId === k.id ? (
                    <div>
                      <div style={{ marginBottom: '12px' }}>
                        <label style={{ fontSize: '12px', color: 'var(--app-muted)', display: 'block', marginBottom: '4px' }}>النية</label>
                        <textarea
                          value={editKhatmaIntention}
                          onChange={e => setEditKhatmaIntention(e.target.value)}
                          dir="rtl"
                          rows={2}
                          style={{
                            width: '100%', boxSizing: 'border-box', padding: '8px 11px',
                            borderRadius: '9px', border: '1.5px solid var(--app-border)',
                            background: 'var(--app-surface-2)', color: 'var(--app-text)',
                            fontSize: '13px', fontFamily: 'inherit', outline: 'none', resize: 'none',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="button" onClick={() => saveEditKhatma(k.id)} style={{
                          flex: 1, padding: '9px', borderRadius: '9px', border: 'none',
                          background: 'linear-gradient(145deg, var(--app-save-grad-from), var(--app-save-grad-to))',
                          color: '#fff', fontSize: '13px', fontWeight: 'bold',
                          cursor: 'pointer', fontFamily: 'inherit',
                        }}>حفظ</button>
                        <button type="button" onClick={cancelEditKhatma} style={{
                          flex: 1, padding: '9px', borderRadius: '9px',
                          border: '1.5px solid var(--app-border)',
                          background: 'var(--app-surface-2)', color: 'var(--app-muted)',
                          fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit',
                        }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{
                            background: 'var(--app-accent)',
                            color: 'var(--app-accent-contrast)', borderRadius: '50%', width: '30px', height: '30px',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
                          }}>{i + 1}</span>
                          <span style={{ fontSize: '13px', color: 'var(--app-muted)' }}>{formatHijriTimestamp(k.timestamp)}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                          <button type="button" onClick={() => handleShareKhatma(k)} title="مشاركة" style={{
                            background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                            borderRadius: '10px', cursor: 'pointer',
                            color: 'var(--app-accent)', padding: '10px',
                          }}>
                            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                              <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/>
                            </svg>
                          </button>
                          <button type="button" onClick={() => startEditKhatma(k)} title="تعديل" style={{
                            background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                            borderRadius: '10px', cursor: 'pointer',
                            color: 'var(--app-accent)', padding: '10px',
                          }}>
                            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                            </svg>
                          </button>
                          <button type="button" onClick={() => requestDeleteKhatma(k.id)} title="حذف" style={{
                            background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                            borderRadius: '10px', cursor: 'pointer',
                            color: 'var(--app-danger)', padding: '10px',
                          }}>
                            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                      {k.intention && (
                        <p style={{ margin: '0 40px 8px', fontSize: '13px', color: 'var(--app-muted)', lineHeight: '1.6' }}>
                          {k.intention}
                        </p>
                      )}
                      <p style={{ margin: '0 40px 0', fontSize: '11px', color: 'var(--app-muted)', direction: 'rtl' }}>
                        {formatHijriTimestamp(k.timestamp)}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showFloatingHome && <HomeButton onClick={goHome} />}
      <PullToRefresh enabled={Boolean(account) && !isHifzOpen && viewMode === 'khmasiyat' && !isSyncPanelOpen && !isMoreMenuOpen && !isMushafOpen} onRefresh={runSyncCheck} />

      {startupSyncChoice && (
        <StartupSyncPrompt
          busy={startupSyncBusy}
          error={startupSyncError}
          onPush={handleStartupPush}
          onFresh={handleStartupFresh}
          onLater={handleStartupLater}
        />
      )}
    </div>
  );
}

export default App;
