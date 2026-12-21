import HomeFooter from '../../components/HomeFooter/HomeFooter';
import AccountBadge from '../../components/AccountBadge';

// أسفل صفحة الخماسيات: «اذهب»، شريط التقدّم، التاريخ وشارة الحساب.
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function KhmasiyatFooter({
  viewMode,
  jumpError,
  jumpInput,
  stepSize,
  stepName,
  mainKeyboard,
  handleJump,
  renderReturnToAnchor,
  currentIndex,
  TOTAL_GROUPS,
  hijriData,
  account,
  setIsSyncPanelOpen,
  isSyncing,
  syncFailed,
  handleSyncRetry,
}) {
  return (
    viewMode === 'khmasiyat' && viewMode !== 'quranic-wonders' && ( // إخفاء هذا القسم عند تفعيل عجائب قرآنية
      <>
        <div className="jump-to-container">
          <div className="jump-input-wrapper">
            <div className={`input-inner-wrapper ${jumpError ? 'shake border-error' : ''}`}>
              {!jumpInput && !jumpError && (
                <div className="marquee-text">
                  أدخل رقم السورة + : + رقم الآية، مثلاً 55 : {stepSize} أو أدخل رقم ال{stepName} مثلاً 120
                </div>
              )}
              <input
                type="text"
                value={jumpInput}
                dir="ltr"
                {...mainKeyboard.getInputProps('jump', { className: 'jump-input' })}
              />
            </div>
            <button onClick={() => { mainKeyboard.closeKeyboard(); handleJump(); }} className="jump-button">اذهب</button>
          </div>
          <div className="jump-error-container">
            {jumpError && <p className="jump-error-message">{jumpError}</p>}
          </div>
        </div>
        {renderReturnToAnchor()}
        <div className="progress-wrapper big-progress">
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${Math.min(((currentIndex + 1) / TOTAL_GROUPS) * 100, 100)}%` }}></div>
          </div>
          <div className="progress-text">
            {currentIndex + 1} / {TOTAL_GROUPS}
          </div>
        </div>
        <HomeFooter hijri={hijriData}>
          <AccountBadge account={account} onOpen={() => setIsSyncPanelOpen(true)} syncing={isSyncing} failed={syncFailed} onRetry={handleSyncRetry} />
        </HomeFooter>
      </>
    )
    );
}
