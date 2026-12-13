import { useEffect, useRef, useState } from 'react';
import { versesOnPage, versesBetween } from '../utils/pageVerses';
import useVersesRead from './useVersesRead';
import useReadRanges from './useReadRanges';
import { saveCounterSession, takeCounterSession, releaseCounterReturn } from '../utils/counterReturn';

// جلسة العدّاد: «من أي آية تبدأ؟» عند كل فتح، و«أين توقّفت؟» عند الرجوع، ثم العدّ.
// الخطوات: askStart → (pickStart) → reading → askStop → (pickStop) → done؛ و off بعد تخطّي البدء.
// خماسية تُفتح من أيقونات العدّاد تغلق العدّاد مؤقّتاً: الرجوع منها يستأنف الجلسة بلا سؤال (counterReturn.js).
// تبديل القسم (المالك، 2026-12-13): requestSwitch يسأل «أين توقّفت؟» أوّلاً ثم يبدّل ويسأل «من أي آية تبدأ؟».
// كل جلسة تحفظ مداها (readRanges.js)، والآيات المقروءة منذ آخر ختمة (readSince) تُعطَّل في السؤالين.

export default function useCounterVerseSession(page, readSinceAt = 0) {
  const addRead = useVersesRead();
  const ranges = useReadRanges();
  const switchRef = useRef(null);   // التبديل المنتظِر جوابَ «أين توقّفت؟»
  const [state, setState] = useState(() => takeCounterSession() || { step: 'askStart', start: null });
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const leaving = useRef(false);   // مغادرة مقصودة (رجوع/«تم»/«تخطَّ»): لا تُستأنف
  useEffect(() => () => {
    const { step, start } = latest.current;
    if (leaving.current) saveCounterSession(null);
    else if (step === 'off') saveCounterSession({ step: 'off', start: null });
    else saveCounterSession((step === 'reading' || step === 'askStop' || step === 'pickStop') && start
      ? { step: 'reading', start } : null);
  }, []);

  // المقروء يُعطَّل في سؤال البدء وحده (المعاينة المعتمدة): التوقّف يلي البدء دائماً
  const askingStart = state.step === 'askStart' || state.step === 'pickStart';
  const readSet = askingStart ? ranges.readSet(readSinceAt || 0) : null;
  const verses = versesOnPage(page).map((v) => (readSet?.has(v.i) ? { ...v, read: true } : v));
  const stopChoices = state.start ? verses.filter((v) => v.i >= state.start.i) : verses;

  const runSwitch = () => {
    const go = switchRef.current;
    switchRef.current = null;
    go?.();
  };
  const chooseStart = (v) => { if (!v.read) setState({ step: 'reading', start: v }); };
  const chooseStop = (v) => {
    const start = state.start || verses[0];
    const count = versesBetween(start.i, v.i);
    const today = count ? addRead(count) : null;
    if (count) ranges.add(start.i, v.i);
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
