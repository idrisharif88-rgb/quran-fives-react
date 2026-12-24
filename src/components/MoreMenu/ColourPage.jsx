import { ACCENTS, ACCENT_THEME_LABEL, SKINS } from '../../constants/themes';
import { APPEARANCES } from '../../utils/appearance';
import PageHeader from './PageHeader';
import './ColourPage.css';

const TICK = (
  <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.6 4.6L19 7.5" /></svg>
);

/** «لون التطبيق» في الإعدادات: اللون والمظهر، والعيّنة فوقهما والتطبيق كلّه يتغيّران فوراً */
export default function ColourPage({ accentTheme, setAccentTheme, appearance, setAppearance, onClose }) {
  const choice = ({ id, name, swatch, tick }) => (
    <button key={id} type="button" aria-pressed={accentTheme === id} onClick={() => setAccentTheme(id)}>
      <span style={{ background: swatch, color: tick }}>{accentTheme === id && TICK}</span>
      {name}
    </button>
  );

  return (
    <div className="more-page is-over" role="dialog" aria-modal="true" aria-label={ACCENT_THEME_LABEL} dir="rtl">
      <PageHeader title={ACCENT_THEME_LABEL} onBack={onClose} />
      <div className="more-scroll">
        <div className="colour-sample" aria-hidden="true">
          <p>إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ</p>
          <span className="colour-ring">62</span>
          <span className="colour-button">آخر آية</span>
        </div>

        <div className="colour-grid">{ACCENTS.map(choice)}</div>

        <h3>جلد الحيوان</h3>
        <div className="colour-grid colour-skins">{SKINS.map(choice)}</div>

        <h3>المظهر</h3>
        <div className="colour-modes">
          {APPEARANCES.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={appearance === id} onClick={() => setAppearance(id)}>{name}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
