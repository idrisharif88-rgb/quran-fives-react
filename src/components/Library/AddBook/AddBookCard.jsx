const PLUS = <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
const STEP_TEXT = { analyzing: 'يُحلَّل…', confirm: 'بانتظار موافقتك', ocr: 'يقرأ Gemini…', review: 'جاهز للمراجعة', building: 'يُضاف…', error: 'توقّف — افتح' };

// بطاقة «أضف كتاباً» في آخر رفّ «مؤلفات» (المالك وحده)؛ أثناء مهمّة تُظهر حالتها
export default function AddBookCard({ job, onClick }) {
  return (
    <button type="button" className="library-card addbook-card" onClick={onClick}>
      {PLUS}
      <b>{job ? job.meta?.title || 'كتاب' : 'أضف كتاباً'}</b>
      {job && <small>{STEP_TEXT[job.step] || ''}</small>}
    </button>
  );
}
