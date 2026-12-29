import { QURAN_VERSES } from '../../data/quranVerses';
import { NUH_SURAH } from '../../utils/nuh';

const VERSES = QURAN_VERSES.filter((v) => v.s === NUH_SURAH);

/** نصّ السورة كاملاً، وزرّ «قرأت» (children) في آخره */
export default function NuhSurah({ children }) {
  return (
    <div className="nuh-scroll">
      <p className="nuh-basmala">{QURAN_VERSES[0].t}</p>
      <p className="nuh-text">{VERSES.map((v) => <span key={v.a}>{v.t} <em>﴿{v.a}﴾</em> </span>)}</p>
      {children}
    </div>
  );
}
