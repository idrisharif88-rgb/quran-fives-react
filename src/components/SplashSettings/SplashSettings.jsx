import { useEffect } from 'react';
import ModalDialog from '../ModalDialog';
import { SPLASH_THEMES } from '../../constants/splashThemes';
import { BOOK_PATHS, GEM_PATH } from '../../splash/splashContent';
import { replaySplash } from '../../utils/splashPrefs';
import './SplashSettings.css';

/**
 * «شاشة البداية»: اختيار لونها (الضغط على لون يعرضه فوراً)، وتشغيل تلاوة الحصري فيها (مفعّل افتراضياً).
 * العرض فوق هذه النافذة: ⏭ أو الرجوع يعود إليها.
 * @param backRef يضع فيه الإغلاق لزرّ الرجوع
 */
export default function SplashSettings({ theme, recite, onTheme, onRecite, onClose, backRef }) {
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = onClose;
    return () => { if (backRef.current === onClose) backRef.current = null; };
  }, [backRef, onClose]);

  return (
    <ModalDialog title="شاشة البداية" onClose={onClose} size="md" className="splash-settings">
      <div className="splash-settings__grid" role="radiogroup" aria-label="لون شاشة البداية">
        {SPLASH_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={theme === t.id}
            className={`splash-settings__theme${theme === t.id ? ' is-on' : ''}`}
            onClick={() => onTheme(t.id)}
          >
            <span className="splash-settings__swatch" style={{ background: t.sky }} aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d={GEM_PATH} fill={t.gem} />
                <path d={BOOK_PATHS[0]} stroke={t.book} strokeWidth="4" strokeLinejoin="round" />
                <path d={BOOK_PATHS[1]} stroke={t.book} strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
            <span className="splash-settings__name">{t.name}</span>
          </button>
        ))}
      </div>

      <label className="splash-settings__recite">
        <span>
          <strong>تلاوة الحصري عند الفتح</strong>
          <small>الإسراء ١٠٦ — تبقى الشاشة حتى تنتهي، و⏭ يتخطّاها. لا صوت والهاتف صامت.</small>
        </span>
        <input type="checkbox" checked={recite} onChange={(e) => onRecite(e.target.checked)} />
      </label>

      <button type="button" className="splash-settings__preview" onClick={replaySplash}>
        شاهدها الآن
      </button>
    </ModalDialog>
  );
}
