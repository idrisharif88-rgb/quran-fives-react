import { useEffect, useState } from 'react';
import useDevices from '../../hooks/useDevices';
import { addedOn, deviceLabel, lastUsed } from '../../utils/devicesView';
import PageHeader from '../MoreMenu/PageHeader';
import '../UpdatesNotebook/UpdatesNotebook.css';
import './DevicesScreen.css';

function DeviceCard({ device, asking, busy, onAsk, onCancel, onRemove }) {
  return (
    <li className={`device-card${device.current ? ' current' : ''}`}>
      <strong className="device-name"><bdi>{deviceLabel(device)}</bdi></strong>
      {device.current && <span className="device-badge">هذا الجهاز</span>}
      <span className="device-line">{lastUsed(device)}</span>
      <span className="device-line">{addedOn(device)}</span>
      {!device.current && !asking && (
        <button type="button" className="notebook-btn" onClick={onAsk}>إزالة</button>
      )}
      {asking && (
        <div className="device-confirm" role="group" aria-label="تأكيد الإزالة">
          <p>سيخرج هذا الجهاز من حسابك، ولا يعود إلا بكلمة السر ورمز من بريدك.</p>
          <button type="button" className="notebook-btn" onClick={onCancel} disabled={busy}>إلغاء</button>
          <button type="button" className="notebook-btn danger" onClick={onRemove} disabled={busy}>{busy ? 'جارٍ الإزالة…' : 'أزِل الجهاز'}</button>
        </div>
      )}
    </li>
  );
}

/**
 * «أجهزتي»: الأجهزة التي تفتح الحساب بلا رمز بريد، وإزالة ما ضاع منها وحده.
 * زرّ الرجوع يلغي سؤال الإزالة أوّلاً، ثم يغلق الصفحة.
 */
export default function DevicesScreen({ onClose, backRef }) {
  const { status, devices, supported, reload, remove, removing, failed } = useDevices();
  const [askingId, setAskingId] = useState(null);

  useEffect(() => {
    if (!backRef) return undefined;
    const back = () => (askingId ? setAskingId(null) : onClose());
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  }, [backRef, onClose, askingId]);

  const confirm = async (id) => { if (await remove(id)) setAskingId(null); };

  return (
    <div className="notebook-overlay" dir="rtl">
      <div className="notebook-card">
        <PageHeader title="أجهزتي" onBack={onClose} />
        {status === 'loading' && <p className="devices-note" role="status">جارٍ التحميل…</p>}
        {status === 'old' && <p className="devices-note">هذه الصفحة غير متاحة بعد. حاول لاحقاً.</p>}
        {status === 'error' && (
          <p className="devices-note" role="alert">
            تعذّر الوصول إلى الخادم. <button type="button" className="notebook-btn" onClick={reload}>أعد المحاولة</button>
          </p>
        )}
        {status === 'ok' && !supported && <p className="devices-note">حسابك بلا بريد إلكتروني، فلا أجهزة موثوقة له.</p>}
        {status === 'ok' && supported && (
          <>
            <p className="devices-note">هذه الأجهزة تدخل حسابك. أزِل ما ضاع أو ما لا تعرفه، ثم غيّر كلمة السر.</p>
            {failed && <p className="devices-note devices-failed" role="alert">تعذّرت الإزالة. تحقّق من الاتصال وأعد المحاولة.</p>}
            <ul className="devices-list">
              {devices.map((d) => (
                <DeviceCard
                  key={d.id}
                  device={d}
                  asking={askingId === d.id}
                  busy={removing === d.id}
                  onAsk={() => setAskingId(d.id)}
                  onCancel={() => setAskingId(null)}
                  onRemove={() => confirm(d.id)}
                />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
