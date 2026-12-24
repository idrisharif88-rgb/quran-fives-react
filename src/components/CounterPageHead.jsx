import { pageOpening, pageOpeningVerse } from '../utils/pageOpening';
import { PAGE_STARTS } from '../data/pageStarts';
import VerseGlobe from './VerseGlobe/VerseGlobe';
import './CounterPageHead.css';

// مطلع الصفحة الجارية فوق دائرة العدّاد: أول ثلاث كلمات منها، ثمّ رقم آيتها على نجمة ساكنة.
// الضغط عليه يفتح آية المطلع نفسها (onOpen = openPageStartFromCounter)، والرجوع يعيد إلى العدّاد بلا سؤال.
export default function CounterPageHead({ page, onOpen }) {
  const words = pageOpening(page);
  if (!words) return null;
  const start = PAGE_STARTS[page - 1];
  const content = <>{words} <VerseGlobe key={page} number={pageOpeningVerse(page)} /></>;
  if (!onOpen || !start) return <p className="counter-page-head" dir="rtl">{content}</p>;
  return (
    <button type="button" className="counter-page-head is-link" dir="rtl" onClick={() => onOpen(page)} aria-label="افتح آية مطلع الصفحة">
      {content}
    </button>
  );
}
