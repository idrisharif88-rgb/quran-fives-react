import { useEffect, useState } from 'react';
import { onPreference } from '../utils/preferences';

/** تفضيل محفوظ يتحدّث وحده حين يُحفظ أو يصل من جهاز آخر. load: دالّة ثابتة تقرؤه وتنقّيه */
export default function usePreference(key, load) {
  const [value, setValue] = useState(load);
  useEffect(() => onPreference(key, () => setValue(load())), [key, load]);
  return value;
}
