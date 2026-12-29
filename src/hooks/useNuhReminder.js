import { useEffect } from 'react';
import { LOCAL_SYNC_EVENT } from '../utils/persistence';
import { NUH_CHANNELS } from '../utils/nuh';
import { createNuhScheduler } from '../utils/nuhSchedule';
import { canAlert, createAlertChannel, setAlerts } from '../utils/phoneAlerts';

/**
 * يجدول تذكير الليلة ومنبّهها الاحتياطيّ على الهاتف: عند الفتح، والعلامة، والمزامنة، وتغيير الوقت.
 * علامة «قرأت» تلغي ما بقي من الليلة. بلا إذن (أو بعد الخروج) تُلغى كلّها.
 */
export default function useNuhReminder(enabled) {
  useEffect(() => {
    if (!canAlert()) return undefined;
    if (!enabled) { setAlerts('nuh', []); return undefined; }
    Object.values(NUH_CHANNELS).forEach(createAlertChannel);
    const run = createNuhScheduler();
    const later = () => run();
    run();
    window.addEventListener(LOCAL_SYNC_EVENT, later);
    return () => { window.removeEventListener(LOCAL_SYNC_EVENT, later); };
  }, [enabled]);
}
