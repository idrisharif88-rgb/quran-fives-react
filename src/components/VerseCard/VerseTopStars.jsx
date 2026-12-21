// النجوم أعلى بطاقة الآية: تمييز الخماسية وفتح قائمة المميَّزات.
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function VerseTopStars({
  viewMode,
  isPageStartsMode,
  isPageEndsMode,
  currentPageIndex,
  currentPageEndIndex,
  currentIndex,
  reviewAnchor,
  setReviewAnchor,
  setViewMode,
  starredPages,
  starredPageEnds,
  starredIndices,
  khmasiyatPageNumber,
  pageStartsData,
  pageEndsData,
  togglePageStar,
  togglePageEndStar,
  toggleStar,
}) {
  return (
    viewMode !== 'shared-verses' && viewMode !== 'night-counter' && viewMode !== 'surah-fives' && viewMode !== 'surah-pages' && <div className="top-stars-container inside-text-field">
      <button
        className="top-star-btn"
        title={isPageStartsMode ? "قائمة الصفحات للتثبيت" : isPageEndsMode ? "قائمة نهايات صفحات" : "قائمة الخماسيات للتثبيت"}
        onClick={() => {
          // تحديد الوضع والموضع الحاليين للقراءة
          const readMode = isPageStartsMode ? 'page-starts' : viewMode === 'page-ends' ? 'page-ends' : 'khmasiyat';
          const readIndex = readMode === 'page-starts' ? currentPageIndex : readMode === 'page-ends' ? currentPageEndIndex : currentIndex;
          // التقاط مرساة جديدة إن لم توجد مرساة أو كانت لقسم مختلف (يمنع بقاء مرساة قديمة من قسم آخر)
          if (!reviewAnchor || reviewAnchor.mode !== readMode) {
            setReviewAnchor({ mode: readMode, index: readIndex });
          }
          if (isPageStartsMode) setViewMode('page-starred');
          else if (viewMode === 'page-ends') setViewMode('page-ends-starred');
          else setViewMode('starred');
        }}
        style={{ color: 'var(--app-accent)' }}
      >
        <span style={{ fontSize: '26px', fontWeight: 'bold', paddingTop: '2px' }}>
          {isPageStartsMode ? starredPages.size : viewMode === 'page-ends' ? starredPageEnds.size : starredIndices.size}
        </span>
        <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
        </svg>
      </button>
      {viewMode === 'khmasiyat' && khmasiyatPageNumber && (
        <div className="khmasiyat-page-display">
          صفحة {khmasiyatPageNumber}
        </div>
      )}
      {isPageStartsMode && pageStartsData.length > 0 && (
        <div className="khmasiyat-page-display">
          صفحة {currentPageIndex + 1}
        </div>
      )}
      {viewMode === 'page-ends' && pageEndsData.length > 0 && (
        <div className="khmasiyat-page-display">
          صفحة {currentPageEndIndex + 1}
        </div>
      )}
      <button
        className="top-star-btn"
        title={isPageStartsMode ? "تثبيت الصفحة" : viewMode === 'page-ends' ? "تثبيت نهاية الصفحة" : "تثبيت الخماسية"}
        onClick={() => {
          if (isPageStartsMode) togglePageStar(currentPageIndex);
          else if (viewMode === 'page-ends') togglePageEndStar(currentPageEndIndex);
          else toggleStar(currentIndex);
        }}
        style={{ color: (
          isPageStartsMode ? starredPages.has(currentPageIndex) :
          viewMode === 'page-ends' ? starredPageEnds.has(currentPageEndIndex) :
          starredIndices.has(currentIndex)
        ) ? 'var(--app-warn)' : 'var(--app-accent)' }}
      >
        {(
          isPageStartsMode ? starredPages.has(currentPageIndex) :
          viewMode === 'page-ends' ? starredPageEnds.has(currentPageEndIndex) :
          starredIndices.has(currentIndex)
        ) ? (
          <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>
        )}
      </button>
    </div>
    );
}
