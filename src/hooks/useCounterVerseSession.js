import { useEffect, useRef, useState } from 'react';
import { versesOnPage, versesBetween } from '../utils/pageVerses';
import useVersesRead from './useVersesRead';
import { saveCounterSession, takeCounterSession, releaseCounterReturn } from '../utils/counterReturn';

// جلسة العدّاد: «من أي آية تبدأ؟» عند كل فتح، و«أين توقّفت؟» عند الرجوع، ثم العدّ.
// الخطوات: askStart → (pickStart) → reading → askStop → (pickStop) → done؛ و off بعد تخطّي البدء.
// خماسية تُفتح من أيقونات العدّاد تغلق العدّاد مؤقّتاً: الرجوع منها يستأنف الجلسة بلا سؤال (counterReturn.js).

export default function useCounterVerseSession(page) {
  const addRead = useVersesRead();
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

  const verses = versesOnPage(page);
  const stopChoices = state.start ? verses.filter((v) => v.i >= state.start.i) : verses;

  const chooseStart = (v) => setState({ step: 'reading', start: v });
  const chooseStop = (v) => {
    const start = state.start || verses[0];
    const count = versesBetween(start.i, v.i);
    const today = count ? addRead(count) : null;
    setState({ step: 'done', start, stop: v, count, today });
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
    openPick: () => setState((s) => ({ ...s, step: s.step === 'askStart' ? 'pickStart' : 'pickStop' })),
    closePick: () => setState((s) => ({ ...s, step: s.step === 'pickStart' ? 'askStart' : 'askStop' })),
    askStop: () => setState((s) => ({ ...s, step: 'askStop' })),
    forget,
  };
}
