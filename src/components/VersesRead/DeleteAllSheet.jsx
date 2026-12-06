import { daysText } from '../../utils/readDates';

// تأكيد «احذف الكل»: يذكر ما سيُفقد، والإلغاء أوّلاً
export default function DeleteAllSheet({ days, total, onCancel, onConfirm }) {
  return (
    <div className="vr-sheet-layer" role="alertdialog" aria-modal="true" aria-labelledby="vr-del-title">
      <div className="vr-menu-scrim is-dim" onClick={onCancel} aria-hidden="true" />
      <div className="vr-sheet">
        <span className="vr-handle" aria-hidden="true" />
        <h3 id="vr-del-title" className="vr-sheet-title">احذف كل الآيات المقروءة؟</h3>
        <p className="vr-sheet-text">سيُحذف سجلّ {daysText(days)} ({total} آية) من هذا الجهاز ومن حسابك على كل أجهزتك.</p>
        <button type="button" className="vr-btn-danger" onClick={onConfirm}>احذف الكل</button>
        <button type="button" className="vr-btn-text" onClick={onCancel}>إلغاء</button>
      </div>
    </div>
  );
}
