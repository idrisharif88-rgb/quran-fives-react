import './MoreMenu.css';

const BACK = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
);

/** رأس صفحات «المزيد»: سهم الرجوع والعنوان */
export default function PageHeader({ title, onBack }) {
  return (
    <header className="more-bar">
      <button type="button" className="more-back" onClick={onBack} aria-label="رجوع">{BACK}</button>
      <h2>{title}</h2>
    </header>
  );
}
