// سهم السابق / التالي بجانب بطاقة الآية، في كلّ أوضاع البطاقة.
// كان زرّين منسوخين في App.jsx (تقسيم App، 2026-12-21)؛ المنطق نفسه حرفياً.
// counts: عدد العناصر في كلّ وضع؛ indices وsetters: الموضع الحالي ومُغيّره لكلّ وضع.
export default function VerseNavArrow({ dir, viewMode, indices, setters, counts }) {
  const next = dir === 'next';
  const index = indices[viewMode];
  const set = setters[viewMode];
  const last = counts[viewMode] - 1;
  const disabled = index !== undefined && (next ? (viewMode === 'khmasiyat' ? index >= last : index === last) : index === 0);
  const onClick = () => {
    if (!set) return;
    set(prev => (next ? Math.min(last, prev + 1) : Math.max(0, prev - 1)));
  };
  return (
    <button onClick={onClick} className={`nav-arrow ${next ? 'next-arrow' : 'prev-arrow'}`} disabled={disabled} title={next ? 'التالي' : 'السابق'}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
      </svg>
    </button>
  );
}
