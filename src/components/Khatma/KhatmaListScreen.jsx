import { formatHijriTimestamp } from '../../utils/hijriFormat';
import AccountPanel from '../../components/AccountPanel';

// شاشة «ختماتي»: سجلّ الختمات، التعديل، المشاركة والحذف.
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function KhatmaListScreen({
  isKhatmaListOpen,
  khitmaUnlocked,
  khatmaList,
  setIsKhatmaListOpen,
  setEditingKhatmaId,
  account,
  auth,
  khitmaAuthError,
  khitmaLoading,
  loadKhitmaWithCreds,
  editingKhatmaId,
  editKhatmaIntention,
  setEditKhatmaIntention,
  saveEditKhatma,
  cancelEditKhatma,
  handleShareKhatma,
  startEditKhatma,
  requestDeleteKhatma,
}) {
  return (
    isKhatmaListOpen && (
      <div style={{
        position: 'fixed', inset: 0, background: 'var(--app-bg)',
        zIndex: 11000, display: 'flex', flexDirection: 'column', fontFamily: 'inherit',
      }} dir="rtl">
        <div style={{
          padding: '20px 20px 16px', borderBottom: '1px solid var(--app-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
        }}>
          <div>
            <h2 style={{ margin: '0 0 2px', fontSize: '22px', color: 'var(--app-text)', fontWeight: 900 }}>ختماتي</h2>
            <span style={{ fontSize: '13px', color: 'var(--app-muted)' }}>
              {khitmaUnlocked ? `${khatmaList.length} ختمة مسجلة` : '🔒 سجلّ خاص — يتطلّب الدخول'}
            </span>
          </div>
          <button
            onClick={() => { setIsKhatmaListOpen(false); setEditingKhatmaId(null); }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--app-muted)', fontSize: '28px', lineHeight: 1, padding: '4px',
            }}
          >×</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          {!khitmaUnlocked ? (
            <div style={{ maxWidth: '320px', margin: '40px auto 0', textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '8px' }}>🔒</div>
              {!account ? (
                <>
                  <p style={{ fontSize: '14px', color: 'var(--app-muted)', margin: '0 0 20px' }}>
                    سجلّ الختمات خاص بحسابك. ادخل أو أنشئ حساباً لعرضه.
                  </p>
                  <AccountPanel auth={auth} />
                </>
              ) : (
                <>
                  <p style={{ fontSize: '14px', color: khitmaAuthError ? 'var(--app-danger)' : 'var(--app-muted)', margin: '0 0 20px' }}>
                    {khitmaLoading ? 'جارٍ تحميل السجلّ…' : khitmaAuthError || 'تعذّر تحميل السجلّ'}
                  </p>
                  <button
                    type="button"
                    className="khmasiyat-quiz-btn"
                    onClick={() => loadKhitmaWithCreds(account)}
                    disabled={khitmaLoading}
                    style={{ width: '100%' }}
                  >
                    أعد المحاولة
                  </button>
                </>
              )}
            </div>
          ) : khatmaList.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--app-muted)', marginTop: '80px', fontSize: '16px' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>📖</div>
              لا توجد ختمات مسجلة بعد
            </div>
          ) : (
            khatmaList.map((k, i) => (
              <div key={k.id} style={{
                background: 'var(--app-surface)', borderRadius: '16px',
                padding: '16px', marginBottom: '12px', border: '1px solid var(--app-border)',
              }}>
                {editingKhatmaId === k.id ? (
                  <div>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ fontSize: '12px', color: 'var(--app-muted)', display: 'block', marginBottom: '4px' }}>النية</label>
                      <textarea
                        value={editKhatmaIntention}
                        onChange={e => setEditKhatmaIntention(e.target.value)}
                        dir="rtl"
                        rows={2}
                        style={{
                          width: '100%', boxSizing: 'border-box', padding: '8px 11px',
                          borderRadius: '9px', border: '1.5px solid var(--app-border)',
                          background: 'var(--app-surface-2)', color: 'var(--app-text)',
                          fontSize: '13px', fontFamily: 'inherit', outline: 'none', resize: 'none',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" onClick={() => saveEditKhatma(k.id)} style={{
                        flex: 1, padding: '9px', borderRadius: '9px', border: 'none',
                        background: 'linear-gradient(145deg, var(--app-save-grad-from), var(--app-save-grad-to))',
                        color: '#fff', fontSize: '13px', fontWeight: 'bold',
                        cursor: 'pointer', fontFamily: 'inherit',
                      }}>حفظ</button>
                      <button type="button" onClick={cancelEditKhatma} style={{
                        flex: 1, padding: '9px', borderRadius: '9px',
                        border: '1.5px solid var(--app-border)',
                        background: 'var(--app-surface-2)', color: 'var(--app-muted)',
                        fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit',
                      }}>إلغاء</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                          background: 'var(--app-accent)',
                          color: 'var(--app-accent-contrast)', borderRadius: '50%', width: '30px', height: '30px',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
                        }}>{i + 1}</span>
                        <span style={{ fontSize: '13px', color: 'var(--app-muted)' }}>{formatHijriTimestamp(k.timestamp)}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button type="button" onClick={() => handleShareKhatma(k)} title="مشاركة" style={{
                          background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                          borderRadius: '10px', cursor: 'pointer',
                          color: 'var(--app-accent)', padding: '10px',
                        }}>
                          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                            <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/>
                          </svg>
                        </button>
                        <button type="button" onClick={() => startEditKhatma(k)} title="تعديل" style={{
                          background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                          borderRadius: '10px', cursor: 'pointer',
                          color: 'var(--app-accent)', padding: '10px',
                        }}>
                          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                            <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                          </svg>
                        </button>
                        <button type="button" onClick={() => requestDeleteKhatma(k.id)} title="حذف" style={{
                          background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                          borderRadius: '10px', cursor: 'pointer',
                          color: 'var(--app-danger)', padding: '10px',
                        }}>
                          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                    {k.intention && (
                      <p style={{ margin: '0 40px 8px', fontSize: '13px', color: 'var(--app-muted)', lineHeight: '1.6' }}>
                        {k.intention}
                      </p>
                    )}
                    <p style={{ margin: '0 40px 0', fontSize: '11px', color: 'var(--app-muted)', direction: 'rtl' }}>
                      {formatHijriTimestamp(k.timestamp)}
                    </p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    )
    );
}
