import { useCallback, useState, useSyncExternalStore } from 'react';
import {
  checkWebUpdate, clearWebCache, getWebUpdateSheet, subscribeWebUpdateSheet, closeWebUpdateSheet,
} from '../utils/webUpdate';

/**
 * حالة نافذة «تحديث الموقع» (WebUpdateSheet).
 * status: '' | 'checking' | 'updating' | 'latest' | 'offline' | 'unavailable' | 'confirm' | 'clearing'
 */
export default function useWebUpdateSheet() {
  const open = useSyncExternalStore(subscribeWebUpdateSheet, getWebUpdateSheet);
  const [status, setStatus] = useState('');

  const close = useCallback(() => {
    closeWebUpdateSheet();
    setStatus('');
  }, []);

  const check = useCallback(async () => {
    setStatus('checking');
    setStatus(await checkWebUpdate());
  }, []);

  const askClear = useCallback(() => setStatus('confirm'), []);
  const cancelClear = useCallback(() => setStatus(''), []);
  const clear = useCallback(() => {
    setStatus('clearing');
    clearWebCache();
  }, []);

  return { open, status, close, check, askClear, cancelClear, clear };
}
