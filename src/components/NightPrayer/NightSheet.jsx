import { nightDate } from '../../utils/nightCalendar';
import { nightName } from '../../utils/nightPrayer';
import AnswerPicker from './AnswerPicker';

/** تعديل ليلة ماضية */
export default function NightSheet({ night, value, onPick, onClose }) {
  const title = `${nightName(night)} · ${nightDate(night)}`;
  return (
    <div className="np-scrim" onClick={onClose}>
      <div className="np-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <AnswerPicker value={value} onPick={onPick} />
        <button type="button" className="np-link" onClick={onClose}>إغلاق</button>
      </div>
    </div>
  );
}
