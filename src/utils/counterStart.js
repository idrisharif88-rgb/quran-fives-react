// بداية العدّاد: الصفحة التي حُفظ عليها في «تعديل» (خطة 2026-12-14، البند 4).
// «−» لا ينزل تحتها، و«تصفير» يعيد إليها. عدّاد قديم بلا بداية محفوظة يبقى على 0 كما كان.
export const counterStart = (counter) => (
  Number.isInteger(counter?.start) && counter.start > 0 ? counter.start : 0
);

// القيمة بعد «−»، أو null إن كان العدّاد على بدايته فلا شيء يُنقص
export function stepDownValue(counter) {
  const floor = counterStart(counter);
  const value = Number.isInteger(counter?.value) ? counter.value : 0;
  return value > floor ? value - 1 : null;
}
