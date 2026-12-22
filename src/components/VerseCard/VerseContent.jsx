import { SURAH_METADATA } from '../../data/quranConstants';
import { SURAH_PAGE_COUNTS } from '../../data/surahPageCounts';
import CornerNav from '../../components/CornerNav';
import PageStartNumber from '../../components/PageStartNumber/PageStartNumber';
import TextDisplay from '../../components/TextDisplay';
import { cardKeyOf } from '../../hooks/useVerseNotes';

// محتوى البطاقة حسب الوضع: المتشابهة، صفحات السورة، خماسيات السور، أو الآيات (TextDisplay).
// نُقل من App.jsx كما هو (تقسيم App، 2026-12-21): الحالة في App وتصل هنا خصائص.
export default function VerseContent({
  SHARED_VERSE_GROUPS,
  SURAH_NAMES,
  SURAH_FIVES_ORDER,
  viewMode,
  fontColor,
  fontWeight,
  sharedGroupIndex,
  fontSize,
  surahFivesSurahNumber,
  surahFivesSurahName,
  clampedSurahFivesIndex,
  isPageStartsLoading,
  pageStartsError,
  isPageEndsLoading,
  pageEndsError,
  starredIndices,
  currentIndex,
  isKhRevealed,
  starredPages,
  currentPageIndex,
  isPageRevealed,
  starredPageEnds,
  currentPageEndIndex,
  isPageEndRevealed,
  currentVersesText,
  currentKhmasiyat,
  stepSize,
  handleSurahJump,
  handleStepChange,
  cornerNavBackRef,
  currentPageStartVerse,
  pageStartNumbers,
  setIsKhRevealed,
  setIsPageRevealed,
  setIsPageEndRevealed,
  flippedCardKey,
  setFlippedCardKey,
  verseNotes,
  saveVerseNote,
  mergeVerseNotes,
  noteEditorBackRef,
  canVirtues,
  verseStyle,
  canAgent,
  mainKeyboard,
  setIsAgentOpen,
}) {
  return viewMode === 'shared-verses' ? (
      <div className="verse-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: '48px', marginBottom: '20px' }}>
          {SHARED_VERSE_GROUPS[sharedGroupIndex]?.count ?? ''}
        </div>
        <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)`, lineHeight: '1.8' }}>
          {(SHARED_VERSE_GROUPS[sharedGroupIndex]?.surahs ?? []).map(s => `[${SURAH_NAMES[s - 1]}]`).join(' ، ')}
        </div>
      </div>
    ) : viewMode === 'surah-pages' ? (
      <div style={{ overflowY: 'auto', padding: '8px 4px', width: '100%' }} dir="rtl">
        {SURAH_METADATA
          .map((surah, i) => ({ surah, i }))
          .filter(({ i }) => SURAH_PAGE_COUNTS[i] >= 3)
          .map(({ surah, i }) => (
            <div
              key={surah.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '5px 14px',
                color: fontColor,
                fontWeight: fontWeight,
                fontSize: `calc(${fontSize}px * 0.78)`,
                borderBottom: '1px solid var(--app-muted)',
                lineHeight: '1.5',
              }}
            >
              <span>{surah.id}. {surah.name}</span>
              <span style={{ fontWeight: 'bold', minWidth: '40px', textAlign: 'left' }}>{SURAH_PAGE_COUNTS[i]}</span>
            </div>
          ))}
      </div>
    ) : viewMode === 'surah-fives' ? (
      <div className="verse-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: '54px', marginBottom: '12px' }}>
          {surahFivesSurahNumber}
        </div>
        <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.95)`, lineHeight: '1.8' }}>
          سورة {surahFivesSurahName}
        </div>
        <div style={{ marginTop: '12px', color: 'var(--app-muted)', fontWeight: 800, fontSize: '18px' }} dir="ltr">
          {clampedSurahFivesIndex + 1} / {SURAH_FIVES_ORDER.length}
        </div>
      </div>
    ) : viewMode === 'page-starts' && isPageStartsLoading ? (
      <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>جاري تحميل بيانات الصفحات...</div>
      </div>
    ) : viewMode === 'page-starts' && pageStartsError ? (
      <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ color: 'var(--app-danger)', fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>{pageStartsError}</div>
      </div>
    ) : viewMode === 'page-ends' && isPageEndsLoading ? (
      <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ color: fontColor, fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>جاري تحميل بيانات الصفحات...</div>
      </div>
    ) : viewMode === 'page-ends' && pageEndsError ? (
      <div className="verse-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ color: 'var(--app-danger)', fontWeight: fontWeight, fontSize: `calc(${fontSize}px * 0.85)` }}>{pageEndsError}</div>
      </div>
    ) : (() => {
      const showKhBlur = viewMode === 'khmasiyat'
        && starredIndices.has(currentIndex)
        && !isKhRevealed;
      const showPageBlur = viewMode === 'page-starts'
        && starredPages.has(currentPageIndex)
        && !isPageRevealed;
      const showPageEndBlur = viewMode === 'page-ends'
        && starredPageEnds.has(currentPageEndIndex)
        && !isPageEndRevealed;
      const cornerNumber = viewMode === 'khmasiyat'
        ? currentVersesText[0]?.a
        : undefined;
      // أدوات الزاوية (الانتقال لسورة + خطوة التنقّل) في وضع الخماسيات وحده،
      // ولا تظهر تحت الطمس كي لا تكشف السورة قبل الضغط على «كشف»
      const cornerAction = (viewMode === 'khmasiyat' && !showKhBlur) ? (
        <CornerNav
          surahNumber={currentKhmasiyat.surah}
          surahName={currentKhmasiyat.name}
          step={stepSize}
          onSelectSurah={handleSurahJump}
          onSelectStep={handleStepChange}
          backRef={cornerNavBackRef}
        />
      ) : undefined;
      const cardHead = (viewMode === 'page-starts' && currentPageStartVerse)
        ? <PageStartNumber key={currentPageIndex} surah={currentPageStartVerse.s} ayah={currentPageStartVerse.a} always={pageStartNumbers.always} />
        : undefined;
      const cardClass = (viewMode === 'page-starts' || viewMode === 'page-ends' || viewMode === 'khmasiyat') ? 'page-card-style' : '';
      if (showKhBlur || showPageBlur || showPageEndBlur) {
        return (
          <div className="kh-blur-wrapper">
            <TextDisplay verses={currentVersesText} cornerNumber={cornerNumber} cardClassName={cardClass} head={cardHead} />
            <div className="kh-blur-overlay">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor" style={{ color: 'var(--app-warn)' }}>
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
              </svg>
              <button
                className="kh-reveal-btn"
                onClick={() => {
                  if (showKhBlur) setIsKhRevealed(true);
                  else if (showPageBlur) setIsPageRevealed(true);
                  else setIsPageEndRevealed(true);
                }}
              >
                كشف
              </button>
            </div>
          </div>
        );
      }
      // قلب البطاقة لملاحظات الآيات — في أوضاع البطاقة فقط، ويعود الوجه عند التنقّل
      const cardKey = cardKeyOf(currentVersesText);
      const notesFlip = (cardClass && cardKey) ? {
        flipped: flippedCardKey === cardKey,
        onFlip: () => setFlippedCardKey(prev => (prev === cardKey ? null : cardKey)),
        notes: verseNotes,
        onSave: saveVerseNote,
        onImport: mergeVerseNotes,
        editorBackRef: noteEditorBackRef,
        virtues: canVirtues,
      } : undefined;
      return <TextDisplay verses={currentVersesText} cornerNumber={cornerNumber} cornerAction={cornerAction} cardClassName={cardClass} notesFlip={notesFlip} verseStyle={cardClass ? { style: verseStyle.style, onChange: verseStyle.setStyle } : undefined} shine={viewMode === 'khmasiyat'} head={cardHead} onAsk={canAgent ? () => { mainKeyboard.closeKeyboard(); setIsAgentOpen(true); } : undefined} />;
    })();
}
