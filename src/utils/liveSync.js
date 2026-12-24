import { fetchRemoteState } from './cloudSync';
import { getSyncBase, getSyncMeta, lastLocalEdit, setSyncBase, setSyncMeta, deviceDataIsForeign } from './syncMeta';
import { APP_STORAGE_KEY, readSyncedLocal, restoreSyncedLocal } from './persistence';
import { SNAPSHOT_FIELDS } from './appSnapshot';
import { deepEqual, mergeStates } from './syncMerge';

// ─── المزامنة الحيّة: جهاز مفتوح يأخذ ما كتبه جهاز آخر بلا إعادة تحميل ───
// المحتوى (المقروء، العدّادات، النجوم، الملاحظات…) يتحدّث في مكانه، وموضع القارئ على هذا الجهاز لا يتحرّك.

/** ما يخصّ شاشة هذا الجهاز وهو مفتوح: لا يغيّره جهاز آخر (يُؤخذ عند الفتح والعودة، autoSync.js) */
export const KEPT_FIELDS = [
  'currentIndex', 'viewMode', 'surahFivesIndex', 'sharedGroupIndex', 'stepSize', 'jumpInput', 'pageJumpInput',
  'activeNightCounterId', 'activeAyahTest', 'activePageStartsTest', 'currentPageIndex', 'currentPageEndIndex',
  'mushafPage', 'activeReciter', 'isNightMode',
];
export const LIVE_FIELDS = SNAPSHOT_FIELDS.filter((field) => !KEPT_FIELDS.includes(field));

const content = (state) => [...LIVE_FIELDS, 'localStores'].map((field) => state[field] ?? null);

/**
 * @returns { state, changed, push } state: ما يُكتب على الجهاز، changed: حقول المحتوى التي تغيّرت،
 * push: في هذا الجهاز محتوى لا تعرفه السحابة فيُرفع الناتج
 */
export function mergeLive(base, local, remote, newer) {
  const state = mergeStates(base, local, remote, newer);
  for (const field of KEPT_FIELDS) {
    if (local[field] === undefined) delete state[field];
    else state[field] = local[field];
  }
  return {
    state,
    changed: LIVE_FIELDS.filter((field) => !deepEqual(state[field] ?? null, local[field] ?? null)),
    push: !deepEqual(content(state), content(remote)),
  };
}

/**
 * يسأل الخادم عن جديد ويكتبه على الجهاز. readLocal تُقرأ بعد الردّ، فلا يضيع ما كُتب أثناء الطلب،
 * ولا await بعدها. يعيد null حين لا جديد أو لا أساس للدمج (يتولّاه فحص الفتح).
 */
export async function pullLive(readLocal) {
  if (!getSyncBase() || deviceDataIsForeign()) return null;
  const remote = await fetchRemoteState(getSyncMeta().updatedAt);
  if (!remote?.state || remote.updatedAt === getSyncMeta().updatedAt) return null;

  const snapshot = readLocal();
  if (!snapshot) return null;
  const local = { ...snapshot, localStores: readSyncedLocal() };
  const result = mergeLive(getSyncBase(), local, remote.state, lastLocalEdit() > remote.updatedAt ? 'local' : 'remote');
  localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(result.state));
  restoreSyncedLocal(result.state.localStores);
  setSyncMeta({ updatedAt: remote.updatedAt });
  setSyncBase(remote.state);
  return result;
}
