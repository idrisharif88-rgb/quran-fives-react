import { Capacitor } from '@capacitor/core';
import { openWebUpdateSheet } from '../../utils/webUpdate';
import './WebUpdateSheet.css';

/** رابط «تحديث الموقع» في رئيسية الحفظ — في الموقع فقط (قسم الحفظ بلا قائمة «المزيد») */
export default function WebUpdateLink() {
  if (Capacitor.isNativePlatform()) return null;
  return (
    <button type="button" className="web-update-link" onClick={openWebUpdateSheet}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />
      </svg>
      تحديث الموقع
    </button>
  );
}
