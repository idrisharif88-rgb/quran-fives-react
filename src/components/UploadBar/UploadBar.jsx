import './UploadBar.css';

/**
 * شريط تقدّم الرفع مع ✕ للإلغاء (ملاحظة التجربة 4، 2026-12-13). مشترك بين «وثائقي» و«أضف كتاباً».
 * الإلغاء يوقف الطلب، فلا يُحفظ على الخادم شيء ناقص.
 */
export default function UploadBar({ title, value, onCancel }) {
  return (
    <div className="addbook-step upload-bar">
      <div className="upload-bar-head">
        <p>{title}</p>
        {onCancel && (
          <button type="button" className="upload-bar-cancel" onClick={onCancel} aria-label="ألغِ الرفع" title="ألغِ الرفع">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        )}
      </div>
      <div className="addbook-bar"><i style={{ width: `${Math.round((value || 0) * 100)}%` }} /></div>
    </div>
  );
}
