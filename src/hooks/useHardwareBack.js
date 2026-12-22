import { useEffect, useLayoutEffect } from 'react';
import useBrowserBack from './useBrowserBack';
import { goBack } from '../utils/backLayers';

/**
 * زرّ الرجوع في الهاتف (MainActivity تستدعي window.handleAndroidBack) وفي المتصفّح معاً.
 * backHandlerRef: يستدعيه أيضاً زرّ «العودة» داخل العدّاد.
 */
export default function useHardwareBack(backHandlerRef, ctx) {
  // بلا تبعيات عمداً: الضغطة ترى حالة آخر رسمة
  useLayoutEffect(() => { backHandlerRef.current = () => goBack(ctx); });
  useBrowserBack(backHandlerRef);

  useEffect(() => {
    window.handleAndroidBack = () => backHandlerRef.current();
    return () => { delete window.handleAndroidBack; };
  }, [backHandlerRef]);
}
