// أكثر خيارات «المزيد» تُفتح فوقها وهي باقية تحتها، فالإغلاق يكشفها كما كانت.
// هذه الخمسة وحدها تُرسم في الصفحة الرئيسية نفسها: تُغلق «المزيد» لها، ثم يعيدها useMoreTrail.
// القيمة: أهو مفتوح؟ s: حالة App.
export const DRAWN_IN_HOME = {
  'العداد': (s) => s.viewMode === 'night-counter',
  'خماسيات - سور': (s) => s.viewMode === 'surah-fives',
  'السور المتشابهة في العدد': (s) => s.viewMode === 'shared-verses',
  'عجائب قرآنية': (s) => s.viewMode === 'quranic-wonders',
  'اختبار سور': (s) => Boolean(s.activeSurahNamesQuiz),
};
