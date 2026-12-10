import { MicIcon } from './AgentIcons';

// شاشة الاستماع: الميكروفون الكبير، والنصّ يظهر أثناء الكلام، ثم «أرسل» أو «إلغاء»
export default function AgentListening({ speech, onSend, onCancel }) {
  const { listening, text, error } = speech;
  return (
    <div className="agent-listen">
      <div className="agent-listen-center">
        <button type="button" className={`agent-listen-rings${listening ? ' is-on' : ''}`} onClick={listening ? speech.stop : speech.start} aria-label={listening ? 'أوقف الاستماع' : 'تحدّث من جديد'}>
          <span className="agent-listen-mic"><MicIcon size={52} /></span>
        </button>
        <p className="agent-listen-state">{error || (listening ? 'أستمع…' : text ? 'انتهى الاستماع' : 'اضغط وتحدّث')}</p>
        {text && <p className="agent-listen-text">{text}</p>}
        <p className="agent-muted">يتحوّل كلامك إلى نصّ على هاتفك</p>
      </div>
      <div className="agent-listen-actions">
        <button type="button" className="agent-btn agent-btn-main" onClick={onSend} disabled={!text.trim()}>أرسل</button>
        <button type="button" className="agent-btn" onClick={onCancel}>إلغاء</button>
      </div>
    </div>
  );
}
