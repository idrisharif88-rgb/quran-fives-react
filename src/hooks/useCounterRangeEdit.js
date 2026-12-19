import { useRef } from 'react';
import { counterRange } from '../utils/counterRange';
import { filledValue, rangeFields, rangeOf } from '../utils/counterRangeEdit';

// يصل «حدّد بالنطاق» بحقول تعديل العدّاد: initial لفتح المربّعين على المحفوظ، وfill يملأ الحقول،
// وfields ما يُحفظ مع «حفظ التعديلات». النطاق المملوء غير المحفوظ يخصّ عدّاده وحده.
export default function useCounterRangeEdit(counter, { setValue, setLimit, setName }) {
  const pickedRef = useRef(null);

  const fill = (range) => {
    const pages = counterRange(range.mode, range.from, range.to);
    pickedRef.current = { id: counter.id, range };
    setValue(String(filledValue(counter, pages)));
    setLimit(String(pages.end));
    setName(pages.name);
  };

  const fields = ({ value, limit }) => {
    const picked = pickedRef.current?.id === counter.id ? pickedRef.current.range : null;
    pickedRef.current = null;
    return rangeFields(counter, { value, limit, picked });
  };

  return { initial: rangeOf(counter), fill, fields };
}
