import { useEffect } from 'react';

// شريط سفلي قصير: «تراجع» بعد الحذف، أو رسالة وحدها — يختفي بعد 5 ثوانٍ
export default function UndoBar({ text, onUndo, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 5000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="vr-undo" role="status" aria-live="polite">
      <span>{text}</span>
      {onUndo && <button type="button" onClick={onUndo}>تراجع</button>}
    </div>
  );
}
