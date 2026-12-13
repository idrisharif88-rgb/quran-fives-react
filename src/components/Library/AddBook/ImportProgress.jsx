import { useCallback, useState } from 'react';
import { IMPORT_ERRORS } from '../../../utils/libraryImportApi';
import ImportPrices from './ImportPrices';
import UploadBar from '../../UploadBar/UploadBar';
import { dollars, money, tokens } from './importCost';

// خطوات المهمّة بعد الرفع: تحليل ← (مصوّر: التقدير والموافقة ← القراءة) ← مراجعة أول النصّ ← إضافة
export default function ImportProgress({ s }) {
  const { job, progress } = s;
  const [prices, setPrices] = useState(null);
  const onPrices = useCallback((p) => setPrices(p), []);

  if (progress !== null) return <UploadBar title="يُرفع الملف…" value={progress} onCancel={s.cancel} />;
  if (!job) return null;
  const est = job.estimate;

  switch (job.step) {
    case 'analyzing':
      return <Step title="يُحلَّل الملف…" />;
    case 'confirm': {
      const low = est && dollars(est.input, est.output[0], prices || {});
      const high = est && dollars(est.input, est.output[1], prices || {});
      return (
        <div className="addbook-step">
          <h3>ملف مصوّر (OCR)</h3>
          <p>سيُرسل إلى Gemini ليقرأ نصّه — بمفتاح الكتب، فتظهر تكلفته وحدها في AI Studio.</p>
          <div className="addbook-box">
            <Row k="الصفحات" v={est.todo === est.pages ? est.pages : `${est.todo} من ${est.pages} (الباقي)`} />
            <Row k="رموز الإدخال (من Google)" v={tokens(est.input)} />
            <Row k="رموز الإخراج (تقدير)" v={`${tokens(est.output[0])} – ${tokens(est.output[1])}`} />
            <Row k="التكلفة المتوقّعة" v={low == null ? 'اكتب السعر أدناه' : `${money(low)} – ${money(high)}`} strong />
          </div>
          <ImportPrices onPrices={onPrices} />
          <Actions main="وافق وابدأ القراءة" onMain={s.confirm} onCancel={s.cancel} />
        </div>
      );
    }
    case 'ocr':
      return (
        <Step title={`يقرأ Gemini: ${job.done || 0} من ${job.pages} صفحة`} bar={(job.done || 0) / (job.pages || 1)}>
          <p className="addbook-hint">حتى الآن: {tokens(job.usage?.input)} / {tokens(job.usage?.output)} رمز{job.cost != null ? ` · ${money(job.cost)}` : ''}</p>
          <p className="addbook-hint">يمكنك الخروج — يكمل الخادم وحده.</p>
        </Step>
      );
    case 'review':
      return (
        <div className="addbook-step">
          <h3>راجع أول النصّ</h3>
          <p className="addbook-hint">{job.counts.chapters} باب · {job.counts.passages} مقطع{job.counts.pages ? ` · ${job.counts.pages} صفحة` : ''}</p>
          {job.method === 'ocr' && job.usage && (
            <p className="addbook-hint">صُرف: {tokens(job.usage.input)} / {tokens(job.usage.output)} رمز{job.cost != null ? ` · ${money(job.cost)}` : ''} — الرقم الدقيق في AI Studio</p>
          )}
          {job.failed?.length > 0 && <p className="addbook-warn">تعذّرت قراءة الصفحات: {job.failed.join('، ')}</p>}
          <div className="addbook-sample" dir="rtl">{job.sample}</div>
          {job.canOcr && <button type="button" className="addbook-secondary" onClick={s.readWithGemini}>النصّ غير سليم؟ اقرأه بـ Gemini</button>}
          <Actions main="أضف إلى المكتبة" onMain={s.accept} onCancel={s.cancel} />
        </div>
      );
    case 'building':
      return <Step title="يُضاف إلى المكتبة…" />;
    case 'error': {
      const canResume = job.method === 'ocr' && job.estimate;
      return (
        <div className="addbook-step">
          <p className="addbook-warn">{IMPORT_ERRORS[job.error] || IMPORT_ERRORS.error}</p>
          {canResume
            ? <Actions main="أكمل" onMain={s.confirm} onCancel={s.cancel} />
            : <Actions main="حسناً" onMain={s.cancel} />}
        </div>
      );
    }
    default:
      return null;
  }
}

function Step({ title, bar, children }) {
  return (
    <div className="addbook-step">
      <h3>{title}</h3>
      <div className="addbook-bar"><i style={{ width: bar == null ? '35%' : `${Math.round(bar * 100)}%` }} className={bar == null ? 'is-busy' : ''} /></div>
      {children}
    </div>
  );
}

const Row = ({ k, v, strong }) => <div className={`addbook-row${strong ? ' is-strong' : ''}`}><span>{k}</span><b>{v}</b></div>;

function Actions({ main, onMain, onCancel }) {
  return (
    <div className="addbook-actions">
      <button type="button" className="library-apply" onClick={onMain}>{main}</button>
      {onCancel && <button type="button" className="addbook-text" onClick={onCancel}>إلغاء</button>}
    </div>
  );
}
