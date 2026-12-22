import { useCallback, useEffect, useRef, useState } from 'react';
import { getKhitma, putKhitma } from '../utils/cloudSync';

const KHITMA_CACHE_KEY = 'quran-fives-khitma-cache-v1';

// نسخة محلية من السجلّ: تفتح القفل فوراً عند بدء التطبيق فيظهر عدّاد «ختماتي»
// وقائمة الختمات بلا انتظار الشبكة، ثمّ تُحدَّث من الخادم في الخلفية.
const readKhitmaCache = () => {
  try {
    const cached = JSON.parse(localStorage.getItem(KHITMA_CACHE_KEY));
    return Array.isArray(cached?.list) ? cached.list : null;
  } catch { return null; }
};

const writeKhitmaCache = (list) => {
  try { localStorage.setItem(KHITMA_CACHE_KEY, JSON.stringify({ list })); } catch { /* تجاهل */ }
};

/**
 * سجلّ الختمات الخاص بالحساب: يُفتح من النسخة المحلية فوراً ثم يُحدَّث من الخادم، ولا رفع قبل سحب ناجح.
 * نُقل من App.jsx كما هو (الخطوة 9، 2026-12-22).
 */
export default function useKhitmaRecord({ account, signOut, isKhatmaListOpen }) {
  // سجلّ الختمات خاص الآن: لا يُحفظ في الحالة المشتركة بل يُحمَّل من الخادم بعد الدخول
  const [khatmaList, setKhatmaList] = useState([]);
  // قفل الختمات: يُفتح بحساب المستخدم (useAccount) بعد تحميل سجلّه
  const [khitmaUnlocked, setKhitmaUnlocked] = useState(false);
  const [khitmaAuthError, setKhitmaAuthError] = useState('');
  const [khitmaLoading, setKhitmaLoading] = useState(false);
  const khitmaCredsRef = useRef(null);      // بيانات الدخول المعتمدة للجلسة
  const khitmaSyncReadyRef = useRef(false);  // لتفادي رفع القائمة فور تحميلها
  const khitmaBaseRef = useRef(0);           // طابع آخر نسخة سحبها الجهاز (أساس الرفع)
  const khitmaBaseVerifiedRef = useRef(false); // هل تمّ سحب ناجح؟ لا رفع قبله
  const khitmaPendingRef = useRef([]);       // تعديلات محلية بانتظار أوّل سحب ناجح

  // ─── قفل الختمات: تحميل/مزامنة قائمة الحساب من الخادم ───
  const loadKhitmaWithCreds = useCallback(async (creds, { silent = false } = {}) => {
    if (!silent) setKhitmaLoading(true);
    setKhitmaAuthError('');
    try {
      const { list, updatedAt } = await getKhitma(creds); // يرمي 401 إن كانت البيانات خاطئة
      khitmaCredsRef.current = creds;
      khitmaBaseRef.current = updatedAt;             // أساس الرفع = ما سحبناه للتو
      khitmaSyncReadyRef.current = false;            // أول setState تحميل لا رفع

      // دمج ما أُضيف على هذا الجهاز أثناء انقطاع الشبكة (لم يُرفع بعد) مع نسخة
      // الخادم بالاتحاد على المعرّف، فلا تضيع ختمة سُجّلت بلا اتّصال.
      const pending = khitmaPendingRef.current;
      const serverIds = new Set(list.map(k => k.id));
      const merged = pending.length
        ? [...list, ...pending.filter(k => !serverIds.has(k.id))].sort((a, b) => a.timestamp - b.timestamp)
        : list;
      khitmaPendingRef.current = [];
      const hadPending = merged.length !== list.length;

      khitmaBaseVerifiedRef.current = true;          // عرفنا حالة الخادم: الرفع مسموح
      setKhatmaList(merged);
      writeKhitmaCache(merged);
      setKhitmaUnlocked(true);
      if (hadPending) khitmaSyncReadyRef.current = true;   // ادفع المدموج للخادم فوراً
      return true;
    } catch (e) {
      const msg = String(e?.message || '');
      const isAuthFailure = msg.includes('401');
      const isPending = msg.includes('403');   // الحساب بانتظار موافقة المشرف
      // بيانات الدخول تُمسح عند رفض الخادم لها وحده. مسحها عند انقطاع الشبكة
      // كان يُخرِج المستخدم ويطلب الدخول من جديد في كل مرّة.
      // الخروج من الحساب يُغلق القفل ويمسح النسخة المحلية (انظر أثر account أدناه)
      if (isAuthFailure) signOut();
      if (!silent) setKhitmaAuthError(isAuthFailure ? 'بيانات الدخول غير صحيحة' : isPending ? 'حسابك بانتظار موافقة المشرف' : 'تعذّر الاتصال بالخادم');
      return false;
    } finally {
      if (!silent) setKhitmaLoading(false);
    }
  }, [signOut]);

  // دخول واحد يكفي: عند بدء التطبيق أو بعد الدخول، نفتح القفل فوراً من النسخة
  // المحلية إن وُجدت (بلا شبكة)، ثمّ نحدّث من الخادم بصمت. وعند الخروج من الحساب
  // يُغلق القفل وتُمسح النسخة المحلية حتى لا يراها الحساب التالي على هذا الجهاز.
  useEffect(() => {
    if (!account) {
      khitmaCredsRef.current = null;
      khitmaSyncReadyRef.current = false;
      khitmaBaseVerifiedRef.current = false;
      khitmaBaseRef.current = 0;
      khitmaPendingRef.current = [];
      try { localStorage.removeItem(KHITMA_CACHE_KEY); } catch { /* تجاهل */ }
      setKhitmaUnlocked(false);
      setKhatmaList(prev => (prev.length ? [] : prev));
      return;
    }
    khitmaCredsRef.current = account;
    const cached = readKhitmaCache();
    if (cached) {
      khitmaSyncReadyRef.current = false;
      setKhatmaList(cached);
      setKhitmaUnlocked(true);
    }
    loadKhitmaWithCreds(account, { silent: true });
  }, [account]); // eslint-disable-line react-hooks/exhaustive-deps

  // فتح قسم الختمات دون قفل مفتوح: محاولة تحميل أخيرة بالحساب المحفوظ (شبكة عادت)
  useEffect(() => {
    if (!isKhatmaListOpen || khitmaUnlocked || !account) return;
    loadKhitmaWithCreds(account);
  }, [isKhatmaListOpen, khitmaUnlocked, account, loadKhitmaWithCreds]);

  // رفع أي تغيير على القائمة للخادم (بعد التحميل الأولي) — تأخير بسيط لتجميع التعديلات
  useEffect(() => {
    if (!khitmaUnlocked || !khitmaCredsRef.current) return;
    if (!khitmaSyncReadyRef.current) { khitmaSyncReadyRef.current = true; return; }
    writeKhitmaCache(khatmaList);
    // قفل مفتوح من النسخة المحلية دون سحب ناجح: أساس الرفع (khitmaBaseRef) غير
    // موثوق، والكتابة به تُخاطر بمسح ما على الخادم. نحتفظ بالتعديل معلّقاً حتى
    // أوّل سحب ناجح ثمّ يُدمج ويُرفع هناك.
    if (!khitmaBaseVerifiedRef.current) {
      khitmaPendingRef.current = khatmaList;
      return;
    }
    const t = setTimeout(() => {
      const creds = khitmaCredsRef.current;
      putKhitma(creds, khatmaList, khitmaBaseRef.current)
        .then((r) => { khitmaBaseRef.current = r.updatedAt; })
        .catch(async (e) => {
          // تعارض: جهاز آخر عدّل السجلّ بعد سحبنا. الخادم رفض الكتابة فوقه،
          // فنعيد تحميل الأحدث بدل إبقاء الجهاز على نسخة مخالفة.
          if (e?.status !== 409) return; // فشل شبكة عابر: سيُعاد الرفع مع أي تعديل تالٍ
          try {
            const { list, updatedAt } = await getKhitma(creds);
            khitmaBaseRef.current = updatedAt;
            khitmaSyncReadyRef.current = false; // التحميل لا يُطلق رفعاً جديداً
            setKhatmaList(list);
            writeKhitmaCache(list);
          } catch { /* تجاهل: سيُعاد المحاولة عند فتح السجلّ لاحقاً */ }
        });
    }, 1500);
    return () => clearTimeout(t);
  }, [khatmaList, khitmaUnlocked]);

  return { khatmaList, setKhatmaList, khitmaUnlocked, khitmaAuthError, khitmaLoading, loadKhitmaWithCreds };
}
