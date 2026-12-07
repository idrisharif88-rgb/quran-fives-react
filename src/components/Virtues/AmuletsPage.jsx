import { useEffect, useMemo, useState } from 'react';
import { SURAH_METADATA } from '../../data/quranConstants';
import useAmulets from '../../hooks/useAmulets';
import { AMULET_FILTERS, filterAmulets, parseVerseRef, verseRefLabel } from '../../utils/amulets';
import { arabicDigits, sourceLabel } from '../../utils/surahVirtues';
import VirtuesReference from './VirtuesReference';
import './Virtues.css';
import './VirtuesPage.css';
import './AmuletsPage.css';

const BACK = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
);
const CLEAR = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
);

const surahName = (s) => SURAH_METADATA[s - 1]?.name ?? arabicDigits(s);

/**
 * «الأحراز والتعاويذ» (قائمة «المزيد»، بصلاحية virtues): بحث وتصفية، ثم صفحة الحرز
 * (الاستعمال · الطريقة · الآيات). لمس الآية يفتحها في الخماسيات. الرجوع: من الحرز إلى القائمة، ثم من البحث، ثم يُغلق.
 */
export default function AmuletsPage({ onClose, backRef, onJump }) {
  const rows = useAmulets();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);

  const shown = useMemo(() => (rows ? filterAmulets(rows, { filter, query }) : []), [rows, filter, query]);
  const searching = query.trim() !== '';

  const back = open ? () => setOpen(null) : searching ? () => setQuery('') : onClose;
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const title = open ? open.title : 'الأحراز والتعاويذ';

  return (
    <div className="virtues-page" role="dialog" aria-modal="true" aria-label={title} dir="rtl">
      <header className="virtues-bar">
        <button type="button" className="virtues-icon-btn" onClick={back} aria-label="رجوع">{BACK}</button>
        <h2 className="virtues-title amulet-title">{title}</h2>
      </header>

      {!open && (
        <div className="virtues-tools">
          <label className="virtues-search">
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث: العين، الرزق، الجن…" enterKeyHint="search" />
            {searching && <button type="button" className="virtues-icon-btn" onClick={() => setQuery('')} aria-label="مسح البحث">{CLEAR}</button>}
          </label>
          <div className="virtues-chips" role="radiogroup" aria-label="التصنيف">
            {AMULET_FILTERS.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} className={`virtues-chip ${filter === f.id ? 'is-on' : ''}`} onClick={() => setFilter(f.id)}>{f.label}</button>
            ))}
          </div>
        </div>
      )}

      <div className="virtues-scroll">
        {!rows && <p className="virtues-empty">…</p>}
        {rows && !open && (
          shown.length ? (
            <ul className="amulet-list">
              {shown.map((row, i) => (
                <li key={i}>
                  <button type="button" className="amulet-row" onClick={() => setOpen(row)}>
                    <span className="amulet-row-title">{row.title}</span>
                    <span className="amulet-row-use">{row.use}</span>
                    <span className="virtue-src">{sourceLabel(row)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="virtues-empty">لا نتائج</p>
        )}
        {open && (
          <article className="amulet-detail">
            <h3>الاستعمال</h3>
            <p>{open.use}</p>
            <h3>الطريقة</h3>
            <p>{open.how}</p>
            {open.verses?.length > 0 && (
              <>
                <h3>الآيات</h3>
                <div className="amulet-verses">
                  {open.verses.map((ref) => {
                    const { s, a } = parseVerseRef(ref);
                    return (
                      <button key={ref} type="button" className="virtues-chip" onClick={() => onJump?.(s, a ?? 1)}>
                        {verseRefLabel(ref, surahName(s))}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <span className="virtue-src">{sourceLabel(open)}</span>
          </article>
        )}
        {rows && <VirtuesReference />}
      </div>
    </div>
  );
}
