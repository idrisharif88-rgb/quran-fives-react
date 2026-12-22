import { useState } from 'react';
import ActionSheet from '../SignOut/ActionSheet';
import { formatHijriDay } from '../../utils/hijriFormat';
import { shiftDays, isToday } from '../../utils/khatmaDate';
import './KhatmaSheets.css';

const Triangle = ({ d }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;

// تعديل ختمة: النية، والتاريخ يوماً يوماً (الوقت يبقى). السهم الأيمن اليوم السابق.
export default function KhatmaEditSheet({ khatma, onSave, onClose }) {
  const [intention, setIntention] = useState(khatma.intention || '');
  const [timestamp, setTimestamp] = useState(khatma.timestamp);

  return (
    <ActionSheet label="تعديل الختمة">
      <div className="khatma-sheet-head">
        <h4>تعديل الختمة</h4>
        <button type="button" className="khatma-sheet-close" onClick={onClose} aria-label="إغلاق">✕</button>
      </div>
      <label className="khatma-sheet-label" htmlFor="khatma-edit-intention">النية</label>
      {/* لون فاتح ثابت: WebView القديم يرسم الحقل المركَّز عليه أسود (docs/fixes/android-webview-black-input.md) */}
      <textarea
        id="khatma-edit-intention"
        className="khatma-sheet-field"
        style={{ background: '#ffffff', color: '#14251a' }}
        rows={3}
        value={intention}
        onChange={(e) => setIntention(e.target.value)}
      />
      <div className="khatma-sheet-label">تاريخ الختمة</div>
      <div className="khatma-sheet-step">
        <button type="button" aria-label="اليوم السابق" onClick={() => setTimestamp((t) => shiftDays(t, -1))}><Triangle d="M7 4v16l13-8z" /></button>
        <b aria-live="polite">{formatHijriDay(timestamp)}</b>
        <button type="button" aria-label="اليوم التالي" disabled={isToday(timestamp)} onClick={() => setTimestamp((t) => shiftDays(t, 1))}><Triangle d="M17 4v16L4 12z" /></button>
      </div>
      <div className="khatma-sheet-actions">
        <button type="button" className="action-sheet-btn primary" onClick={() => onSave({ intention: intention.trim(), timestamp })}>حفظ</button>
        <button type="button" className="action-sheet-btn" onClick={onClose}>إلغاء</button>
      </div>
    </ActionSheet>
  );
}
