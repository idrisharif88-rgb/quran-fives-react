// ألوان شاشة البداية (يختارها المستخدم من «المزيد» ← «شاشة البداية»). الأخضر هو الافتراضي.
// base: اللون المصمت الذي ترسمه نافذة أندرويد وindex.html قبل الصفحة، فلا قفزة عند التسليم.
export const SPLASH_THEMES = [
  {
    id: 'green', name: 'أخضر التطبيق', base: '#0e5340',
    sky: 'radial-gradient(circle at 50% 42%, #13704f, #0e5340 55%, #08352a 100%)',
    lines: ['#fbbf24', '#3ee08a', '#ffffff'], star: ['#0f9d58', '#fbbf24'], book: '#fbbf24', gem: '#fbbf24',
  },
  {
    id: 'night', name: 'سماء الليل', base: '#0a1030',
    sky: 'radial-gradient(circle at 50% 42%, #1d2c5e, #0a1030 70%)',
    lines: ['#cfd8ff', '#7cc4ff', '#ffffff'], star: ['#3b4f9a', '#7cc4ff'], book: '#ffffff', gem: '#7cc4ff',
  },
  {
    id: 'dawn', name: 'فجر وردي', base: '#2a1036',
    sky: 'linear-gradient(180deg, #2a1036 0%, #6b2353 55%, #c45a6e 100%)',
    lines: ['#f6d8a8', '#ff8fab', '#ffffff'], star: ['#f6d8a8', '#ff8fab'], book: '#fff6ea', gem: '#ffd6a5',
  },
  {
    id: 'tile', name: 'فيروزي', base: '#06343a',
    sky: 'radial-gradient(circle at 50% 42%, #0f6b73, #06343a 75%)',
    lines: ['#ff7f6b', '#ffe8c7', '#9ff3ea'], star: ['#13a3a8', '#9ff3ea'], book: '#fff4e2', gem: '#ff7f6b',
  },
  {
    id: 'ink', name: 'حبر ملكي', base: '#0c0618',
    sky: 'radial-gradient(circle at 50% 42%, #2b1450, #0c0618 75%)',
    lines: ['#b794ff', '#f5c542', '#ffffff'], star: ['#6d3fd1', '#f5c542'], book: '#f5c542', gem: '#ffffff',
  },
];

export const DEFAULT_SPLASH_THEME = 'green';

export const splashThemeById = (id) =>
  SPLASH_THEMES.find((t) => t.id === id) || SPLASH_THEMES.find((t) => t.id === DEFAULT_SPLASH_THEME);

// تلاوة الحصري (مجوّد) للإسراء 106 — مضمّنة في التطبيق، تعمل بلا إنترنت
export const SPLASH_RECITATION = '/audio/isra-106-husary-mujawwad.mp3';
