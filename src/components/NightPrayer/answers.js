import { ANSWERS } from '../../utils/nightPrayer';

// الأجوبة الثلاثة: العلامة مع اللون دائماً، فلا يُفهم الجواب من اللون وحده
export const ANSWER_LIST = [
  { value: ANSWERS.PRAYED, mark: '✓', label: 'صلّيتُ', tone: 'is-prayed' },
  { value: ANSWERS.QADA, mark: '↻', label: 'قضاء قبل الشروق', tone: 'is-qada' },
  { value: ANSWERS.MISSED, mark: '–', label: 'لم أصلِّ', tone: 'is-missed' },
];
export const answerOf = (value) => ANSWER_LIST.find((a) => a.value === value);

export const SHORT_DAYS = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
