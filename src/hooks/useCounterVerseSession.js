import { useEffect, useRef, useState } from 'react';
import { versesOnPage, versesBetween } from '../utils/pageVerses';
import useVersesRead from './useVersesRead';
import useReadRanges from './useReadRanges';
import useMissedVerses from './useMissedVerses';
import { lastRecorded, missedBefore } from '../utils/missedVerses';
import { saveCounterSession, takeCounterSession, releaseCounterReturn } from '../utils/counterReturn';

// جلسة العدّاد: «من أي آية تبدأ؟» عند كل فتح، و«أين توقّفت؟» عند الرجوع، ثم العدّ.
// الخطوات: askStart → (pickStart) → reading → askStop → (pickStop) → done؛ و off بعد تخطّي البدء.
// خماسية تُفتح من أيقونات العدّاد تغلق العدّاد مؤقّتاً: الرجوع منها يستأنف الجلسة بلا سؤال (counterReturn.js).
// تبديل القسم (المالك، 2026-12-13): requestSwitch يسأل «أين توقّفت؟» أوّلاً ثم يبدّل ويسأل «من أي آية تبدأ؟».
// آيات فاتت (المالك، 2026-12-23): بدءٌ بعد آخر آية مسجّلة يفتح askMissed مرّة واحدة، و«أكمل من» يبدأ بعدها مباشرة.
// كل جلسة تحفظ مداها (readRanges.js)، والآيات المقروءة منذ آخر ختمة (readSince) تُعطَّل في السؤالين.

export default function useCounterVerseSession(page, readSinceAt = 0, counter = null) {
  const addRead = useVersesRead();
  const ranges = useReadRanges();
  const missed = useMissedVerses(counter, readSinceAt);
  const switchRef = useRef(null);   // التبديل المنتظِر جوابَ «أين توقّفت؟»
  const [state, setState] = useState(() => takeCounterSession() || { step: 'askStart', start: null });
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const leaving = useRef(false);   // مغادرة مقصودة (رجوع/«تم»/«تخطَّ»): لا تُستأنف
  useEffect(() => () => {
    const { step, start, resumedTo } = latest.current;
    if (leaving.current) saveCounterSession(null);
    else if (step === 'off') saveCounterSession({ step: 'off', start: null });
    else saveCounterSession((step === 'reading' || step === 'askStop' || step === 'pickStop') && start
      ? { step: 'reading', start, resumedTo } : null);
  }, []);

  // المقروء يُعطَّل في سؤال البدء وحده (المعاينة المعتمدة): التوقّف يلي البدء دائماً
  const askingStart = state.step === 'askStart' || state.step === 'pickStart';
  const readSet = askingStart ? ranges.readSet(readSinceAt || 0) : null;
  const verses = versesOnPage(page).map((v) => (readSet?.has(v.i) ? { ...v, read: true } : v));
  const recorded = askingStart ? lastRecorded(verses, readSet, missed.floor()) : null;
  const stopChoices = state.start ? verses.filter((v) => v.i >= state.start.i) : verses;

  const runSwitch = () => {
    const go = switchRef.current;
    switchRef.current = null;
    go?.();
  };
  const chooseStart = (v) => {
    if (v.read) return;
    const gap = missedBefore(readSet, v.i, missed.floor());
    setState(gap ? { step: 'askMissed', start: v, gap } : { step: 'reading', start: v });
  };
  // «أكمل من»: ما قبل هذه الصفحة قُرئ من قبل، فيُحسب عند التوقّف ليوم نقر صفحته (resumedTo آخره)
  const resume = () => setState({ step: 'reading', start: recorded.next, resumedTo: verses[0].i - 1 });
  const countMissed = () => {
    const { start, gap } = state;
    setState({ step: 'reading', start, counted: missed.count(gap.from.i, gap.to.i) });
  };
  // يحفظ الجلسة ويعيد مجموع اليوم
  const saveSession = (start, stop) => {
    const early = Math.min(state.resumedTo ?? -1, stop);
    if (early < start) {
      ranges.add(start, stop);
      return addRead(versesBetween(start, stop));
    }
    const { today } = missed.count(start, early);
    if (early === stop) return today;
    ranges.add(early + 1, stop);
    return addRead(versesBetween(early + 1, stop));
  };
  const chooseStop = (v) => {
    const start = state.start || verses[0];
    const count = versesBetween(start.i, v.i);
    const today = count ? saveSession(start.i, v.i) : null;
    if (state.switching) {
      runSwitch();
      setState({ step: 'askStart', start: null, saved: count });
      return;
    }
    setState({ step: 'done', start, stop: v, count, today });
  };
  // تبديل القسم: في القراءة يُسأل «أين توقّفت؟» أوّلاً؛ وإلا يبدّل ويسأل عن البدء من جديد
  const requestSwitch = (go, target = '') => {
    const { step } = latest.current;
    if (step === 'reading') {
      switchRef.current = go;
      setState((s) => ({ ...s, step: 'askStop', switching: true, target }));
    } else if (step === 'askStart' || step === 'off' || step === 'done') {
      go();
      setState({ step: 'askStart', start: null });
    }
  };
  const forget = () => { leaving.current = true; releaseCounterReturn(); };

  return {
    ...state,
    verses,
    recorded,
    resume,
    countMissed,
    skipMissed: () => setState((s) => ({ step: 'reading', start: s.start })),
    closeMissed: () => setState({ step: 'askStart', start: null }),
    undoMissed: () => { missed.undo(state.counted); setState((s) => ({ ...s, counted: null })); },
    hideCounted: () => setState((s) => ({ ...s, counted: null })),
    choices: state.step === 'askStop' || state.step === 'pickStop' ? (stopChoices.length ? stopChoices : verses) : verses,
    chooseStart,
    chooseStop,
    // «تخطَّ» لا يعدّ شيئاً (المالك، 2026-12-06): تخطّي البدء يُلغي الجلسة فلا يُسأل عند الرجوع،
    // وتخطّي التوقّف يغادر بلا حفظ.
    skipStart: () => setState({ step: 'off', start: null }),
    // «تخطَّ» في سؤال التبديل: يبدّل بلا عدّ؛ والرجوع يلغي التبديل ويعود إلى القراءة
    skipSwitchStop: () => { runSwitch(); setState({ step: 'askStart', start: null }); },
    cancelSwitch: () => { switchRef.current = null; setState((s) => ({ ...s, step: 'reading', switching: false, target: '' })); },
    requestSwitch,
    openPick: () => setState((s) => ({ ...s, step: s.step === 'askStart' ? 'pickStart' : 'pickStop' })),
    closePick: () => setState((s) => ({ ...s, step: s.step === 'pickStart' ? 'askStart' : 'askStop' })),
    askStop: () => setState((s) => ({ ...s, step: 'askStop' })),
    forget,
  };
}
