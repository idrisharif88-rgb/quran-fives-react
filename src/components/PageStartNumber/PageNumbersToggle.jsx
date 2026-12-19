// عين بجانب سهم الرجوع في «بدايات الصفحات»: إظهار أرقام الآيات دائماً، أو إخفاؤها حتى اللمس
export default function PageNumbersToggle({ on, onToggle }) {
  const label = on ? 'أخفِ أرقام الآيات' : 'أظهر أرقام الآيات دائماً';
  return (
    <button type="button" className="action-icon" title={label} aria-label={label} aria-pressed={on} onClick={onToggle}>
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
        <circle cx="12" cy="12" r="3" />
        {!on && <path d="M4 20 20 4" />}
      </svg>
    </button>
  );
}
