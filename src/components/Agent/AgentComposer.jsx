import { useState } from 'react';
import { MicIcon, SendIcon, StopIcon } from './AgentIcons';

// شريط الكتابة: نصّ → «أرسل»، فارغ → 🎙️، وأثناء البحث يصير الزرّ ⏹️ لإيقاف السؤال
// initial: سؤال جاهز يكمله المستخدم (من «وثائقي»)
export default function AgentComposer({ busy, onSend, onListen, onStop, initial = '' }) {
  const [draft, setDraft] = useState(initial);
  const submit = (e) => {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    onSend(draft);
    setDraft('');
  };
  let action;
  if (busy) action = <button type="button" className="agent-mic" aria-label="أوقف" onClick={onStop}><StopIcon /></button>;
  else if (draft.trim()) action = <button type="submit" className="agent-mic" aria-label="أرسل"><SendIcon /></button>;
  else action = <button type="button" className="agent-mic" aria-label="تحدّث" onClick={onListen}><MicIcon /></button>;
  return (
    <form className="agent-bar" onSubmit={submit}>
      <label htmlFor="agent-input" className="agent-sr">سؤالك</label>
      <input id="agent-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="اكتب سؤالك…" maxLength={500} autoComplete="off" enterKeyHint="send" />
      {action}
    </form>
  );
}
