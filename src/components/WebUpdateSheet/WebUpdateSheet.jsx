import { useEffect } from 'react';
import ModalDialog from '../ModalDialog';
import useWebUpdateSheet from '../../hooks/useWebUpdateSheet';
import './WebUpdateSheet.css';

const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';   // eslint-disable-line no-undef

const MESSAGES = {
  checking: { kind: 'wait', text: 'يبحث…', spin: true },
  updating: { kind: 'new', text: 'نسخة جديدة وُجدت — يُحدَّث الآن…' },
  latest: { kind: 'ok', text: '✓ عندك أحدث نسخة' },
  offline: { kind: 'new', text: 'لا اتصال بالإنترنت — حاول لاحقاً' },
  unavailable: { kind: 'new', text: 'التحديث غير متاح الآن — جرّب مسح ذاكرة الموقع' },
  clearing: { kind: 'wait', text: 'يمسح ويعيد التحميل…', spin: true },
};

/**
 * «تحديث الموقع» — للموقع فقط: بحث فوريّ عن نسخة جديدة، ومسح ملفات الموقع العالقة.
 * الحساب والبيانات لا تُمسح (webUpdate.js، clearWebCache).
 * @param backRef زرّ الرجوع يغلقها (أو يلغي سؤال المسح أوّلاً)
 */
export default function WebUpdateSheet({ backRef }) {
  const sheet = useWebUpdateSheet();
  const { open, status, close, cancelClear } = sheet;

  useEffect(() => {
    if (!open || !backRef) return undefined;
    backRef.current = status === 'confirm' ? cancelClear : close;
    return () => { backRef.current = null; };
  }, [open, status, backRef, close, cancelClear]);

  if (!open) return null;
  const busy = ['checking', 'updating', 'clearing'].includes(status);
  const message = MESSAGES[status];

  return (
    <ModalDialog title="تحديث الموقع" onClose={busy ? undefined : close} size="sm" dismissible={!busy}>
      <div className="web-update-sheet" dir="rtl">
        <p className="web-update-sheet__version">نسختك: <b>{VERSION}</b></p>
        {message && (
          <p className={`web-update-sheet__status web-update-sheet__status--${message.kind}`} role="status">
            {message.spin && <span className="web-update-sheet__spin" aria-hidden="true" />}
            {message.text}
          </p>
        )}
        {status === 'confirm' ? (
          <>
            <p className="web-update-sheet__status web-update-sheet__status--new">
              يُعاد تحميل الموقع كاملاً من الخادم. حسابك وبياناتك وصفحات المصحف والتلاوات المنزّلة تبقى.
            </p>
            <button type="button" className="web-update-sheet__btn" onClick={sheet.clear}>امسح وأعد التحميل</button>
            <button type="button" className="web-update-sheet__btn web-update-sheet__btn--ghost" onClick={cancelClear}>إلغاء</button>
          </>
        ) : (
          <>
            <button type="button" className="web-update-sheet__btn" onClick={sheet.check} disabled={busy}>
              ابحث عن نسخة جديدة
            </button>
            <button type="button" className="web-update-sheet__btn web-update-sheet__btn--ghost" onClick={sheet.askClear} disabled={busy}>
              امسح ذاكرة الموقع وأعد التحميل
            </button>
          </>
        )}
        <p className="web-update-sheet__note">بياناتك وحسابك لا يُمسحان.</p>
      </div>
    </ModalDialog>
  );
}
