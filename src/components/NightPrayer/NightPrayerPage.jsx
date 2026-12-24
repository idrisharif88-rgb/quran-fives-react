import { useCallback, useEffect, useState } from 'react';
import useNightPrayer from '../../hooks/useNightPrayer';
import { canSetAlarm } from '../../utils/nightAlarm';
import { nightDate } from '../../utils/nightCalendar';
import { nightName } from '../../utils/nightPrayer';
import AnswerPicker from './AnswerPicker';
import NightAlarmCard from './NightAlarmCard';
import NightCalendar from './NightCalendar';
import NightSheet from './NightSheet';
import NightStats from './NightStats';
import NightToast from './NightToast';
import { RIGHT } from './icons';
import './NightPrayer.css';

// «قيام الليل» (المالك، 2026-12-24): خاصّ به ولمن يفتحه له في «المستخدمون».
// الرجوع يغلق الأعلى أوّلاً: ورقة الليلة، ثم اختيار البداية، ثم الصفحة.
export default function NightPrayerPage({ onClose, backRef }) {
  const { store, current, stats, unanswered, answer, startAt, fill, restore } = useNightPrayer();
  const [editing, setEditing] = useState(null);     // ليلة مفتوحة للتعديل
  const [changingStart, setChangingStart] = useState(false);
  const [toast, setToast] = useState(null);         // { id, text, before? }
  const picking = changingStart || !store.start;

  const back = editing ? () => setEditing(null)
    : changingStart ? () => setChangingStart(false)
    : onClose;
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const say = (text, before) => setToast({ id: Date.now(), text, before });
  const hideToast = useCallback(() => setToast(null), []);

  // «تراجع» يعيد النسخة كلّها، فأيّ جواب بعده يُخفيه كي لا يضيع
  const save = (night, value) => { hideToast(); answer(night, value); };

  const pickDay = (night) => {
    if (!picking) { hideToast(); setEditing(night); return; }
    const before = startAt(night);
    setChangingStart(false);
    say(`البداية: ${nightName(night)}`, before);
  };

  return (
    <div className="np-page" role="dialog" aria-modal="true" aria-label="قيام الليل" dir="rtl">
      <header className="np-bar">
        <button type="button" className="np-icon-btn" onClick={onClose} aria-label="رجوع">{RIGHT}</button>
        <h2>قيام الليل</h2>
      </header>

      <div className="np-scroll">
        <section className="np-card" aria-label="الليلة">
          <h3>{nightName(current)}</h3>
          <p className="np-hint">{nightDate(current)}</p>
          <AnswerPicker value={store.nights[current]} onPick={(value) => save(current, value)} />
        </section>

        {unanswered > 0 && !picking && (
          <button type="button" className="np-primary" onClick={() => say('سُجّلت الليالي الماضية: صلّيتُ', fill())}>
            ✓ صلّيتُ كلّ الليالي الماضية ({unanswered})
          </button>
        )}
        <NightStats stats={stats} />
        <NightCalendar
          store={store}
          current={current}
          picking={picking}
          onPick={pickDay}
          onTogglePicking={() => setChangingStart((on) => !on)}
        />
        {canSetAlarm() && <NightAlarmCard onMessage={say} />}
      </div>

      {editing && (
        <NightSheet
          night={editing}
          value={store.nights[editing]}
          onPick={(value) => { save(editing, value); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
      {toast && (
        <NightToast
          key={toast.id}
          text={toast.text}
          onUndo={toast.before && (() => { restore(toast.before); hideToast(); })}
          onDone={hideToast}
        />
      )}
    </div>
  );
}
