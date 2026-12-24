import { ANSWER_LIST } from './answers';

/** أزرار الجواب الثلاثة لليلة واحدة. الضغط على المختار يمسحه */
export default function AnswerPicker({ value, onPick }) {
  return (
    <div className="np-answers">
      {ANSWER_LIST.map((a) => (
        <button
          key={a.value}
          type="button"
          className={`np-answer ${a.tone}`}
          aria-pressed={value === a.value}
          onClick={() => onPick(value === a.value ? null : a.value)}
        >
          <span aria-hidden="true">{a.mark}</span> {a.label}
        </button>
      ))}
    </div>
  );
}
