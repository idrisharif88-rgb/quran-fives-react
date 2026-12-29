import { OfflineIcon } from './LibraryIcons';
import { useShelf } from './libraryShelf';

// {القسم}: «المكتبة» أو «ملازم السيد حسين»
const MESSAGES = {
  offline: ['القراءة والبحث يحتاجان إنترنت', 'باقي التطبيق يعمل كالمعتاد.'],
  signin: ['سجّل الدخول أوّلاً', 'من «المزامنة السحابية» في القائمة.'],
  pending: ['حسابك بانتظار الموافقة', 'يُفتح القسم بعد موافقة المشرف.'],
  locked: ['«{القسم}» غير مفتوح لحسابك', 'يفتحها المشرف من «إدارة المستخدمين».'],
  busy: ['بحثت كثيراً في وقت قصير', 'انتظر دقيقة ثم أعد المحاولة.'],
  unavailable: ['«{القسم}» غير متوفر الآن', 'حاول بعد قليل.'],
  error: ['تعذّر البحث', 'حاول مرة أخرى.'],
};

export default function LibraryStatus({ kind, onRetry }) {
  const shelf = useShelf();
  const [title, hint] = MESSAGES[kind] || MESSAGES.error;
  const canRetry = !['signin', 'pending', 'locked'].includes(kind);
  return (
    <div className="library-status">
      {kind === 'offline' && <OfflineIcon />}
      <b>{title.replace('{القسم}', shelf.title)}</b>
      <span>{hint}</span>
      {canRetry && <button type="button" className="library-retry" onClick={onRetry}>أعد المحاولة</button>}
    </div>
  );
}
