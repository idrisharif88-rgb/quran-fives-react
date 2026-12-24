import MoreMenuItemContent from './MoreMenuItemContent';

/** قائمة صفوف: الإعدادات ونتائج البحث. isOn: حالة الخيار إن كان مفتاحاً، وإلا undefined */
export default function MoreRows({ options, labelOf, isOn, onPick }) {
  return (
    <div className="more-rows">
      {options.map((option) => (
        <button key={option} type="button" className="more-row" aria-pressed={isOn(option)} onClick={() => onPick(option)}>
          <MoreMenuItemContent option={option} label={labelOf(option)} />
          {isOn(option) && <span className="more-row-on" aria-hidden="true">✓</span>}
        </button>
      ))}
    </div>
  );
}
