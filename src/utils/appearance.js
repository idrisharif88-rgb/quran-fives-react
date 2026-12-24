// «المظهر»: تلقائي (يتبع الهاتف) أو نهاري أو ليلي. إعداد هذا الجهاز وحده: لا يُزامَن ولا يُمسح عند الخروج.
const KEY = 'quran-fives-appearance-v1';
export const APPEARANCES = [
  { id: 'auto', name: 'تلقائي' },
  { id: 'day', name: 'نهاري' },
  { id: 'night', name: 'ليلي' },
];

export function readAppearance() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return APPEARANCES.some((a) => a.id === saved) ? saved : 'auto';
  } catch { return 'auto'; }
}

export function saveAppearance(id) {
  try { localStorage.setItem(KEY, JSON.stringify(id)); } catch { /* يبقى لهذه الجلسة */ }
}

export const nightFor = (appearance, phoneIsDark) => (appearance === 'auto' ? phoneIsDark : appearance === 'night');
