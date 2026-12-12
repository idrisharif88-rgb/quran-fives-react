import { useState } from 'react';
import { TrashIcon } from './AgentIcons';

// المحادثات المحفوظة على هذا الجهاز: فتح، حذف واحدة، أو «امسح الكل» بتأكيد في مكانه
const when = (ms) => new Date(ms).toLocaleDateString('ar', { day: 'numeric', month: 'short' });

export default function AgentChatList({ chats, currentId, onOpen, onDelete, onClearAll }) {
  const [confirm, setConfirm] = useState(false);
  if (!chats.length) return <div className="agent-settings"><p className="agent-muted">لا محادثات محفوظة بعد.</p></div>;
  return (
    <div className="agent-settings">
      <p className="agent-muted">محفوظة على هذا الجهاز وحده، وتُمسح عند تسجيل الخروج.</p>
      <ul className="agent-chats">
        {chats.map((c) => (
          <li key={c.id} className={c.id === currentId ? 'is-on' : undefined}>
            <button type="button" className="agent-chat-open" onClick={() => onOpen(c.id)}>
              <span className="agent-chat-title">{c.title}</span>
              <span className="agent-muted">{when(c.updatedAt)} · {c.messages.length} رسالة</span>
            </button>
            <button type="button" className="agent-icon" aria-label={`احذف «${c.title}»`} onClick={() => onDelete(c.id)}><TrashIcon /></button>
          </li>
        ))}
      </ul>
      {confirm ? (
        <div className="agent-confirm" role="alert">
          <p>تُحذف {chats.length} محادثة من هذا الجهاز نهائياً.</p>
          <div className="agent-confirm-actions">
            <button type="button" className="agent-btn agent-btn-danger" onClick={() => { setConfirm(false); onClearAll(); }}>احذف الكل</button>
            <button type="button" className="agent-btn" onClick={() => setConfirm(false)}>تراجع</button>
          </div>
        </div>
      ) : (
        <button type="button" className="agent-btn" onClick={() => setConfirm(true)}>امسح الكل</button>
      )}
    </div>
  );
}
