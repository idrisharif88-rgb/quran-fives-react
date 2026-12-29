// تأكيد حذف ختمة من «ختماتي».
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function KhatmaDeleteDialog({
  deletingKhatmaId,
  cancelDeleteKhatma,
  mainKeyboard,
  deleteKhatmaPassword,
  deleteKhatmaError,
  confirmDeleteKhatma,
}) {
  return (
    deletingKhatmaId !== null && (
      <div
        dir="rtl"
        onClick={cancelDeleteKhatma}
        style={{
          position: 'fixed', inset: 0, zIndex: 12000,
          background: 'rgba(0,0,0,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }}
      >
        <div onClick={e => e.stopPropagation()} style={{
          background: 'var(--app-surface)', borderRadius: '16px', padding: '22px',
          width: '100%', maxWidth: '320px', border: '1px solid var(--app-border)',
        }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '17px', color: 'var(--app-text-strong)', textAlign: 'center' }}>
            حذف الختمة
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: '13px', color: 'var(--app-muted)', textAlign: 'center', lineHeight: '1.6' }}>
            أدخل كلمة المرور لتأكيد الحذف. لا يمكن التراجع عن هذا الإجراء.
          </p>
          <input
            {...mainKeyboard.getInputProps('deletePassword')}
            type="password"
            value={deleteKhatmaPassword}
            placeholder="اضغط للإدخال"
            style={{
              width: '100%', boxSizing: 'border-box', padding: '11px',
              borderRadius: '10px',
              border: `1.5px solid ${deleteKhatmaError ? 'var(--app-danger)' : 'var(--app-border)'}`,
              background: 'var(--app-surface-2)', color: 'var(--app-text)',
              fontSize: '16px', fontFamily: 'inherit', outline: 'none', textAlign: 'center',
              cursor: 'pointer',
            }}
          />
          {deleteKhatmaError && (
            <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--app-danger)', textAlign: 'center' }}>
              كلمة المرور غير صحيحة
            </p>
          )}
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
            <button type="button" onClick={confirmDeleteKhatma} style={{
              flex: 1, padding: '10px', borderRadius: '10px', border: 'none',
              background: 'var(--c-danger-fill)', color: '#fff',
              fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit',
            }}>حذف</button>
            <button type="button" onClick={cancelDeleteKhatma} style={{
              flex: 1, padding: '10px', borderRadius: '10px',
              border: '1.5px solid var(--app-border)',
              background: 'var(--app-surface-2)', color: 'var(--app-muted)',
              fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit',
            }}>إلغاء</button>
          </div>
        </div>
      </div>
    )
    );
}
