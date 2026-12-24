import { useCallback, useEffect, useRef, useState } from 'react';
import { putKhitma } from '../utils/cloudSync';
import { SYNC_ENABLED } from '../utils/syncConfig';
import { deepEqual } from '../utils/syncMerge';
import { clearKhitmaCache, mergeKhitma, readKhitmaCache, syncKhitma, writeKhitmaCache } from '../utils/khitmaSync';
import useSyncRecovery from './useSyncRecovery';
import useLiveSync from './useLiveSync';

const LIVE_MS = 60 * 1000;
const PUSH_DELAY_MS = 1500;   // تجميع التعديلات المتتابعة في رفعة واحدة

// عطل شبكة أو خادم يُصلحه الوقت، بخلاف رفض الدخول (401) والموافقة (403)
const isTransient = (e) => !e?.status || e.status >= 500;

/**
 * سجلّ الختمات الخاص بالحساب: يُفتح من نسخة الجهاز فوراً ثم يُدمج مع الخادم (khitmaSync.js).
 * لا رفع قبل سحب ناجح، ولا يُنسى تعديل حتى يؤكّده الخادم.
 */
export default function useKhitmaRecord({ account, signOut, isKhatmaListOpen }) {
  const [khatmaList, setKhatmaList] = useState([]);
  const [khitmaUnlocked, setKhitmaUnlocked] = useState(false);
  const [khitmaAuthError, setKhitmaAuthError] = useState('');
  const [khitmaLoading, setKhitmaLoading] = useState(false);
  const [needsRetry, setNeedsRetry] = useState(false);   // سحب أو رفع تعذّر: يُعاد حين يجيب الخادم
  const credsRef = useRef(null);
  const listRef = useRef(khatmaList);
  const baseRef = useRef([]);           // آخر سجلّ أكّده الخادم
  const updatedAtRef = useRef(0);       // طابعه (أساس الرفع)
  const verifiedRef = useRef(false);    // هل تمّ سحب ناجح؟ لا رفع قبله
  // طلب واحد في كل لحظة: رفعة فوق رفعة لم يصل ردّها كانت ستعيد ختمة حُذفت للتوّ
  const queueRef = useRef(Promise.resolve());
  const enqueue = useCallback((job) => (queueRef.current = queueRef.current.then(job, job)), []);

  const loadKhitmaWithCreds = useCallback((creds, { silent = false } = {}) => {
    if (!silent) setKhitmaLoading(true);
    setKhitmaAuthError('');
    credsRef.current = creds;
    return enqueue(async () => {
      const sent = listRef.current;
      try {
        const { list, updatedAt } = await syncKhitma(creds, baseRef.current, sent);
        if (credsRef.current !== creds) return false;   // خرج أو تبدّل الحساب أثناء الطلب
        // ما عدّله المستخدم أثناء الطلب يبقى فوق الناتج، ويرفعه أثر القائمة أدناه
        const next = mergeKhitma(sent, listRef.current, list);
        baseRef.current = list;
        updatedAtRef.current = updatedAt;
        verifiedRef.current = true;
        listRef.current = next;
        writeKhitmaCache(next, list);
        setKhatmaList(next);
        setKhitmaUnlocked(true);
        setNeedsRetry(false);
        return true;
      } catch (e) {
        if (credsRef.current !== creds) return false;
        // بيانات الدخول تُمسح عند رفض الخادم لها وحده (401)، لا عند انقطاع الشبكة
        if (e?.status === 401) signOut();
        setNeedsRetry(isTransient(e));
        if (!silent) setKhitmaAuthError(e?.status === 401 ? 'بيانات الدخول غير صحيحة' : e?.status === 403 ? 'حسابك بانتظار موافقة المشرف' : 'تعذّر الاتصال بالخادم');
        return false;
      } finally {
        if (!silent) setKhitmaLoading(false);
      }
    });
  }, [signOut, enqueue]);

  // دخول واحد يكفي: يُفتح القفل من نسخة الجهاز بلا شبكة، ثم يُحدَّث بصمت. وعند الخروج
  // يُغلق وتُمسح النسخة حتى لا يراها الحساب التالي على هذا الجهاز.
  useEffect(() => {
    verifiedRef.current = false;
    updatedAtRef.current = 0;
    const cached = account ? readKhitmaCache() : null;
    baseRef.current = cached?.base ?? [];
    listRef.current = cached?.list ?? [];
    setNeedsRetry(false);
    setKhitmaUnlocked(Boolean(cached));
    setKhatmaList(prev => (cached || prev.length ? listRef.current : prev));
    if (!account) {
      credsRef.current = null;
      clearKhitmaCache();
      return;
    }
    loadKhitmaWithCreds(account, { silent: true });
  }, [account]); // eslint-disable-line react-hooks/exhaustive-deps

  // فتح قسم الختمات دون قفل مفتوح: محاولة تحميل بالحساب المحفوظ (شبكة عادت)
  useEffect(() => {
    if (!isKhatmaListOpen || khitmaUnlocked || !account) return;
    loadKhitmaWithCreds(account);
  }, [isKhatmaListOpen, khitmaUnlocked, account, loadKhitmaWithCreds]);

  // كل تغيير يُحفظ على الجهاز فوراً، ثم يُرفع إن اختلف عمّا أكّده الخادم
  useEffect(() => {
    if (!khitmaUnlocked || !credsRef.current) return;
    listRef.current = khatmaList;
    writeKhitmaCache(khatmaList, baseRef.current);
    // قبل أوّل سحب ناجح لا يُرفع شيء: السحب نفسه يدمج التعديل ويرفعه
    if (!verifiedRef.current || deepEqual(khatmaList, baseRef.current)) return;
    const creds = credsRef.current;
    const push = async () => {
      const list = listRef.current;
      if (credsRef.current !== creds || deepEqual(list, baseRef.current)) return;
      try {
        const { updatedAt } = await putKhitma(creds, list, updatedAtRef.current);
        if (credsRef.current !== creds) return;
        updatedAtRef.current = updatedAt;
        baseRef.current = list;
        writeKhitmaCache(listRef.current, list);
      } catch (e) {
        if (credsRef.current !== creds) return;
        // جهاز آخر كتب بعد سحبنا: يُدمج التعديلان
        if (e?.status === 409) loadKhitmaWithCreds(creds, { silent: true });
        else setNeedsRetry(isTransient(e));
      }
    };
    const t = setTimeout(() => enqueue(push), PUSH_DELAY_MS);
    return () => clearTimeout(t);
  }, [khatmaList, khitmaUnlocked, loadKhitmaWithCreds, enqueue]);

  useSyncRecovery(SYNC_ENABLED && needsRetry && Boolean(account), () => loadKhitmaWithCreds(account, { silent: true }));

  // ختمة سُجّلت على جهاز آخر تظهر والتطبيق مفتوح
  useLiveSync(SYNC_ENABLED && khitmaUnlocked && !needsRetry && Boolean(account), () => loadKhitmaWithCreds(account, { silent: true }), LIVE_MS);

  return { khatmaList, setKhatmaList, khitmaUnlocked, khitmaAuthError, khitmaLoading, loadKhitmaWithCreds };
}
