import { useCallback, useLayoutEffect, useRef, useState } from 'react';

const TOP = { inSettings: false, text: '', scroll: 0 };

/**
 * طريق الرجوع إلى «المزيد»: ما فُتح منها يعود إليها حيث كان المستخدم (الإعدادات، البحث، موضع التمرير).
 * الشاشات تُغلق بطرق كثيرة (السهم، زرّ الرجوع، «تم»)، فلا يُطلب من كلٍّ منها أن تعرف طريقها:
 * يُراقَب إغلاق ما فُتح فقط. من ينتقل عمداً إلى مكان آخر (الرئيسية، آية) يستدعي leave().
 *
 * @param isOptionOpen (option) => bool — moreMenuOpenState.js
 * @param viewMode وضع القراءة: إن تبدّل إلى غير ما فُتح منه فقد ذهب المستخدم إلى مكان آخر
 * @param isAway () => bool — غادر الشاشة مؤقّتاً وسيعود إليها (آية فُتحت من العدّاد)
 */
export default function useMoreTrail({ isOptionOpen, viewMode, isAway, setOpen }) {
  const trail = useRef(null);   // { option, viewMode, seen }
  const [view, setView] = useState(TOP);

  // قبل الرسم، فلا تظهر الرئيسية لحظةً بين الشاشة و«المزيد». بلا تبعيات: كل رسمة قد تُغلق ما فُتح
  useLayoutEffect(() => {
    const t = trail.current;
    if (!t) return;
    if (isOptionOpen(t.option)) { t.seen = true; return; }
    if (!t.seen || isAway()) return;
    trail.current = null;
    if (viewMode === t.viewMode) setOpen(true);
  });

  return {
    view,
    /** من زرّ «المزيد»: من أوّل الصفحة */
    open: useCallback(() => { trail.current = null; setView(TOP); setOpen(true); }, [setOpen]),
    /** قبل فتح خيار: from = موضع المستخدم في الصفحة */
    follow: useCallback((option, from) => { trail.current = { option, viewMode, seen: false }; setView(from); }, [viewMode]),
    leave: useCallback(() => { trail.current = null; }, []),
  };
}
