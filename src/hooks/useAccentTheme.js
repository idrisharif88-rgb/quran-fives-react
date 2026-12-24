import { useState } from 'react';
import { DEFAULT_ACCENT_THEME, isValidAccentTheme } from '../constants/themes';

// حالة لون التطبيق (أخضر/ذهبي) مع التحقّق من القيمة المحفوظة.
// وضعه على الصفحة وأشرطة النظام في useAppTheme.
export default function useAccentTheme(persistedValue) {
  const [accentTheme, setAccentTheme] = useState(() => (
    isValidAccentTheme(persistedValue) ? persistedValue : DEFAULT_ACCENT_THEME
  ));

  return [accentTheme, setAccentTheme];
}
