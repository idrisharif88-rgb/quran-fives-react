import PageHeader from './PageHeader';
import './FontPage.css';

const FAMILIES = [
  ["'Tajawal', sans-serif", 'تجوال'],
  ["'Amiri Quran', serif", 'أميري قرآني'],
  ["'Scheherazade New', serif", 'شهرزاد'],
  ["'Noto Naskh Arabic', serif", 'نوتو نسخ'],
  ["'Amiri', serif", 'أميري (عادي)'],
];
const WEIGHTS = [['normal', 'عادي'], ['bold', 'عريض']];
const COLORS = [
  ['#000000', 'أسود'], ['darkgreen', 'أخضر'], ['#d9534f', 'أحمر'], ['#007bff', 'أزرق'],
  ['#ffffff', 'أبيض'], ['#be185d', 'وردي'], ['#b45309', 'بنّي'],
];
const MIN = 16;
const MAX = 100;

/** «الخط» في الإعدادات: الحجم والنوع والسماكة واللون، والآية فوقها تتغيّر فوراً */
export default function FontPage({ fontSize, setFontSize, fontFamily, setFontFamily, fontWeight, setFontWeight, fontColor, setFontColor, onClose }) {
  return (
    <div className="more-page is-over" role="dialog" aria-modal="true" aria-label="الخط" dir="rtl">
      <PageHeader title="الخط" onBack={onClose} />
      <div className="more-scroll">
        <p className="font-sample">إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ</p>

        <h3>الحجم</h3>
        <div className="font-size">
          <button type="button" aria-label="أصغر" disabled={fontSize <= MIN} onClick={() => setFontSize((s) => Math.max(MIN, s - 2))}>−</button>
          <output>{fontSize}</output>
          <button type="button" aria-label="أكبر" disabled={fontSize >= MAX} onClick={() => setFontSize((s) => Math.min(MAX, s + 2))}>+</button>
        </div>

        <h3>النوع</h3>
        <div className="more-rows">
          {FAMILIES.map(([value, name]) => (
            <button key={value} type="button" className="more-row" style={{ fontFamily: value }} aria-pressed={fontFamily === value} onClick={() => setFontFamily(value)}>
              {name}
              {fontFamily === value && <span className="more-row-on" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>

        <h3>السماكة</h3>
        <div className="font-weights">
          {WEIGHTS.map(([value, name]) => (
            <button key={value} type="button" style={{ fontWeight: value }} aria-pressed={fontWeight === value} onClick={() => setFontWeight(value)}>{name}</button>
          ))}
        </div>

        <h3>اللون</h3>
        <div className="font-colors">
          {COLORS.map(([value, name]) => (
            <button key={value} type="button" aria-label={name} aria-pressed={fontColor === value} onClick={() => setFontColor(value)}>
              <span style={{ backgroundColor: value }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
