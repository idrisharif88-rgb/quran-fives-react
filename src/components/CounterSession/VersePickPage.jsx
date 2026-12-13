import { bySurah } from '../../utils/pageVerses';

const BACK = <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>;

// الصفحة كاملة: كل آية بنصّها ورقمها، والضغط يختارها. الرجوع يعيد إلى الورقة.
export default function VersePickPage({ title, page, verses, onPick, onBack }) {
  return (
    <div className="cs-page" role="dialog" aria-modal="true" aria-label={title} dir="rtl">
      <header className="cs-page-bar">
        <button type="button" className="cs-icon-btn" onClick={onBack} aria-label="رجوع">{BACK}</button>
        <div>
          <h2 className="cs-title">{title}</h2>
          <span className="cs-sub">صفحة {page} · اضغط الآية</span>
        </div>
      </header>
      <div className="cs-page-scroll">
        {bySurah(verses).map((g) => (
          <section key={g.surah}>
            <h3 className="cs-group-name">سورة {g.name}</h3>
            {g.verses.map((v) => (
              <button key={v.i} type="button" className={`cs-verse${v.read ? ' is-read' : ''}`} disabled={v.read} onClick={() => onPick(v)}>
                <span className="cs-verse-num">{v.a}</span>
                <span className="cs-verse-text">{v.t}</span>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
