import leopard from '../assets/skins/thumb-leopard.webp';
import panda from '../assets/skins/thumb-panda.webp';
import giraffe from '../assets/skins/thumb-giraffe.webp';

// ألوان التطبيق المتاحة. اللون مستقلّ تماماً عن الوضع الليلي: لكلّ لون تشكيلة نهارية وأخرى ليلية.
// تعريف ألوان كلّ تشكيلة في src/styles/themes.css (الأخضر في appBase.css).

// swatch: دائرة الاختيار، لون واحد في الوضعين. tick: علامة ✓ فوقها. pageBg: خلفية النهار خلف الحاوية،
// تُضبط على <html> وعلى meta[theme-color] (شريط النظام في أندرويد) وتطابق --app-bg.
export const ACCENTS = [
  { id: 'green', name: 'أخضر', swatch: '#006400', tick: '#ffffff', pageBg: '#f4f6f8' },
  { id: 'yellow', name: 'ذهبي', swatch: 'linear-gradient(135deg, #f3dd8a 0%, #d4af37 45%, #b8860b 100%)', tick: '#1a1400', pageBg: '#f8f6f0' },
  { id: 'orange', name: 'برتقالي', swatch: '#c2410c', tick: '#ffffff', pageBg: '#f8f5f2' },
  { id: 'blue', name: 'أزرق', swatch: '#1d4ed8', tick: '#ffffff', pageBg: '#f3f6fb' },
  { id: 'teal', name: 'فيروزي', swatch: '#0f766e', tick: '#ffffff', pageBg: '#f1f7f7' },
  { id: 'purple', name: 'بنفسجي', swatch: '#7e22ce', tick: '#ffffff', pageBg: '#f7f5fb' },
  { id: 'pink', name: 'وردي', swatch: '#be185d', tick: '#ffffff', pageBg: '#fbf5f8' },
  { id: 'graphite', name: 'رمادي', swatch: '#475569', tick: '#ffffff', pageBg: '#f5f6f7' },
];

// «جلد الحيوان»: صورة فرو خلف التطبيق كلّه وألوان منها (src/styles/skins.css). تُختار مكان اللون.
export const SKINS = [
  { id: 'leopard', name: 'نمر مرقّط', swatch: `url("${leopard}") center / cover`, tick: '#ffffff', pageBg: '#ecd6aa' },
  { id: 'panda', name: 'باندا', swatch: `url("${panda}") center / cover`, tick: '#ffffff', pageBg: '#ecdac5' },
  { id: 'giraffe', name: 'زرافة', swatch: `url("${giraffe}") center / cover`, tick: '#ffffff', pageBg: '#dfd3c0' },
];

export const DEFAULT_ACCENT_THEME = 'green';
export const ACCENT_THEME_LABEL = 'لون التطبيق';

const NIGHT_PAGE_BG = '#0c1116';
const find = (id) => [...ACCENTS, ...SKINS].find((accent) => accent.id === id);

export const isValidAccentTheme = (id) => Boolean(find(id));
export const isSkin = (id) => SKINS.some((skin) => skin.id === id);
export const accentOf = (id) => find(id) ?? find(DEFAULT_ACCENT_THEME);
export const getPageBg = (isNightMode, accentTheme) => (isNightMode ? NIGHT_PAGE_BG : accentOf(accentTheme).pageBg);
