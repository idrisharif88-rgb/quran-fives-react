import { useState } from 'react';
import { GOOGLE_ENABLED, linkedEmail, unlinkGoogle } from '../../utils/googleDrive';
import { backupNow, buildBackup, linkGoogle, restoreBackup, readRemoteBackup, lastBackupAt, DAY_MS } from '../../utils/googleBackup';
import { summarizeBackup } from '../../utils/backupSummary';
import useBackupSummary from '../../hooks/useBackupSummary';
import BackupSummary, { RestoreCompare } from './BackupSummary';
import './GoogleBackup.css';
import { SaveIcon, RestoreIcon, EyeIcon, UnlinkIcon } from './BackupIcons';

const when = (ts) => new Date(ts).toLocaleString('ar', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

const FAILURES = {
  401: 'انتهت صلاحية الربط — اضغط مرة أخرى',
  403: 'رفض جوجل الطلب — تحقّق من الصلاحية',
};
const failureText = (e) => FAILURES[e?.status] || (navigator.onLine === false ? 'لا اتصال بالإنترنت' : 'تعذّر الاتصال بجوجل');

/**
 * «نسخة في جوجل درايف»: ربط الحساب، نسخ الآن، استرجاع. يظهر لمن منحه المشرف الصلاحية.
 */
export default function GoogleBackup() {
  const [email, setEmail] = useState(linkedEmail);
  const [last, setLast] = useState(lastBackupAt);
  const [busy, setBusy] = useState(null);           // 'save' | 'restore' | null
  const [message, setMessage] = useState(null);     // { ok, text }
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [openedAt] = useState(() => Date.now());   // «مضى أكثر من يوم» يُقاس من فتح اللوحة
  const [progress, setProgress] = useState(null);   // { done, total } لرفع الملفّات أو تنزيلها
  const onProgress = (done, total) => setProgress(total ? { done, total } : null);
  const remote = useBackupSummary(email);
  const savedAt = Math.max(last, remote.savedAt || 0);

  if (!GOOGLE_ENABLED) return null;

  const run = async (kind, task) => {
    setBusy(kind);
    setMessage(null);
    try {
      await task();
    } catch (e) {
      setMessage({ ok: false, text: failureText(e) });
    }
    setBusy(null);
    setProgress(null);
  };

  const writeBackup = async () => {
    const { savedAt: at, failed } = await backupNow({ interactive: true, onProgress });
    setEmail(linkedEmail());
    setLast(at);
    remote.showSaved(buildBackup(at));
    setMessage(failed
      ? { ok: false, text: `حُفظت النسخة، وتعذّر رفع ${failed} من الملفّات — تُعاد في المرة التالية` }
      : { ok: true, text: 'حُفظت نسخة في جوجل درايف' });
  };

  // الربط لا يحفظ فوق نسخة موجودة. بلا نسخة بعد، وفي الهاتف بيانات: تُحفظ أوّل نسخة
  const link = () => run('save', async () => {
    await linkGoogle();
    setEmail(linkedEmail());
    const existing = await readRemoteBackup();
    if (existing.status === 'none' && !summarizeBackup(buildBackup()).isEmpty) await writeBackup();
  });

  // هاتف فارغ فوق نسخة فيها بيانات: يُسأل أوّلاً
  const save = () => run('save', async () => {
    if (summarizeBackup(buildBackup()).isEmpty) {
      const existing = await readRemoteBackup({ interactive: true });
      setEmail(linkedEmail());
      if (existing.backup && !summarizeBackup(existing.backup).isEmpty) {
        setConfirmOverwrite(true);
        return;
      }
    }
    await writeBackup();
  });

  const overwrite = () => run('save', async () => {
    setConfirmOverwrite(false);
    await writeBackup();
  });

  const askRestore = () => run('restore', async () => {
    const shown = remote.status === 'ready' ? remote : await remote.load({ interactive: true });
    setEmail(linkedEmail());
    if (shown.status === 'error') throw shown.error;
    if (shown.status !== 'ready') { setMessage({ ok: false, text: 'لا نسخة في جوجل درايف بعد' }); return; }
    setConfirmRestore(true);
  });

  const restore = () => run('restore', async () => {
    setConfirmRestore(false);
    if (await restoreBackup(onProgress)) window.location.reload();
  });

  const unlink = async () => {
    await unlinkGoogle();
    setEmail(null);
    setMessage(null);
  };

  const stale = email && openedAt - savedAt > DAY_MS;
  return (
    <div className="google-backup">
      <div className="google-backup-head">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M7.71 3.5 1.15 15l3.43 5.95L11.14 9.5 7.71 3.5zm1.71 0 6.57 11.4h6.86L16.28 3.5H9.42zM14.5 16.5H5.35l-1.92 3.36c.2.38.6.64 1.07.64h13.25l-3.25-4z" /></svg>
        <strong>نسخة في جوجل درايف</strong>
      </div>
      {email ? (
        <p className="google-backup-info">
          <bdi dir="ltr">{email}</bdi>
          <br />
          {savedAt ? `آخر نسخة: ${when(savedAt)}` : remote.status === 'loading' ? 'جارٍ قراءة نسختك…' : 'لم تُحفظ نسخة بعد'}
          {stale && <span className="google-backup-stale"> — مضى أكثر من يوم</span>}
        </p>
      ) : (
        <p className="google-backup-info">تُحفظ نسخة من بياناتك في جوجل درايف الخاص بك كل يوم، وتسترجعها متى شئت.</p>
      )}

      {remote.status === 'ready' && !confirmRestore && !confirmOverwrite && <BackupSummary summary={remote.summary} />}
      {remote.status === 'locked' && (
        <div className="google-backup-confirm">
          <p>لعرض ما في نسختك، يطلب جوجل التأكد من حسابك.</p>
          <div className="google-backup-icons">
            <button type="button" onClick={() => remote.load({ interactive: true })}><EyeIcon />اعرض</button>
          </div>
        </div>
      )}
      {remote.status === 'error' && <p className="google-backup-msg" role="status">تعذّرت قراءة نسختك: {failureText(remote.error)}</p>}

      {confirmOverwrite ? (
        <div className="google-backup-confirm">
          <p>هذا الهاتف فارغ، والحفظ يستبدل نسختك في جوجل درايف بنسخة فارغة. متابعة؟</p>
          <div className="google-backup-actions">
            <button type="button" className="google-backup-btn" onClick={() => setConfirmOverwrite(false)}>تراجع</button>
            <button type="button" className="google-backup-btn danger" onClick={overwrite}>استبدل النسخة</button>
          </div>
        </div>
      ) : confirmRestore ? (
        <div className="google-backup-confirm">
          <p>نسخة {when(remote.savedAt)} تحلّ محلّ بيانات هذا الهاتف:</p>
          <RestoreCompare device={summarizeBackup(buildBackup())} backup={remote.summary} />
          <div className="google-backup-actions">
            <button type="button" className="google-backup-btn danger" onClick={restore}>استرجع</button>
            <button type="button" className="google-backup-btn" onClick={() => setConfirmRestore(false)}>تراجع</button>
          </div>
        </div>
      ) : (
        email ? (
          // أيقونة وتحتها كلمة (اختيار المالك أ، 2026-12-14)؛ «فكّ الربط» ✕ أحمر
          <>
            <div className="google-backup-icons">
              <button type="button" onClick={save} disabled={busy !== null}><SaveIcon />احفظ</button>
              <button type="button" onClick={askRestore} disabled={busy !== null}><RestoreIcon />استرجع</button>
              <button type="button" className="is-danger" onClick={unlink} disabled={busy !== null}><UnlinkIcon />فكّ الربط</button>
            </div>
            {busy && <p className="google-backup-msg" role="status">{busy === 'save' ? 'جارٍ الحفظ…' : 'جارٍ الاسترجاع…'}{progress ? ` ${progress.done}/${progress.total}` : ''}</p>}
          </>
        ) : (
          <div className="google-backup-actions">
            <button type="button" className="google-backup-btn primary" onClick={link} disabled={busy !== null}>اربط حساب جوجل</button>
          </div>
        )
      )}
      {message && <p className={`google-backup-msg${message.ok ? ' ok' : ''}`} role="status">{message.text}</p>}
    </div>
  );
}
