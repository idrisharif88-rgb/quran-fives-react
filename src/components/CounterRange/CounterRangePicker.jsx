import { useState } from 'react';
import { counterRange, JUZ_OPTIONS, SURAH_OPTIONS } from '../../utils/counterRange';
import './CounterRangePicker.css';

/**
 * عدّاد بنطاق جزء أو سورة (المالك، 2026-12-13؛ المعاينة المعتمدة): يختار «من … إلى …» فيعرض
 * الصفحات، و«املأ العدد والهدف» يملأ حقول التعديل (البدء، الهدف، الاسم). الحفظ يبقى لزرّ «حفظ التعديلات».
 * initial: النطاق المحفوظ مع العدّاد، فيفتح المربّعان عليه. يُركَّب بمفتاح العدّاد ليقرأه عند تبديله.
 */
export default function CounterRangePicker({ initial, onFill }) {
  const [mode, setMode] = useState(initial?.mode ?? 'juz');
  const [from, setFrom] = useState(initial?.from ?? 1);
  const [to, setTo] = useState(initial?.to ?? 1);
  const options = mode === 'juz' ? JUZ_OPTIONS : SURAH_OPTIONS;
  const r = counterRange(mode, from, to);

  const switchMode = (m) => { if (m === mode) return; setMode(m); setFrom(1); setTo(1); };
  const pick = (setter) => (e) => setter(Number(e.target.value));

  return (
    <div className="counter-range" dir="rtl">
      <span className="counter-range-label">حدّد بالنطاق</span>
      <div className="counter-range-seg" role="tablist">
        {[['juz', 'بالجزء'], ['surah', 'بالسورة']].map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => switchMode(m)}>{label}</button>
        ))}
      </div>
      <div className="counter-range-two">
        <label>
          <span className="counter-range-label">من</span>
          <select value={from} onChange={pick(setFrom)}>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>
          <span className="counter-range-label">إلى</span>
          <select value={to} onChange={pick(setTo)}>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </div>
      <div className="counter-range-result">من صفحة {r.start} إلى صفحة {r.end} · {r.pages} صفحة</div>
      <button type="button" className="counter-range-fill" onClick={() => onFill({ mode, from: Math.min(from, to), to: Math.max(from, to) })}>املأ العدد والهدف</button>
    </div>
  );
}
