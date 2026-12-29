import CounterRing from '../CounterRing';
import StopwatchBar from '../StopwatchBar';
import CounterFivesMarks from '../CounterFivesMarks';
import CounterPageHead from '../CounterPageHead';
import KhatmaCountGlobe from '../VerseGlobe/KhatmaCountGlobe';
import ReviewRecorder from '../ReviewRecorder/ReviewRecorder';
import CounterSectionName from '../CounterSections/CounterSectionName';
import CounterSectionArrows from '../CounterSections/CounterSectionArrows';
import CounterVerseSession from '../CounterSession/CounterVerseSession';
import { lapStatus } from '../../hooks/useStopwatch';
import { lastKhatmaTime } from '../../utils/khatmaPages';
import { nextCounterPage } from '../../utils/counterNextPage';
import useCounterInView from '../../hooks/useCounterInView';
import './CounterScreen.css';

// شاشة العدّاد (viewMode 'night-counter'): الشريط العلوي، ساعة الحفظ، الحلقة، وأزرار الختمة.
// نُقلت من App.jsx كما هي (الخطوة 1 من تقسيمه، 2026-12-21): الحالة ما زالت في App وتصل هنا خصائص.
export default function CounterScreen({
  isNightCounterSettingsOpen,
  setIsNightCounterSettingsOpen,
  goHome,
  counterSessionBackRef,
  stopwatch,
  setViewMode,
  targetMs,
  setIsLapSheetOpen,
  handleOpenResults,
  reviewRecordingsBackRef,
  activeNightCounter,
  counterSwitchRef,
  khatmaList,
  openVerseFromCounter,
  openFivesFromCounter,
  counterMarksBackRef,
  counterUpHold,
  nightCounters,
  activeNightCounterId,
  setActiveNightCounterId,
  setCounterConfirm,
  mainKeyboard,
  khitmaUnlocked,
  setIsKhatmaListOpen,
  setPendingKhatmaTime,
  setKhatmaIntentionInput,
  setShowKhatmaInput,
  setIsKhatmaProgressOpen,
  counterDownHold,
  skipReadPage,
}) {
  const circleRef = useCounterInView();
  return (
    <div className="night-counter-mode">
      <div className="night-counter-toolbar">
        <div className="night-counter-toolbar-side night-counter-toolbar-left">
          <button
            className="action-icon night-counter-top-btn"
            title="الإعدادات"
            onClick={() => setIsNightCounterSettingsOpen(prev => !prev)}
            data-open={isNightCounterSettingsOpen || undefined}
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
        counter={activeNightCounter}
        backRef={counterSessionBackRef}
        switchRef={counterSwitchRef}
        readSinceAt={lastKhatmaTime(khatmaList)}
        nextPage={nextCounterPage(activeNightCounter)}
        onNextPage={skipReadPage}
        onLeave={() => { stopwatch.leaveScreen(); setViewMode('khmasiyat'); }}
      />
      <CounterPageHead page={activeNightCounter?.value ?? 0} onOpen={openVerseFromCounter} />
      <div className="night-counter-screen" ref={circleRef}>
        <CounterFivesMarks
          page={activeNightCounter?.value ?? 0}
          onOpen={openFivesFromCounter}
          backRef={counterMarksBackRef}
        >
        <button
          type="button"
          className="night-counter-circle cs-circle"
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
          className="nc-khitma-circle nc-khitma-circle--globe cs-globe"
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
  );
}
