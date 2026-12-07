import { useEffect, useMemo, useState } from 'react';
import { SURAH_METADATA } from '../../data/quranConstants';
import useSurahVirtues from '../../hooks/useSurahVirtues';
import { filterVirtues, surahCounts, VIRTUE_FILTERS } from '../../utils/surahVirtues';
import VirtueItem from './VirtueItem';
import VirtuesReference from './VirtuesReference';
import './Virtues.css';
import './VirtuesPage.css';

const BACK = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
);
const CLEAR = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
);

/**
 * «خواص السور» (قائمة «المزيد»، بصلاحية virtues): بحث، وتصفية، وقائمة السور بعدد خواصها،
 * ثم صفحة السورة. الرجوع: من السورة إلى القائمة، ومن البحث إلى القائمة، ثم يُغلق.
 */
export default function VirtuesPage({ onClose, backRef }) {
  const rows = useSurahVirtues(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [surah, setSurah] = useState(null);

  const shown = useMemo(() => (rows ? filterVirtues(rows, { filter, query }) : []), [rows, filter, query]);
  const searching = query.trim() !== '';
  const surahRows = surah ? shown.filter((r) => r.s === surah) : [];

  const back = surah ? () => setSurah(null) : searching ? () => setQuery('') : onClose;
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const title = surah ? `سورة ${SURAH_METADATA[surah - 1]?.name}` : 'خواص السور';

  return (
    <div className="virtues-page" role="dialog" aria-modal="true" aria-label={title} dir="rtl">
      <header className="virtues-bar">
        <button type="button" className="virtues-icon-btn" onClick={back} aria-label="رجوع">{BACK}</button>
        <h2 className="virtues-title">{title}</h2>
      </header>

      {!surah && (
        <div className="virtues-tools">
          <label className="virtues-search">
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث: العين، الرزق، السفر…" enterKeyHint="search" />
            {searching && <button type="button" className="virtues-icon-btn" onClick={() => setQuery('')} aria-label="مسح البحث">{CLEAR}</button>}
          </label>
          <div className="virtues-chips" role="radiogroup" aria-label="النوع">
            {VIRTUE_FILTERS.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} className={`virtues-chip ${filter === f.id ? 'is-on' : ''}`} onClick={() => setFilter(f.id)}>{f.label}</button>
            ))}
          </div>
        </div>
      )}

      <div className="virtues-scroll">
        {!rows && <p className="virtues-empty">…</p>}
        {rows && surah && <ul className="virtue-list">{surahRows.map((row, i) => <VirtueItem key={i} row={row} />)}</ul>}
        {rows && !surah && searching && (
          shown.length
            ? <ul className="virtue-list">{shown.map((row, i) => <VirtueItem key={i} row={row} showSurah />)}</ul>
            : <p className="virtues-empty">لا نتائج</p>
        )}
        {rows && !surah && !searching && (
          <ul className="virtues-surahs">
            {surahCounts(shown).map(({ s, count }) => (
              <li key={s}>
                <button type="button" className="virtues-surah" onClick={() => setSurah(s)}>
                  <span className="virtues-num">{s}</span>
                  <span className="virtues-name">{SURAH_METADATA[s - 1]?.name}</span>
                  <span className="virtues-count">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {rows && <VirtuesReference />}
      </div>
    </div>
  );
}
