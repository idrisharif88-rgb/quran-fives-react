import { useEffect } from 'react';
import { loadStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import { NUH_CHANNELS, NUH_KEY, NUH_TIMES_KEY, normalizeNuh, normalizeTimes, nuhAlerts } from '../utils/nuh';
import { canAlert, createAlertChannel, setAlerts } from '../utils/phoneAlerts';
import { NUH_TIMES_EVENT } from './useNuh';

/**
 * يجدول تذكير الليلة ومنبّهها الاحتياطيّ على الهاتف: عند الفتح، والعلامة، والمزامنة، وتغيير الوقت.
 * علامة «قرأت» تلغي ما بقي من الليلة. بلا إذن (أو بعد الخروج) تُلغى كلّها.
 */
export default function useNuhReminder(enabled) {
  useEffect(() => {
    if (!canAlert()) return undefined;
    if (!enabled) { setAlerts('nuh', []); return undefined; }
    Object.values(NUH_CHANNELS).forEach(createAlertChannel);
    const run = () => setAlerts('nuh', nuhAlerts(normalizeNuh(loadStoredState(NUH_KEY)), normalizeTimes(loadStoredState(NUH_TIMES_KEY))));
    // الحفظ يسبق الحدث، لكنّ وقت التذكير يُكتب داخل setState: ننتظر دورة
    const later = () => setTimeout(run, 0);
    run();
    window.addEventListener(LOCAL_SYNC_EVENT, later);
    window.addEventListener(NUH_TIMES_EVENT, later);
    return () => { window.removeEventListener(LOCAL_SYNC_EVENT, later); window.removeEventListener(NUH_TIMES_EVENT, later); };
  }, [enabled]);
}
