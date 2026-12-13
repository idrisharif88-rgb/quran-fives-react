import { useCallback, useEffect, useState } from 'react';
import { docText, estimateDocText, runDocText, saveDocText, deleteDocText, DOC_ERRORS } from '../../utils/docsApi';
import DocTextTools from './DocTextTools';
import ImportPrices from '../Library/AddBook/ImportPrices';
import { dollars, money, tokens } from '../Library/AddBook/importCost';

const POLL_MS = 1500;
const SHORT = 600;

/**
 * نصّ الوثيقة: Word وPDF بنصّ يُستخرجان وحدهما بعد الرفع؛ الصورة والمصوّر بـ «استخرج النصّ» ←
 * التقدير (Gemini، مفتاح الكتب) ← «وافق». startRef يعطي الصفحة زرّ «استخرج النصّ» في صفّ الأزرار.
 * النصّ الجاهز يُعدَّل أو يُحذف أو يُعاد استخراجه (DocTextTools، ملاحظة التجربة 8). canOcr: PDF أو صورة.
 */
export default function DocTextPanel({ id, startRef, onStatus, canOcr }) {
  const [t, setT] = useState(null);
  const [error, setError] = useState(null);
  const [prices, setPrices] = useState(null);
  const [open, setOpen] = useState(false);
  const onPrices = useCallback((p) => setPrices(p), []);

  const load = useCallback(() => docText(id).then((r) => { setT(r); onStatus?.(r.status); }, (e) => setError(e.code)), [id, onStatus]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!t || !['working', 'ocr'].includes(t.status)) return undefined;
    const timer = setTimeout(load, POLL_MS);
    return () => clearTimeout(timer);
  }, [t, load]);

  const estimate = useCallback(async () => {
    setError(null);
    try { setT({ ...(await estimateDocText(id)), text: '' }); } catch (e) { setError(e.code); }
  }, [id]);
  useEffect(() => {
    if (!startRef) return undefined;
    startRef.current = ['ocr-ready', 'error'].includes(t?.status) ? estimate : null;
    return () => { startRef.current = null; };
  }, [startRef, t, estimate]);

  const run = async () => {
    setError(null);
    try { setT({ ...(await runDocText(id)), text: '' }); } catch (e) { setError(e.code); }
  };

  const save = async (text) => {
    setError(null);
    try { setT(await saveDocText(id, text)); return true; } catch (e) { setError(e.code); return false; }
  };
  const remove = async () => {
    setError(null);
    try { const r = await deleteDocText(id); setT(r); onStatus?.(r.status); } catch (e) { setError(e.code); }
  };

  if (!t) return error ? <p className="addbook-warn">{DOC_ERRORS[error] || DOC_ERRORS.error}</p> : null;
  const est = t.estimate;
  let body = null;
  if (t.status === 'working') body = <p className="addbook-hint">يُستخرج النصّ…</p>;
  else if (t.status === 'none') body = <p className="addbook-hint">لا يُستخرج نصّ من هذا النوع.</p>;
  else if (t.status === 'ocr-ready') body = <p className="addbook-hint">صورة أو ملف مصوّر — «استخرج النصّ» يقرؤه Gemini بعد تقدير التكلفة، فيُبحث فيه ويقرؤه المساعد.</p>;
  else if (t.status === 'confirm' && est) {
    const low = dollars(est.input, est.output[0], prices || {});
    const high = dollars(est.input, est.output[1], prices || {});
    body = (
      <div className="addbook-step">
        <div className="addbook-box">
          <div className="addbook-row"><span>الصفحات</span><b>{est.pages}</b></div>
          <div className="addbook-row"><span>رموز الإدخال (من Google)</span><b>{tokens(est.input)}</b></div>
          <div className="addbook-row"><span>رموز الإخراج (تقدير)</span><b>{tokens(est.output[0])} – {tokens(est.output[1])}</b></div>
          <div className="addbook-row is-strong"><span>التكلفة المتوقّعة</span><b>{low == null ? 'اكتب السعر' : `${money(low)} – ${money(high)}`}</b></div>
        </div>
        <ImportPrices onPrices={onPrices} />
        {prices?.model && est.model && prices.model !== est.model
          ? <button type="button" className="library-apply" onClick={estimate}>غيّرت النموذج — أعد التقدير</button>
          : <button type="button" className="library-apply" onClick={run}>وافق واستخرج</button>}
      </div>
    );
  } else if (t.status === 'ocr') body = <div className="addbook-step"><p>يقرأ Gemini{t.pages > 1 ? `: ${t.done || 0} من ${t.pages}` : '…'}</p><div className="addbook-bar"><i className="is-busy" style={{ width: '35%' }} /></div></div>;
  else if (t.status === 'error') body = <p className="addbook-warn">{DOC_ERRORS[t.error] || DOC_ERRORS.ocr}</p>;
  else if (t.status === 'done') {
    const long = t.text.length > SHORT;
    body = (
      <>
        {t.method === 'ocr' && t.usage && <p className="addbook-hint">قرأه Gemini{t.model ? <> (<bdi dir="ltr">{t.model}</bdi>)</> : ''}: {tokens(t.usage.input)} / {tokens(t.usage.output)} رمز{t.cost != null ? ` · ${money(t.cost)}` : ''}{t.edited ? ' · عُدِّل يدوياً' : ''}</p>}
        {t.failed?.length > 0 && <p className="addbook-warn">لم تُقرأ الصفحات: {t.failed.join('، ')} — «أعد الاستخراج» أو عدّل النصّ.</p>}
        <div className="docs-text" dir="auto">{open || !long ? t.text : `${t.text.slice(0, SHORT)}…`}</div>
        {long && <button type="button" className="addbook-text" onClick={() => setOpen(!open)}>{open ? 'أقلّ' : 'اقرأ الكل'}</button>}
        <DocTextTools text={t.text} canRedo={canOcr} onSave={save} onDelete={remove} onRedo={estimate} />
      </>
    );
  }
  return (
    <section className="docs-panel">
      <h3>النصّ</h3>
      {body}
      {error && <p className="addbook-warn">{DOC_ERRORS[error] || DOC_ERRORS.error}</p>}
    </section>
  );
}
