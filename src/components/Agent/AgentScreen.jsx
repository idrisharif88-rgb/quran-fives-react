import { useEffect, useRef, useState } from 'react';
import useAgentChat from '../../hooks/useAgentChat';
import useSpeechInput from '../../hooks/useSpeechInput';
import AgentMessage from './AgentMessage';
import AgentListening from './AgentListening';
import AgentSettings from './AgentSettings';
import AgentComposer from './AgentComposer';
import AgentChatList from './AgentChatList';
import { BackIcon, GearIcon, ChatsIcon, PlusIcon } from './AgentIcons';
import './Agent.css';

// «المساعد»: سؤال بالصوت أو الكتابة، وGemini يجيب من القرآن والمكتبة على الخادم.
// الضغط على آية يفتحها في الخماسيات (onJump). المحادثات محفوظة على الجهاز (useAgentChat).
const SUGGESTIONS = ['كم مرة وردت كلمة «الصبر» في القرآن؟', 'آيات فيها «الرحمة» في سورة الأعراف', 'اعرض الآيات 1 إلى 5 من سورة الملك'];

export default function AgentScreen({ onClose, backRef, onJump, isOwner, initialQuestion = '' }) {
  const chat = useAgentChat();
  const speech = useSpeechInput();
  const [view, setView] = useState('chat');   // chat | listening | settings | chats
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [chat.messages.length, chat.busy]);

  // الرجوع: الإعدادات أو الاستماع أولاً، ثم إغلاق المساعد
  useEffect(() => {
    if (!backRef) return undefined;
    const back = () => {
      if (view === 'listening') { speech.cancel(); setView('chat'); } else if (view !== 'chat') setView('chat'); else onClose();
    };
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  }, [backRef, view, speech, onClose]);

  const listen = () => { setView('listening'); speech.start(); };
  // لا ننتظر إيقاف الميكروفون: خدمة أندرويد قد لا تردّ على stop فيبدو الزرّ معطّلاً
  const sendVoice = () => { const t = speech.text; speech.stop(); setView('chat'); chat.send(t, { voice: true }); };
  const cancelVoice = () => { speech.cancel(); setView('chat'); };
  const openChat = (id) => { chat.openChat(id); setView('chat'); };

  const title = { settings: 'إعدادات المساعد', chats: 'المحادثات' }[view] || 'المساعد';
  return (
    <div className="agent-overlay" dir="rtl">
      <div className="agent-screen">
        <div className="agent-top">
          <button type="button" className="agent-icon" onClick={() => backRef?.current?.()} aria-label="رجوع"><BackIcon /></button>
          <h2>{title}</h2>
          {chat.left !== null && view === 'chat' && <span className="agent-left">بقي {chat.left}</span>}
          {view === 'chat' && (
            <>
              {chat.messages.length > 0 && <button type="button" className="agent-icon" onClick={chat.newChat} aria-label="محادثة جديدة"><PlusIcon /></button>}
              <button type="button" className="agent-icon" onClick={() => setView('chats')} aria-label="المحادثات"><ChatsIcon /></button>
              {isOwner && <button type="button" className="agent-icon" onClick={() => setView('settings')} aria-label="إعدادات المساعد"><GearIcon /></button>}
            </>
          )}
        </div>

        {view === 'settings' && <AgentSettings />}
        {view === 'chats' && <AgentChatList chats={chat.chats} currentId={chat.chatId} onOpen={openChat} onDelete={chat.deleteChat} onClearAll={chat.clearAll} />}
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
              {chat.messages.map((m) => <AgentMessage key={m.id} m={m} onJump={onJump} onRetry={chat.retry} />)}
              {chat.busy && <p className="agent-thinking" aria-live="polite">يبحث…</p>}
              <div ref={endRef} />
            </div>
            <AgentComposer busy={chat.busy} onSend={chat.send} onListen={listen} onStop={chat.stop} initial={initialQuestion} />
          </>
        )}
      </div>
    </div>
  );
}
