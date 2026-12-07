import { VIRTUES_SOURCES } from '../../constants/virtuesSource';
import { arabicDigits } from '../../utils/surahVirtues';

/** قائمة المراجع بأسلوب APA 7: المؤلف. (السنة). العنوان مائلاً (الأدوار). الناشر. */
export default function VirtuesReference() {
  return (
    <section className="virtues-ref" aria-label="المراجع">
      <h3>المراجع</h3>
      {VIRTUES_SOURCES.map((S) => (
        <p key={S.year}>
          {S.authorFull}. ({arabicDigits(S.year)}). <cite>{S.title}</cite> ({arabicDigits(S.roles)}). {S.publisher}.
        </p>
      ))}
    </section>
  );
}
