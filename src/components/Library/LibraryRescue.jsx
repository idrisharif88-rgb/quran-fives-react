/** بحث بلا نتائج: «هل تقصد؟» لخطأ في الكتابة، أو «اعرض الأقرب» لسؤال لا تجمع كلماتِه صفحة. لا يُغيَّر البحث إلا بضغطة */
export default function LibraryRescue({ hint, onSuggest, onNearest }) {
  if (hint?.suggest) {
    return <div className="library-rescue"><button type="button" onClick={() => onSuggest(hint.suggest)}>هل تقصد: {hint.suggest}؟</button></div>;
  }
  if (hint?.nearest) {
    return <div className="library-rescue"><p>لا صفحة فيها كلّ الكلمات</p><button type="button" onClick={onNearest}>اعرض الأقرب</button></div>;
  }
  return null;
}
