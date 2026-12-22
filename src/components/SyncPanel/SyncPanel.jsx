import { formatHijriTimestamp } from '../../utils/hijriFormat';
import AccountPending from '../AccountPending';
import SyncScopeList from '../SyncScopeList';
import { getSyncMeta } from '../../utils/syncMeta';
import GoogleBackup from '../GoogleBackup/GoogleBackup';
import AccountDelete from '../AccountDelete/AccountDelete';
import AccountPanel from '../AccountPanel';

// لوحة «المزامنة السحابية»: الحساب، حالة المزامنة و«زامن الآن»، جوجل درايف، والخروج.
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function SyncPanel({
  isSyncPanelOpen,
  isHifzOpen,
  closeSyncPanel,
  syncUnlocked,
  account,
  accountStatus,
  setSyncCheckNonce,
  remoteSyncInfo,
  isSyncing,
  handleSyncNow,
  syncNowResult,
  setIsAdminUsersOpen,
  accountSignOut,
  auth,
}) {
  return (
    isSyncPanelOpen && (
      <div className="audio-settings-overlay" dir="rtl" style={{ zIndex: isHifzOpen ? 11600 : 10000 }} onClick={closeSyncPanel}>
        <div className="audio-settings-card" style={{ maxWidth: '380px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
          <h2 className="audio-settings-title">المزامنة السحابية</h2>
          {syncUnlocked ? (
            <>
              <p className="account-welcome">مرحباً، {account.name || account.user}</p>
              {accountStatus && !accountStatus.approved ? (
                <AccountPending onRecheck={() => setSyncCheckNonce(n => n + 1)} googleOnly={accountStatus.googleBackup} />
              ) : (
                <>
              <p style={{ fontSize: '15px', color: 'var(--app-accent)', fontWeight: 800, margin: '0 0 6px' }}>
                المزامنة مفعّلة ✓
              </p>
              <p style={{ fontSize: '13px', color: 'var(--app-muted)', margin: '0 0 16px', lineHeight: 1.7 }}>
                بياناتك تُزامَن تلقائياً مع حسابك «{account.user}» بين أجهزتك، وما تغيّر في جهازين يُدمج وحده. اسحب الشاشة الرئيسية إلى الأسفل للتحديث فوراً.
              </p>

              <SyncScopeList />

              {/* ─── حالة المزامنة، و«زامن الآن» ─── */}
              <div className="manual-sync">
                <div className="manual-sync-status" dir="rtl">
                  <div>
                    <span className="manual-sync-status-label">هذا الجهاز</span>
                    <span className="manual-sync-status-value">
                      {getSyncMeta().updatedAt ? formatHijriTimestamp(getSyncMeta().updatedAt) : 'لم يزامن بعد'}
                    </span>
                  </div>
                  <div>
                    <span className="manual-sync-status-label">السحابة</span>
                    <span className="manual-sync-status-value">
                      {remoteSyncInfo === null ? 'جارٍ القراءة…'
                        : remoteSyncInfo.error ? 'تعذّر الوصول للخادم'
                        : !remoteSyncInfo.hasState ? 'لا توجد نسخة بعد'
                        : formatHijriTimestamp(remoteSyncInfo.updatedAt)}
                    </span>
                  </div>
                  {remoteSyncInfo && !remoteSyncInfo.error && remoteSyncInfo.hasState && (
                    <div className={`manual-sync-badge${remoteSyncInfo.inSync ? ' is-ok' : ''}`}>
                      {remoteSyncInfo.inSync ? 'النسختان متطابقتان ✓' : 'تُدمج تلقائياً — أو اضغط «زامن الآن»'}
                    </div>
                  )}
                </div>

                <div className="manual-sync-actions">
                  <button type="button" className="manual-sync-btn manual-sync-btn--pull" disabled={isSyncing} onClick={handleSyncNow}>
                    <span className="manual-sync-btn-icon" aria-hidden="true">⟳</span>
                    <span>
                      <span className="manual-sync-btn-title">{isSyncing ? 'جارٍ المزامنة…' : 'زامن الآن'}</span>
                      <span className="manual-sync-btn-sub">يجلب الجديد من أجهزتك ويرفع ما تغيّر هنا</span>
                    </span>
                  </button>
                </div>
                {syncNowResult && (
                  <p className={`manual-sync-result${syncNowResult.ok ? ' is-ok' : ''}`}>{syncNowResult.text}</p>
                )}
              </div>
                </>
              )}

              {accountStatus?.googleBackup && <GoogleBackup />}
              {accountStatus?.admin && (
                <button type="button" className="khmasiyat-quiz-btn secondary" onClick={() => setIsAdminUsersOpen(true)} style={{ width: '100%', marginBottom: '10px' }}>
                  إدارة المستخدمين
                </button>
              )}
              <button type="button" className="khmasiyat-quiz-btn secondary" onClick={() => accountSignOut.open(true)} style={{ width: '100%', marginBottom: '10px' }}>
                تبديل الحساب
              </button>
              <button type="button" className="khmasiyat-quiz-btn" onClick={() => accountSignOut.open(false)} style={{ width: '100%', marginBottom: '10px' }}>
                تسجيل الخروج
              </button>
              {!accountStatus?.admin && <AccountDelete auth={auth} />}
            </>
          ) : (
            <>
              <p style={{ fontSize: '13px', color: 'var(--app-muted)', margin: '0 0 16px', lineHeight: 1.7 }}>
                ادخل بحسابك أو أنشئ حساباً جديداً لتُحفظ بياناتك في السحابة وتنتقل بين أجهزتك.
              </p>
              <AccountPanel auth={auth} />
            </>
          )}
          <div className="audio-settings-actions" style={{ marginTop: '12px' }}>
            <button type="button" className="khmasiyat-quiz-btn secondary" onClick={closeSyncPanel} style={{ width: '100%' }}>
              إغلاق
            </button>
          </div>
        </div>
      </div>
    )
    );
}
