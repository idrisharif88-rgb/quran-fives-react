import { useEffect, useRef, useState } from 'react';
import useAgentChat from '../../hooks/useAgentChat';
import useSpeechInput from '../../hooks/useSpeechInput';
import AgentMessage from './AgentMessage';
import AgentListening from './AgentListening';
import AgentSettings from './AgentSettings';
import { BackIcon, MicIcon, SendIcon, GearIcon } from './AgentIcons';
import './Agent.css';

// «المساعد»: سؤال بالصوت أو الكتابة، وGemini يجيب من القرآن والمكتبة على الخادم.
// الضغط على آية يفتحها في الخماسيات (onJump). المحادثة للجلسة وحدها.
const SUGGESTIONS = ['كم مرة وردت كلمة «الصبر» في القرآن؟', 'آيات فيها «الرحمة» في سورة الأعراف', 'اعرض الآيات 1 إلى 5 من سورة الملك'];

export default function AgentScreen({ onClose, backRef, onJump, isOwner }) {
  const chat = useAgentChat();
  const speech = useSpeechInput();
  const [view, setView] = useState('chat');   // chat | listening | settings
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [chat.messages.length, chat.busy]);

  // الرجوع: الإعدادات أو الاستماع أولاً، ثم إغلاق المساعد
  useEffect(() => {
    if (!backRef) return undefined;
    const back = () => {
      if (view === 'listening') { speech.cancel(); setView('chat'); } else if (view === 'settings') setView('chat'); else onClose();
    };
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  }, [backRef, view, speech, onClose]);

  const listen = () => { setView('listening'); speech.start(); };
  // لا ننتظر إيقاف الميكروفون: خدمة أندرويد قد لا تردّ على stop فيبدو الزرّ معطّلاً
  const sendVoice = () => { const t = speech.text; speech.stop(); setView('chat'); chat.send(t, { voice: true }); };
  const cancelVoice = () => { speech.cancel(); setView('chat'); };
  const sendDraft = (e) => { e?.preventDefault(); chat.send(draft); setDraft(''); };

  const title = view === 'settings' ? 'إعدادات المساعد' : 'المساعد';
  return (
    <div className="agent-overlay" dir="rtl">
      <div className="agent-screen">
        <div className="agent-top">
          <button type="button" className="agent-icon" onClick={() => backRef?.current?.()} aria-label="رجوع"><BackIcon /></button>
          <h2>{title}</h2>
          {chat.left !== null && view === 'chat' && <span className="agent-left">بقي {chat.left}</span>}
          {isOwner && view === 'chat' && <button type="button" className="agent-icon" onClick={() => setView('settings')} aria-label="إعدادات المساعد"><GearIcon /></button>}
        </div>

        {view === 'settings' && <AgentSettings />}
        {view === 'listening' && <AgentListening speech={speech} onSend={sendVoice} onCancel={cancelVoice} />}
        {view === 'chat' && (
          <>
            <div className="agent-chat">
              {!chat.messages.length && (
                <div className="agent-empty">
                  <p>اسأل بصوتك أو اكتب: عن آية، أو كلمة في القرآن، أو موضوع في المكتبة.</p>
                  {SUGGESTIONS.map((s) => <button type="button" key={s} className="agent-chip" onClick={() => chat.send(s)}>{s}</button>)}
                </div>
              )}
              {chat.messages.map((m) => <AgentMessage key={m.id} m={m} onJump={onJump} />)}
              {chat.busy && <p className="agent-thinking" aria-live="polite">يبحث…</p>}
              <div ref={endRef} />
            </div>
            <form className="agent-bar" onSubmit={sendDraft}>
              <label htmlFor="agent-input" className="agent-sr">سؤالك</label>
              <input id="agent-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="اكتب سؤالك…" maxLength={500} autoComplete="off" />
              {draft.trim()
                ? <button type="submit" className="agent-mic" aria-label="أرسل" disabled={chat.busy}><SendIcon /></button>
                : <button type="button" className="agent-mic" aria-label="تحدّث" onClick={listen} disabled={chat.busy}><MicIcon /></button>}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
