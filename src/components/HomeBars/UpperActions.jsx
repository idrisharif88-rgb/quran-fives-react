import PageNumbersToggle from '../../components/PageStartNumber/PageNumbersToggle';
import MoreMenu from '../../components/MoreMenu/MoreMenu';
import { moreMenuOptions } from '../../components/MoreMenu/moreMenuOptions';
import { Capacitor } from '@capacitor/core';
import { ACCENT_THEME_LABEL, ACCENT_THEME_NAMES } from '../../constants/themes';
import FontMenu from '../../components/MoreMenu/FontMenu';
import menuMainIcon from '../../assets/menu-main-icon.png';

// الأزرار العلوية في الصفحة الرئيسية: القائمة، «المزيد»، الاختبارات، وأزرار الأوضاع.
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function UpperActions({
  isQuizMode,
  viewMode,
  isPageStartsMode,
  isPageEndsMode,
  isNightCounterMode,
  isSurahFivesMode,
  setViewMode,
  pageStartNumbers,
  backHandlerRef,
  moreMenuRef,
  isMoreMenuOpen,
  setIsMoreMenuOpen,
  setIsFontMenuOpen,
  setIsPageStartsMenuOpen,
  setIsAyahMenuOpen,
  canNightPrayer,
  canFiqh,
  canNotebook,
  canDocs,
  isOwner,
  canLibrary,
  canAgent,
  canVirtues,
  isNightMode,
  accentTheme,
  pickMoreOption,
  isFontMenuOpen,
  fontSize,
  setFontSize,
  fontFamily,
  setFontFamily,
  fontWeight,
  setFontWeight,
  fontColor,
  setFontColor,
  pageStartsMenuRef,
  isPageStartsMenuOpen,
  pageStartsOptions,
  handlePageStartsOptionClick,
  ayahMenuRef,
  isAyahMenuOpen,
  ayahTestOptions,
  handleAyahOptionClick,
}) {
  return (
    !isQuizMode && viewMode !== 'starred' && viewMode !== 'page-starred' && viewMode !== 'page-ends-starred' && viewMode !== 'night-counter' && viewMode !== 'quranic-wonders' && viewMode !== 'surah-pages' && (
    <div className="action-buttons-container upper-actions">
      {(isPageStartsMode || isPageEndsMode || isNightCounterMode || isSurahFivesMode) && (
        <>
          {!isNightCounterMode && (
            <button
              className="action-icon"
              title="العودة للقراءة"
              onClick={() => setViewMode('khmasiyat')}
            >
              <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
              </svg>
            </button>
          )}
          {viewMode === 'page-starts' && <PageNumbersToggle on={pageStartNumbers.always} onToggle={pageStartNumbers.toggle} />}
        </>
      )}
      {viewMode === 'shared-verses' && (
        <button
          className="action-icon"
          title="العودة للقراءة"
          onClick={() => backHandlerRef.current()}
        >
          <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </button>
      )}
      {!isPageStartsMode && !isPageEndsMode && !isNightCounterMode && !isSurahFivesMode && viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
        <>
          <MoreMenu
            wrapperRef={moreMenuRef}
            open={isMoreMenuOpen}
            onToggle={() => {
              setIsMoreMenuOpen(prev => !prev);
              setIsFontMenuOpen(false);
              setIsPageStartsMenuOpen(false);
              setIsAyahMenuOpen(false);
            }}
            options={moreMenuOptions({ canNightPrayer, canFiqh, canNotebook, canDocs, isOwner, canLibrary, canAgent, canVirtues, isNative: Capacitor.isNativePlatform() })}
            isActive={(option) => (option === 'الوضع الليلي' && isNightMode) || (option === 'السور المتشابهة في العدد' && viewMode === 'shared-verses')}
            labelOf={(option) => (option === ACCENT_THEME_LABEL ? `${option}: ${ACCENT_THEME_NAMES[accentTheme]}` : option)}
            onPick={pickMoreOption}
          >
            {isFontMenuOpen && <FontMenu {...{ fontSize, setFontSize, fontFamily, setFontFamily, fontWeight, setFontWeight, fontColor, setFontColor }} />}
          </MoreMenu>
          <div className="icon-wrapper" ref={pageStartsMenuRef}>
            <button
              className="action-icon menu-main-btn"
              title="القائمة"
              onClick={() => {
                setIsPageStartsMenuOpen(prev => !prev);
                setIsMoreMenuOpen(false);
                setIsAyahMenuOpen(false);
                setIsFontMenuOpen(false);
              }}
              style={{ backgroundColor: isPageStartsMenuOpen ? 'var(--app-warn)' : '' }}
            >
              <img src={menuMainIcon} alt="القائمة" className="menu-main-icon" />
            </button>
            {isPageStartsMenuOpen && (
              <div className="ayah-menu-popover popover-align-right" dir="rtl">
                {pageStartsOptions.map(option => (
                  <button
                    key={option}
                    type="button"
                    className="ayah-menu-item"
                    onClick={() => handlePageStartsOptionClick(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="icon-wrapper" ref={ayahMenuRef}>
            <button
              className="action-icon"
              title="اختبارات الآيات"
              onClick={() => {
                setIsAyahMenuOpen(prev => !prev);
                setIsPageStartsMenuOpen(false);
                setIsMoreMenuOpen(false);
                setIsFontMenuOpen(false);
              }}
              style={{ backgroundColor: isAyahMenuOpen ? 'var(--app-warn)' : '' }}
            >
              <span
                style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  lineHeight: 1,
                  letterSpacing: '0.5px',
                  display: 'inline-block',
                  transform: 'scaleX(1.12)'
                }}
              >
                آية
              </span>
            </button>
            {isAyahMenuOpen && (
              <div className="ayah-menu-popover" dir="rtl">
                {ayahTestOptions.map(option => (
                  <button
                    key={option.id}
                    type="button"
                    className="ayah-menu-item"
                    onClick={() => handleAyahOptionClick(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
    )
    );
}
