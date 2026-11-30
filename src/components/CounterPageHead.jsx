import { pageOpening, pageOpeningVerse } from '../utils/pageOpening';
import VerseGlobe from './VerseGlobe/VerseGlobe';
import './CounterPageHead.css';

// مطلع الصفحة الجارية فوق دائرة العدّاد: أول ثلاث كلمات منها، ثمّ رقم آيتها على أرضٍ تدور
export default function CounterPageHead({ page }) {
  const words = pageOpening(page);
  if (!words) return null;
  return (
    <p className="counter-page-head" dir="rtl">
      {words} <VerseGlobe key={page} number={pageOpeningVerse(page)} />
    </p>
  );
}
