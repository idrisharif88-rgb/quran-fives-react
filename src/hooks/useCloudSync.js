import { useEffect, useRef, useState } from 'react';
import { pushLocal, forcePushLocal, fetchRemoteInfo, fetchMe } from '../utils/cloudSync';
import { reconcile, isEmptyDevice } from '../utils/autoSync';
import { SYNC_ENABLED } from '../utils/syncConfig';
import { clearSyncMeta } from '../utils/syncMeta';
import { saveAccountStatus } from '../utils/syncAccount';
import { logError } from '../utils/errorLog';
import { APP_STORAGE_KEY, loadStoredState, removeStoredState } from '../utils/persistence';
import { REOPEN_SYNC_PANEL_KEY } from './useSignOut';
import useSyncRecovery from './useSyncRecovery';
import useResumeSync from './useResumeSync';
import useLiveSync from './useLiveSync';
import { pullLive } from '../utils/liveSync';
import { applyLiveState } from '../utils/applyLiveState';

/**
 * مزامنة حالة التطبيق مع الخادم: الفحص والدمج، الرفع، قرار أوّل فتح، ولوحة المزامنة.
 * نُقل من App.jsx كما هو (الخطوة 8، 2026-12-22). تبقى في App: لقطة الحالة وأثر الرفع عند كل تغيير
 * (بعد هذا الخطّاف بالترتيب: اللقطة ثم الرفع)، والمراجع الثلاثة لأنّ الخروج (useSignOut) يقرؤها قبله.
 */
export default function useCloudSync({ account, auth, signOut, setAccountStatus, lastSnapshotRef, cloudSyncReadyRef, cloudPushBusyRef, liveSetters }) {
  const [syncFailed, setSyncFailed] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncCheckNonce, setSyncCheckNonce] = useState(0);   // يعيد فحص الفتح («تحقّق الآن»)
  const syncUnlocked = Boolean(account);
  // «الدخول بحساب آخر» يعيد التحميل بعد مسح الجهاز، ثم تُفتح اللوحة على نموذج الدخول
  const [isSyncPanelOpen, setIsSyncPanelOpen] = useState(() => {
    try {
      const reopen = sessionStorage.getItem(REOPEN_SYNC_PANEL_KEY) === '1';
      sessionStorage.removeItem(REOPEN_SYNC_PANEL_KEY);
      return reopen;
    } catch { return false; }
  });
  // المزامنة اليدوية بخطوتين: تأكيد قبل التنفيذ، ونتيجة صريحة بعده
  // «زامن الآن» في لوحة المزامنة: نتيجة آخر ضغطة { ok, text }
  const [syncNowResult, setSyncNowResult] = useState(null);
  const [remoteSyncInfo, setRemoteSyncInfo] = useState(null);       // معلومات الخادم للعرض
  // قرار المزامنة عند الفتح: يُعرض عند اختلاف نسخة السحابة، ولا شيء يُطبَّق قبله
  const [startupSyncChoice, setStartupSyncChoice] = useState(null); // { remoteUpdatedAt, localUpdatedAt }
  const [startupSyncBusy, setStartupSyncBusy] = useState(null);     // 'push' | 'pull' | null
  const [startupSyncError, setStartupSyncError] = useState('');
  const [syncDeferred, setSyncDeferred] = useState(false);          // «لاحقاً»: لا نعيد السؤال من أنفسنا
  const cloudPushSeqRef = useRef(0);
  const cloudPushPendingRef = useRef(null); // آخر لقطة وصلت أثناء الانشغال، تُرفع بعده
  const liveArrivedRef = useRef(false);     // اللقطة التالية وصلت من جهاز آخر: لا تُرفع (useAppSnapshot)

  // المزامنة التلقائية (autoSync.js): عند الفتح، وعند العودة إلى التطبيق، وبالسحب للتحديث.
  // تحدّث صلاحيات الحساب (fetchMe) ثم تدمج نسختي الجهاز والسحابة بلا سؤال. جهاز بلا محتوى
  // لا يرفع شيئاً؛ والسؤال الوحيد الباقي بيانات حساب آخر فوق سحابة فارغة (emptyCloud).
  // تعيد true حين تمّت المزامنة (لزرّ «زامن الآن»)
  const runSyncCheck = async (isCancelled = () => false) => {
    if (!SYNC_ENABLED || !syncUnlocked) return;
    // رفعة جارية: ننتظرها، فعمليّتان معاً تصطدمان بـ409
    for (let i = 0; i < 50 && cloudPushBusyRef.current; i++) await new Promise(r => setTimeout(r, 200));
    cloudPushBusyRef.current = true;
    setSyncDeferred(false);
    setIsSyncing(true);
    try {
      const me = await fetchMe();
      if (isCancelled()) return;
      setAccountStatus(me);
      saveAccountStatus(me);
      // بانتظار موافقة المشرف: لا مزامنة ولا علامة فشل — التطبيق يعمل محلياً
      if (!me.approved) {
        cloudSyncReadyRef.current = false;
        setSyncFailed(false);
        return;
      }
      const snapshot = lastSnapshotRef.current ?? loadStoredState(APP_STORAGE_KEY);
      const result = await reconcile(snapshot);
      if (result === 'reload') { window.location.reload(); return; }   // لا await بين الكتابة وإعادة التحميل
      if (isCancelled()) return;
      if (result === 'emptyCloud') { cloudSyncReadyRef.current = false; setStartupSyncChoice({ emptyCloud: true }); return; }
      cloudSyncReadyRef.current = true;
      setSyncFailed(false);
      return true;
    } catch (e) {
      if (isCancelled()) return;
      // الخادم رفض بيانات الدخول: نُخرج الحساب ليُطلب الدخول من جديد (401 وحده)
      if (e?.status === 401) { signOut(); return; }
      logError('sync', e, 'runSyncCheck');
      // فشل الفحص: لا رفع قبل أن يعرف الجهاز حالة الخادم، وإلا كتب نسخة قديمة فوق الأحدث
      cloudSyncReadyRef.current = false;
      setSyncFailed(true);
    } finally {
      cloudPushBusyRef.current = false;
      setIsSyncing(false);
      flushPending();
    }
  };

  // ما عُدّل أثناء فحصٍ يُرفع بعده، ولا ينتظر التعديل التالي
  const flushPending = () => {
    const pending = cloudPushPendingRef.current;
    cloudPushPendingRef.current = null;
    if (pending && cloudSyncReadyRef.current) runCloudPush(pending);
  };

  // المزامنة الحيّة (liveSync.js): ما كتبه جهاز آخر يظهر والتطبيق مفتوح، بلا إعادة تحميل ولا تغيير
  // موضع القارئ. تعيد false حين تعذّر السؤال (مهلة أطول)؛ العطل لا يُعلن هنا، فالرفع والفتح يعلنانه.
  const runLiveCheck = async () => {
    if (!cloudSyncReadyRef.current || cloudPushBusyRef.current) return true;
    cloudPushBusyRef.current = true;
    try {
      const result = await pullLive(() => lastSnapshotRef.current);
      if (result) {
        cloudPushPendingRef.current = null;   // دخل في الدمج
        liveArrivedRef.current = !result.push;
        applyLiveState(result, liveSetters);
        return 'merged';
      }
      return true;
    } catch {
      return false;
    } finally {
      cloudPushBusyRef.current = false;
      flushPending();
    }
  };
  useLiveSync(SYNC_ENABLED && syncUnlocked, runLiveCheck);

  useEffect(() => {
    // المزامنة لا تعمل إلا بعد دخول المستخدم بحسابه (syncUnlocked)
    if (!SYNC_ENABLED || !syncUnlocked) {
      cloudSyncReadyRef.current = false;
      setStartupSyncChoice(null);
      setSyncFailed(false);
      // خروج فعلي يمسح الحالة؛ نسخة بلا مزامنة (SYNC_ENABLED=false) تُبقي آخر حالة معروفة
      if (!syncUnlocked) { setAccountStatus(null); saveAccountStatus(null); }
      return;
    }
    let cancelled = false;
    runSyncCheck(() => cancelled);
    return () => { cancelled = true; };
  }, [syncUnlocked, syncCheckNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  // العودة إلى التطبيق من الخلفية: فحص جديد (ما كتبه جهاز آخر، وصلاحيات منحها المالك)
  useResumeSync(() => setSyncCheckNonce(n => n + 1));

  // ─── تنفيذ قرار المزامنة عند الفتح ───

  // «ابدأ حسابي فارغاً»: تُمسح بيانات الحساب السابق من هذا الجهاز وحده ثم يُعاد التحميل
  const handleStartupFresh = () => {
    removeStoredState(APP_STORAGE_KEY);
    clearSyncMeta();
    window.location.reload();
  };

  const handleStartupPush = async () => {
    if (startupSyncBusy) return;
    if (!lastSnapshotRef.current) {   // لا نرفع حالة فارغة فوق السحابة
      setStartupSyncError('لا توجد حالة جاهزة للرفع بعد — أعد المحاولة بعد لحظة');
      return;
    }
    setStartupSyncBusy('push');
    setStartupSyncError('');
    try {
      const updatedAt = await forcePushLocal(lastSnapshotRef.current);
      cloudSyncReadyRef.current = true;   // الجهاز والخادم متطابقان الآن
      setSyncFailed(false);
      setRemoteSyncInfo({ updatedAt, hasState: true, inSync: true });
      setStartupSyncChoice(null);
    } catch (e) {
      setStartupSyncError(e?.status === 401 ? 'بيانات الدخول غير مقبولة' : 'تعذّر الرفع — تحقّق من الاتصال');
    } finally {
      setStartupSyncBusy(null);
    }
  };

  // «لاحقاً»: نغلق النافذة ويبقى cloudSyncReadyRef معطّلاً، فلا يُرفع شيء ولا
  // يُكتب فوق شيء. المؤشّر يظهر متعثّراً وزرّه يعيد فتح القرار.
  const handleStartupLater = () => {
    setStartupSyncChoice(null);
    setStartupSyncError('');
    setSyncDeferred(true);
    setSyncFailed(true);
  };

  // رفع موحّد للسحابة مع حارس تسلسل: آخر عملية رفع فقط هي التي تتحكّم بحالة الواجهة،
  // فلا يكتب رفعٌ قديم فاشل فوق نجاح رفعٍ أحدث (يمنع رسالة «لم تتم» الكاذبة).
  const runCloudPush = (snapshot) => {
    if (!SYNC_ENABLED || !syncUnlocked || !snapshot) return;
    if (isEmptyDevice(snapshot)) return;   // جهاز بلا محتوى لم يزامن قط: لا يرفع شيئاً أبداً
    // رفعة واحدة في كل لحظة: التوازي على شبكة بطيئة كان يجعل الرفعة الثانية
    // تصطدم بـ409 من الأولى (أساسها صار قديماً) فتتعطّل المزامنة بلا سبب حقيقي
    if (cloudPushBusyRef.current) { cloudPushPendingRef.current = snapshot; return; }
    cloudPushBusyRef.current = true;
    const token = ++cloudPushSeqRef.current;
    setIsSyncing(true);
    let conflict = false;
    pushLocal(snapshot)
      .then(() => { if (token === cloudPushSeqRef.current) setSyncFailed(false); })
      .catch((e) => {
        // تعارض: جهاز آخر كتب بعدنا. يُدمج في مكانه بعد انتهاء هذه الرفعة، وإن تعذّر ففحص الفتح
        if (e?.status === 409) { cloudPushPendingRef.current = null; conflict = true; return; }
        if (e?.status !== 401 && e?.status !== 403) logError('sync', e, 'runCloudPush');
        if (e?.status === 401) signOut();   // الخادم رفض بيانات الدخول
        if (e?.status === 403) setSyncCheckNonce(n => n + 1);   // سُحبت الموافقة: أعد فحص الحالة
        if (token === cloudPushSeqRef.current) setSyncFailed(true);
        cloudPushPendingRef.current = null; // بعد الفشل لا نكرّر تلقائياً — المعالجة يدوية
      })
      .finally(() => {
        cloudPushBusyRef.current = false;
        if (token === cloudPushSeqRef.current) setIsSyncing(false);
        if (conflict) { runLiveCheck().then((done) => { if (done !== 'merged') setSyncCheckNonce(n => n + 1); }); return; }
        flushPending();   // ما تجمّع أثناء الانشغال، بأساس محدّث من الرفعة السابقة
      });
  };

  // إعادة المحاولة يدوياً: إن لم يكتمل الفحص الأوّلي (أو حدث تعارض) نفحص أوّلاً،
  // فلا يُرفع شيء قبل أن يعرف الجهاز حالة الخادم. وإن كانت السحابة مختلفة أعدنا
  // عرض القرار بدل السحب فوق الحالة المحلية.
  const handleSyncRetry = async () => {
    if (isSyncing || startupSyncBusy) return;
    await runSyncCheck();
  };

  // عاد الاتصال بعد فشل: تُزامن وحدها بلا ضغط على المثلّث
  useSyncRecovery(syncFailed && syncUnlocked && !syncDeferred && !startupSyncChoice, handleSyncRetry);

  // بعد الدخول تُغلق لوحة المزامنة ليظهر الترحيب (WelcomeToast) على الشاشة الرئيسية
  const wasSignedInRef = useRef(Boolean(account));
  useEffect(() => {
    if (account && !wasSignedInRef.current) setIsSyncPanelOpen(false);
    wasSignedInRef.current = Boolean(account);
  }, [account]);

  const resetSyncPanel = () => {
    setIsSyncPanelOpen(false);
    auth.cancelPending();
    setSyncNowResult(null);
  };

  // «زامن الآن»: المزامنة التلقائية نفسها (runSyncCheck) بضغطة، ثمّ حالة الخادم من جديد.
  // لا رفع ولا تنزيل يدويّان بعد اليوم: الدمج يحسم الاختلاف (autoSync.js).
  const handleSyncNow = async () => {
    if (isSyncing) return;
    setSyncNowResult(null);
    const ok = await runSyncCheck();
    setSyncNowResult(ok ? { ok: true, text: 'تمّت المزامنة ✓' } : { ok: false, text: 'تعذّرت المزامنة — تحقّق من الاتصال' });
    fetchRemoteInfo().then(setRemoteSyncInfo).catch(() => setRemoteSyncInfo({ error: true }));
  };

  // معلومات الخادم عند فتح اللوحة: متى آخر تحديث، وهل يطابق هذا الجهاز
  useEffect(() => {
    if (!isSyncPanelOpen || !SYNC_ENABLED || !syncUnlocked) return;
    let cancelled = false;
    setRemoteSyncInfo(null);
    fetchRemoteInfo()
      .then(info => { if (!cancelled) setRemoteSyncInfo(info); })
      .catch(() => { if (!cancelled) setRemoteSyncInfo({ error: true }); });
    return () => { cancelled = true; };
  }, [isSyncPanelOpen, syncUnlocked]);

  return {
    syncUnlocked, syncFailed, isSyncing, setSyncCheckNonce, isSyncPanelOpen, setIsSyncPanelOpen, resetSyncPanel,
    syncNowResult, remoteSyncInfo, startupSyncChoice, startupSyncBusy, startupSyncError,
    handleStartupFresh, handleStartupPush, handleStartupLater, handleSyncRetry, handleSyncNow, runSyncCheck, runCloudPush, liveArrivedRef,
  };
}
