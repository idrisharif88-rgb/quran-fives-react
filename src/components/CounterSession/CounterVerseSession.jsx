import { useEffect } from 'react';
import useCounterVerseSession from '../../hooks/useCounterVerseSession';
import VerseChoiceSheet from './VerseChoiceSheet';
import VersePickPage from './VersePickPage';
import SessionDone from './SessionDone';
import './CounterSession.css';

/**
 * آية البدء والتوقّف في العدّاد (اختيار المالك 2026-12-06): يسأل عند كل فتح «من أي آية تبدأ؟»،
 * والرجوع لمغادرة العدّاد يسأل «أين توقّفت؟» ثم يعرض «قرأتَ اليوم N آية» ويحفظه.
 * backRef: رجوع الهاتف وزرّ «العودة للقراءة» يمرّان من هنا أوّلاً. onLeave يغادر العدّاد فعلاً.
 */
export default function CounterVerseSession({ page, backRef, onLeave }) {
  const s = useCounterVerseSession(page);
  const valid = s.verses.length > 0;
  const leave = () => { s.forget(); onLeave(); };

  const back = !valid ? null : {
    askStart: s.skipStart,
    pickStart: s.closePick,
    reading: s.askStop,
    askStop: leave,
    pickStop: s.closePick,
    done: leave,
    off: leave,
  }[s.step] ?? null;

  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  if (!valid) return null;
  const asking = s.step === 'askStart' || s.step === 'askStop';
  const picking = s.step === 'pickStart' || s.step === 'pickStop';
  const isStart = s.step === 'askStart' || s.step === 'pickStart';
  const title = isStart ? 'من أي آية تبدأ؟' : 'أين توقّفت؟';
  const onPick = isStart ? s.chooseStart : s.chooseStop;

  if (asking) {
    return (
      <VerseChoiceSheet
        title={title}
        page={page}
        verses={s.choices}
        onPick={onPick}
        onOpenPage={s.openPick}
        onSkip={isStart ? s.skipStart : leave}
        skipText={isStart ? 'تخطَّ — لا تعدّ هذه المرّة' : 'تخطَّ — اخرج بلا عدّ'}
      />
    );
  }
  if (picking) return <VersePickPage title={title} page={page} verses={s.choices} onPick={onPick} onBack={s.closePick} />;
  if (s.step === 'done') return <SessionDone count={s.count} today={s.today} start={s.start} stop={s.stop} onDone={leave} />;
  return null;
}
