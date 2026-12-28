import { useCallback, useEffect, useState } from 'react';
import { fetchDevices, removeDevice } from '../utils/cloudSync';

/** أجهزة الحساب الموثوقة من الخادم. status: loading | ok | error | old (خادم بلا هذا المسار) */
export default function useDevices() {
  const [state, setState] = useState({ status: 'loading', devices: [], supported: true });
  const [removing, setRemoving] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading' }));
    try {
      const res = await fetchDevices();
      setState({ status: 'ok', devices: res.devices || [], supported: res.supported !== false });
    } catch (e) {
      setState((s) => ({ ...s, status: e?.status === 404 ? 'old' : 'error' }));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  /** يعيد true إن أُزيل. 404: أُزيل من جهاز آخر، فالنتيجة واحدة */
  const remove = useCallback(async (id) => {
    setRemoving(id);
    setFailed(false);
    try {
      await removeDevice(id).catch((e) => { if (e?.status !== 404) throw e; });
      setState((s) => ({ ...s, devices: s.devices.filter((d) => d.id !== id) }));
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setRemoving(null);
    }
  }, []);

  return { ...state, reload: load, remove, removing, failed };
}
