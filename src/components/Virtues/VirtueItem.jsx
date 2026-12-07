import { SURAH_METADATA } from '../../data/quranConstants';
import { sourceLabel, versesLabel } from '../../utils/surahVirtues';

/**
 * خاصية واحدة: (اسم السورة) والآيات فوق، ثم النصّ، ثم المصدر «ج١ · ص…» ليرجع إليه القارئ.
 * @param showSurah يُظهر اسم السورة (في نتائج البحث وعلى البطاقة)
 */
export default function VirtueItem({ row, showSurah = false }) {
  const tag = showSurah ? `${SURAH_METADATA[row.s - 1]?.name} · ${versesLabel(row)}` : versesLabel(row);
  return (
    <li className="virtue-item">
      <span className="virtue-tag">{tag}</span>
      <p className="virtue-text">{row.t}</p>
      <span className="virtue-src">{sourceLabel(row)}</span>
    </li>
  );
}
