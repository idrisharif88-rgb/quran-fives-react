import { useCallback, useEffect, useState } from 'react';
import useVersesReadStats from '../../hooks/useVersesReadStats';
import { readShareText } from '../../utils/versesRead';
import { shareText, copyText } from '../../utils/verseNoteShare';
import { daysText } from '../../utils/readDates';
import VersesReadSummary from './VersesReadSummary';
import VersesReadHistory from './VersesReadHistory';
import VersesReadMenu from './VersesReadMenu';
import DeleteAllSheet from './DeleteAllSheet';
import UndoBar from './UndoBar';
import { BACK, CLOSE, MORE, TRASH } from './icons';
import './VersesReadPage.css';

// «الآيات المقروءة» (المالك، 2026-12-06): بطاقة مطويّة تنفتح على التفاصيل وسجلّ الأيام.
// ⋮ : شارك الملخّص، حدّد أياماً للحذف، احذف الكل (بتأكيد). كل حذف يتبعه «تراجع» 5 ثوانٍ.
// الرجوع يغلق الطبقة العليا أوّلاً: القائمة، ثم التأكيد، ثم وضع التحديد، ثم الصفحة.
export default function VersesReadPage({ onClose, backRef }) {
  const { stats, remove, removeAll, restore } = useVersesReadStats();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [selected, setSelected] = useState(null);   // Set أثناء وضع التحديد، وإلا null
  const [toast, setToast] = useState(null);         // { id, text, undo? }
  const hasData = stats.history.length > 0;

  const back = menu ? () => setMenu(false)
    : confirmAll ? () => setConfirmAll(false)
    : selected ? () => setSelected(null)
    : onClose;
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const say = (text, undo) => setToast({ id: Date.now(), text, undo });
  const hideToast = useCallback(() => setToast(null), []);

  const share = async () => {
    const text = readShareText(stats);
    if (await shareText(text, 'الآيات المقروءة')) return;
    say(await copyText(text) ? 'نُسخ الملخّص' : 'تعذّرت المشاركة');
  };
  const toggleDay = (day) => setSelected((cur) => {
    const next = new Set(cur);
    if (next.has(day)) next.delete(day); else next.add(day);
    return next;
  });
  const deleteSelected = () => {
    const before = remove([...selected]);
    say(`حُذف ${daysText(selected.size)}`, () => restore(before));
    setSelected(null);
  };
  const deleteAll = () => {
    const before = removeAll();
    setConfirmAll(false);
    say('حُذف السجلّ كلّه', () => restore(before));
  };

  return (
    <div className="vr-page" role="dialog" aria-modal="true" aria-label="الآيات المقروءة" dir="rtl">
      {selected ? (
        <header className="vr-bar is-selecting">
          <button type="button" className="vr-icon-btn" onClick={() => setSelected(null)} aria-label="إلغاء التحديد">{CLOSE}</button>
          <h2 className="vr-title">{selected.size ? `${selected.size} محدّد` : 'حدّد الأيام'}</h2>
          <button type="button" className="vr-link-btn" onClick={() => setSelected(new Set(selected.size === stats.history.length ? [] : stats.history.map((d) => d.day)))}>
            {selected.size === stats.history.length ? 'إلغاء الكل' : 'تحديد الكل'}
          </button>
        </header>
      ) : (
        <header className="vr-bar">
          <button type="button" className="vr-icon-btn" onClick={onClose} aria-label="رجوع">{BACK}</button>
          <h2 className="vr-title">الآيات المقروءة</h2>
          <button type="button" className="vr-icon-btn" onClick={() => setMenu(true)} aria-label="خيارات" aria-haspopup="menu" aria-expanded={menu}>{MORE}</button>
        </header>
      )}

      <div className="vr-scroll">
        {!selected && <VersesReadSummary stats={stats} open={open} onToggle={() => setOpen((o) => !o)} />}
        {(open || selected) && (
          <VersesReadHistory history={stats.history} selecting={!!selected} selected={selected || new Set()} onToggle={toggleDay} />
        )}
      </div>

      {selected && (
        <div className="vr-action-bar">
          <button type="button" className="vr-btn-danger" disabled={!selected.size} onClick={deleteSelected}>
            {TRASH} احذف{selected.size ? ` (${selected.size})` : ''}
          </button>
        </div>
      )}
      {menu && (
        <VersesReadMenu
          hasData={hasData}
          onShare={share}
          onSelect={() => setSelected(new Set())}
          onDeleteAll={() => setConfirmAll(true)}
          onClose={() => setMenu(false)}
        />
      )}
      {confirmAll && <DeleteAllSheet days={stats.history.length} total={stats.total} onCancel={() => setConfirmAll(false)} onConfirm={deleteAll} />}
      {toast && <UndoBar key={toast.id} text={toast.text} onUndo={toast.undo && (() => { toast.undo(); hideToast(); })} onDone={hideToast} />}
    </div>
  );
}
