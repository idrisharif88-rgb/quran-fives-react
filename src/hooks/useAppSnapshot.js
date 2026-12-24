import { useEffect } from 'react';
import { APP_STORAGE_KEY, readSyncedLocal, saveStoredState } from '../utils/persistence';
import { SNAPSHOT_FIELDS, buildAppSnapshot } from '../utils/appSnapshot';
import { SYNC_ENABLED } from '../utils/syncConfig';
import { getSyncBase, lastLocalEdit, noteLocalEdit, setSyncBase } from '../utils/syncMeta';

/**
 * يحفظ حالة التطبيق على الجهاز عند كل تغيير، ثم يرفعها فوراً إن كانت المزامنة جاهزة
 * (cloudPushBusyRef في useCloudSync يجمع التغييرات المتتابعة في رفعة واحدة).
 * يُستدعى بعد useCloudSync، ليسبق فحصُ الفتح أوّلَ لقطة.
 */
export default function useAppSnapshot(state, { localSyncTick, lastSnapshotRef, cloudSyncReadyRef, runCloudPush, liveArrivedRef }) {
  useEffect(() => {
    const snapshot = buildAppSnapshot(state, readSyncedLocal());
    saveStoredState(APP_STORAGE_KEY, snapshot);
    // وصل من جهاز آخر (المزامنة الحيّة) وهو على الخادم: يُحفظ ولا يُرفع، وإلا تبادل جهازان الرفع بلا نهاية
    if (liveArrivedRef.current) {
      liveArrivedRef.current = false;
      lastSnapshotRef.current = snapshot;
      return;
    }
    if (lastSnapshotRef.current) noteLocalEdit();
    // اللقطة الأولى تحميلٌ لا تعديل: إن لم يُعدَّل شيء منذ آخر مزامنة صارت هي الأساس، فما يضيفه
    // التحميل من قيم افتراضية لا يُعدّ تغييراً يُرفع (وإلا تبادل جهازان الرفع وإعادة التحميل بلا نهاية)
    else if (!lastLocalEdit() && getSyncBase()) setSyncBase(snapshot);
    lastSnapshotRef.current = snapshot;

    if (SYNC_ENABLED && cloudSyncReadyRef.current) runCloudPush(snapshot);
  }, [...SNAPSHOT_FIELDS.map((field) => state[field]), localSyncTick]); // eslint-disable-line react-hooks/exhaustive-deps
}
