import { SURAH_METADATA } from '../../data/quranConstants';
import { pageOfVerse } from '../../utils/versePage';
import './MissedVerses.css';

const surah = (v) => SURAH_METADATA[v.s - 1].name;

// آخر آية مسجّلة فوق أرقام سؤال البدء، و«أكمل من» يبدأ بعدها مباشرة
export default function LastRecordedRow({ last, next, onResume }) {
  return (
    <div className="mv-last">
      <div className="mv-last-text">
        <span>آخر ما سجّلتَ</span>
        <strong>{surah(last)} {last.a}</strong>
        <span>صفحة {pageOfVerse(last.s, last.a)}</span>
      </div>
      <button type="button" className="mv-resume" onClick={onResume}>
        أكمل من {next.s === last.s ? '' : `${surah(next)} `}{next.a}
      </button>
    </div>
  );
}
