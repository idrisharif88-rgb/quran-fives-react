import { SURAH_METADATA } from '../../data/quranConstants';
import SectionSwitchIcon from '../../components/SectionSwitch/SectionSwitchIcon';
import { SECTION } from '../../utils/appSection';

// صفّ الأزرار تحت البطاقة: الصوت، عدد الصفحات والآيات، الحفظ، وتبديل القسم.
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function BottomActions({
  isPageStartsMode,
  isPageEndsMode,
  isNightCounterMode,
  viewMode,
  actionButtonsRef,
  activeTooltip,
  verseCount,
  setActiveTooltip,
  currentSurahPageCount,
  isPlaying,
  toggleAudio,
  canSwitchSection,
  isSurahFivesMode,
  appSection,
}) {
  return (
    !isPageStartsMode && !isPageEndsMode && !isNightCounterMode && viewMode !== 'starred' && viewMode !== 'surah-fives' && viewMode !== 'quranic-wonders' && ( // إخفاء الأزرار السفلية
    <div className="action-buttons-container" ref={actionButtonsRef}>
      {viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
        <>
          <div className="icon-wrapper">
            {activeTooltip === 'verses' && (() => {
              const sameCountSurahs = SURAH_METADATA.filter(s => s.verseCount === verseCount).map(s => s.name);
              return (
                <div className="surah-tooltip" style={{ whiteSpace: 'pre-wrap', textAlign: 'center', lineHeight: '1.4' }}>
                  {sameCountSurahs.length > 1 ? sameCountSurahs.join(' - ') : `عدد الآيات: ${verseCount}`}
                </div>
              );
            })()}
            <button
              className="action-icon"
              title="عدد الآيات"
              onClick={() => setActiveTooltip(activeTooltip === 'verses' ? null : 'verses')}
            >
              <span style={{ fontSize: '20px', fontWeight: 'bold' }}>
                {verseCount || '-'}
              </span>
            </button>
          </div>
        </>
      )}

      {viewMode !== 'shared-verses' && currentSurahPageCount >= 3 && (
        <div className="icon-wrapper">
          {activeTooltip === 'pages' && (
            <div className="surah-tooltip" style={{ textAlign: 'center' }}>
              عدد الصفحات: {currentSurahPageCount}
            </div>
          )}
          <button
            className="action-icon"
            title="عدد صفحات السورة"
            onClick={() => setActiveTooltip(activeTooltip === 'pages' ? null : 'pages')}
          >
            <span style={{ fontSize: '20px', fontWeight: 'bold' }}>
              {currentSurahPageCount}
            </span>
          </button>
        </div>
      )}
  
      {viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
        <button
          className="action-icon"
          title={isPlaying ? "إيقاف الصوت" : "تشغيل الصوت"}
          onClick={toggleAudio}
          style={{ backgroundColor: isPlaying ? 'var(--app-warn)' : '' }}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M8 5v14l11-7z"/>
            </svg>
          )}
        </button>
      )}
      {/* بإذن المشرف: الانتقال إلى قسم الحفظ بلا تسجيل خروج */}
      {canSwitchSection && !isSurahFivesMode && viewMode !== 'shared-verses' && viewMode !== 'surah-pages' && (
        <SectionSwitchIcon to="hifz" onClick={() => appSection.choose(SECTION.HIFZ)} />
      )}
    </div>
    )
    );
}
