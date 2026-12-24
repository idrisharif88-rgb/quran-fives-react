import { useEffect } from 'react';
import useCounterVerseSession from '../../hooks/useCounterVerseSession';
import VerseChoiceSheet from './VerseChoiceSheet';
import VersePickPage from './VersePickPage';
import SessionDone from './SessionDone';
import MissedVersesSheet from './MissedVersesSheet';
import CountedToast from './CountedToast';
import './CounterSession.css';

/**
 * آية البدء والتوقّف في العدّاد (اختيار المالك 2026-12-06): يسأل عند كل فتح «من أي آية تبدأ؟»،
 * والرجوع لمغادرة العدّاد يسأل «أين توقّفت؟» ثم يعرض «قرأتَ اليوم N آية» ويحفظه.
 * backRef: رجوع الهاتف وزرّ «العودة للقراءة» يمرّان من هنا أوّلاً. onLeave يغادر العدّاد فعلاً.
 * switchRef: أسهم الأقسام تمرّ منه (go, اسم القسم) فيُسأل «أين توقّفت؟» قبل التبديل.
 * readSinceAt: وقت آخر ختمة؛ الآيات المقروءة بعده باهتة معطَّلة في سؤال البدء.
 * nextPage/onNextPage: صفحة قُرئت آياتها كلّها تعرض الانتقال إلى التالية، ويبقى سؤال البدء لها.
 * counter: القسم الجاري؛ آخر توقّف يُبحث عنه داخله (missedVerses.js).
 */
export default function CounterVerseSession({ page, counter, backRef, switchRef, readSinceAt, nextPage, onNextPage, onLeave }) {
  const s = useCounterVerseSession(page, readSinceAt, counter);
  const valid = s.verses.length > 0;
  const leave = () => { s.forget(); onLeave(); };

  const back = !valid ? null : {
    askStart: s.skipStart,
    pickStart: s.closePick,
    askMissed: s.closeMissed,
    reading: s.askStop,
    askStop: s.switching ? s.cancelSwitch : leave,
    pickStop: s.closePick,
    done: leave,
    off: leave,
  }[s.step] ?? null;

  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  useEffect(() => {
    if (!switchRef) return undefined;
    const fn = valid ? s.requestSwitch : null;
    switchRef.current = fn;
    return () => { if (switchRef.current === fn) switchRef.current = null; };
  });

  if (!valid) return null;
  const asking = s.step === 'askStart' || s.step === 'askStop';
  const picking = s.step === 'pickStart' || s.step === 'pickStop';
  const isStart = s.step === 'askStart' || s.step === 'pickStart';
  const title = isStart ? 'من أي آية تبدأ؟' : 'أين توقّفت؟';
  const onPick = isStart ? s.chooseStart : s.chooseStop;
  const sub = !isStart && s.switching && s.target ? `قبل الانتقال إلى «${s.target}»` : '';
  const notice = isStart && s.saved ? `حُفظت ${s.saved} آية من القسم السابق` : '';
  const skip = isStart ? s.skipStart : (s.switching ? s.skipSwitchStop : leave);
  const skipText = isStart ? 'تخطَّ — لا تعدّ هذه المرّة' : (s.switching ? 'تخطَّ — انتقل بلا عدّ' : 'تخطَّ — اخرج بلا عدّ');

  if (asking) {
    return (
      <VerseChoiceSheet
        title={title}
        page={page}
        verses={s.choices}
        onPick={onPick}
        onOpenPage={s.openPick}
        onSkip={skip}
        skipText={skipText}
        sub={sub}
        notice={notice}
        recorded={isStart ? s.recorded : null}
        onResume={s.resume}
        nextPage={isStart ? nextPage : null}
        onNextPage={onNextPage}
      />
    );
  }
  if (picking) return <VersePickPage title={title} page={page} verses={s.choices} onPick={onPick} onBack={s.closePick} />;
  if (s.step === 'askMissed') {
    return <MissedVersesSheet gap={s.gap} start={s.start} onCount={s.countMissed} onSkip={s.skipMissed} onBack={s.closeMissed} />;
  }
  if (s.step === 'reading' && s.counted) return <CountedToast count={s.counted.count} onUndo={s.undoMissed} onHide={s.hideCounted} />;
  if (s.step === 'done') return <SessionDone count={s.count} today={s.today} start={s.start} stop={s.stop} onDone={leave} />;
  return null;
}
