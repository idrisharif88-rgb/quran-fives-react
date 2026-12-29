import { placeLabel } from '../../utils/libraryText';
import { agoText, progressOf } from '../../utils/libraryPlaces';
import './LibraryContinue.css';
import { useShelf } from './libraryShelf';

// «تابع القراءة» أعلى المكتبة (اختيار المالك 1 من المعاينة، 2026-12-21): بطاقة لكلّ كتاب مفتوح،
// الأحدث أولاً، بموضعه وتقدّمه. ✕ يُخرج الكتاب من الشريط فقط.
// places: كتب ما زالت في المكتبة ويراها الحساب (Library.jsx يصفّيها بقائمة الكتب)
export default function LibraryContinue({ places, onOpen, onForget }) {
  const { words } = useShelf();
  if (!places.length) return null;
  return (
    <section className="library-continue" aria-labelledby="library-continue-title">
      <h3 id="library-continue-title">تابع القراءة</h3>
      <div className="library-continue-strip">
        {places.map((p) => {
          const pct = progressOf(p);
          const where = [placeLabel(p, false, words), p.chapter].filter(Boolean).join(' · ');
          return (
            <div key={p.uri} className="library-continue-card">
              <button type="button" className="library-continue-open" onClick={() => onOpen(p)} aria-label={`تابع ${p.book}${where ? ` — ${where}` : ''}`}>
                <b>{p.book}</b>
                {where && <small>{where}</small>}
                {pct != null && <span className="library-continue-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>}
                <span className="library-continue-go">تابع ‹ <small>{agoText(p.at)}</small></span>
              </button>
              <button type="button" className="library-continue-x" onClick={() => onForget(p.uri)} aria-label={`أزل ${p.book} من «تابع القراءة»`}>✕</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
