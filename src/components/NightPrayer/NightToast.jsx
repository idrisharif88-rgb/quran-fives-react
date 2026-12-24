import { useEffect } from 'react';

/** رسالة قصيرة أسفل الصفحة، مع «تراجع» إن وُجد. تختفي بعد 5 ثوانٍ */
export default function NightToast({ text, onUndo, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 5000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="np-toast" role="status">
      <span>{text}</span>
      {onUndo && <button type="button" onClick={onUndo}>تراجع</button>}
    </div>
  );
}
