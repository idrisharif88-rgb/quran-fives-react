// «المظهر»: تلقائي (يتبع الهاتف) أو نهاري أو ليلي. تفضيل مزامَن؛ ما يصل من جهاز آخر يظهر عند الفتح التالي.
import { loadStoredState, saveStoredState } from './persistence';

const KEY = 'quran-fives-appearance-v1';
export const APPEARANCES = [
  { id: 'auto', name: 'تلقائي' },
  { id: 'day', name: 'نهاري' },
  { id: 'night', name: 'ليلي' },
];

export function readAppearance() {
  const saved = loadStoredState(KEY);
  return APPEARANCES.some((a) => a.id === saved) ? saved : 'auto';
}

export const saveAppearance = (id) => saveStoredState(KEY, id);

export const nightFor = (appearance, phoneIsDark) => (appearance === 'auto' ? phoneIsDark : appearance === 'night');
