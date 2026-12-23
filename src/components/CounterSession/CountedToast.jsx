import { useEffect, useRef } from 'react';
import { versesText } from '../../utils/missedVerses';
import './MissedVerses.css';

const SHOW_MS = 6000;

// «حُسبت N آية» مع «تراجع»، ويختفي وحده
export default function CountedToast({ count, onUndo, onHide }) {
  const hide = useRef(onHide);
  useEffect(() => { hide.current = onHide; });
  useEffect(() => {
    const id = setTimeout(() => hide.current(), SHOW_MS);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="mv-toast" role="status" dir="rtl">
      <span>✓ حُسبت {versesText(count)}</span>
      <button type="button" onClick={onUndo}>تراجع</button>
    </div>
  );
}
