import { useCallback, useEffect, useRef, useState } from 'react';
import { loadStoredState, saveStoredState, removeStoredState } from '../utils/persistence';
import { IMPORT_JOB_KEY, uploadBook, getJob, jobAction, cancelJob } from '../utils/libraryImportApi';

const POLL_MS = 1500;
const MOVING = new Set(['analyzing', 'ocr', 'building']);

/**
 * مهمّة «أضف كتاباً»: الرفع بتقدّم، ثم متابعة الخادم كل 1.5 ث ما دامت تتحرّك.
 * المهمّة تُحفظ على الجهاز: إغلاق المكتبة أثناء قراءة Gemini لا يضيّعها، وتعود عند الفتح.
 */
export default function useBookImport({ onDone } = {}) {
  const [job, setJob] = useState(null);
  const [progress, setProgress] = useState(null);   // 0..1 أثناء الرفع
  const [error, setError] = useState(null);
  const doneRef = useRef(onDone);
  const abortRef = useRef(null);   // الرفع الجاري: «إلغاء» يوقفه
  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  const track = useCallback((j) => {
    setJob(j);
    if (j?.step === 'done' || j?.step === 'cancelled') removeStoredState(IMPORT_JOB_KEY);
    else if (j?.id) saveStoredState(IMPORT_JOB_KEY, j.id);
    if (j?.step === 'done') doneRef.current?.(j);
  }, []);

  // مهمّة سابقة لم تنتهِ
  useEffect(() => {
    const id = loadStoredState(IMPORT_JOB_KEY);
    if (typeof id !== 'string') return;
    getJob(id).then(track, () => removeStoredState(IMPORT_JOB_KEY));
  }, [track]);

  useEffect(() => {
    if (!job || !MOVING.has(job.step)) return undefined;
    const t = setTimeout(() => getJob(job.id).then(track, (e) => {
      if (e.code === 'gone') { removeStoredState(IMPORT_JOB_KEY); setJob(null); setError('gone'); } else setJob({ ...job });
    }), POLL_MS);
    return () => clearTimeout(t);
  }, [job, track]);

  const start = async (file, meta) => {
    setError(null);
    setProgress(0);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      track(await uploadBook(file, meta, setProgress, ctrl.signal));
    } catch (e) {
      if (e.code !== 'cancelled') setError(e.code);
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  };
  const act = (action) => async () => {
    setError(null);
    try { track(await jobAction(job.id, action)); } catch (e) { setError(e.code); }
  };
  const cancel = async () => {
    abortRef.current?.abort();
    if (job) await cancelJob(job.id).catch(() => {});
    removeStoredState(IMPORT_JOB_KEY);
    setJob(null);
    setError(null);
  };
  const dismiss = () => { removeStoredState(IMPORT_JOB_KEY); setJob(null); setError(null); };

  return { job, progress, error, start, confirm: act('confirm'), readWithGemini: act('ocr'), accept: act('accept'), cancel, dismiss };
}
