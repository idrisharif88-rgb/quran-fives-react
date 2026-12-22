import { formatHijriTimestamp } from '../../utils/hijriFormat';

// نافذة تسجيل ختمة جديدة (النيّة ثم الحفظ).
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function KhatmaNewDialog({
  showKhatmaInput,
  pendingKhatmaTime,
  khatmaIntentionInput,
  setKhatmaIntentionInput,
  handleSaveKhatma,
  handleCancelKhatmaInput,
}) {
  return (
    showKhatmaInput && (
      <div style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 12000, padding: '20px', fontFamily: 'inherit',
      }} dir="rtl">
        <div style={{
          background: 'var(--app-surface)', borderRadius: '22px',
          padding: '26px 22px', width: '100%', maxWidth: '320px',
          boxShadow: '0 16px 48px rgba(0,0,0,0.45)',
        }}>
          <h3 style={{ margin: '0 0 4px', fontSize: '19px', color: 'var(--app-text)', textAlign: 'center', fontWeight: 900 }}>
            تسجيل ختمة جديدة
          </h3>
          <p style={{ margin: '0 0 18px', fontSize: '12px', color: 'var(--app-muted)', textAlign: 'center' }}>
            {formatHijriTimestamp(pendingKhatmaTime)}
          </p>

          <div style={{ marginBottom: '22px' }}>
            <label style={{ fontSize: '13px', color: 'var(--app-muted)', display: 'block', marginBottom: '6px' }}>
              النية
            </label>
            <textarea
              value={khatmaIntentionInput}
              onChange={e => setKhatmaIntentionInput(e.target.value)}
              placeholder="مثال: عن روح والدي رحمه الله"
              dir="rtl"
              rows={3}
              style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 13px',
                borderRadius: '11px', border: '1.5px solid var(--app-border)',
                background: 'var(--app-surface-2)', color: 'var(--app-text)',
                fontSize: '14px', fontFamily: 'inherit', outline: 'none', resize: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={handleSaveKhatma}
              style={{
                flex: 1, padding: '13px', borderRadius: '12px', border: 'none',
                background: 'linear-gradient(145deg, var(--app-save-grad-from), var(--app-save-grad-to))',
                color: '#fff', fontSize: '15px', fontWeight: 'bold',
                cursor: 'pointer', fontFamily: 'inherit',
              }}
            >حفظ</button>
            <button
              type="button"
              onClick={handleCancelKhatmaInput}
              style={{
                flex: 1, padding: '13px', borderRadius: '12px',
                border: '1.5px solid var(--app-border)',
                background: 'var(--app-surface-2)', color: 'var(--app-muted)',
                fontSize: '15px', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >إلغاء</button>
          </div>
        </div>
      </div>
    )
    );
}
