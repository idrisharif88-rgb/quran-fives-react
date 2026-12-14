import { VOICE_NAMES, VOICE_ERRORS } from '../../utils/libraryVoiceApi';
import './LibraryVoice.css';

// مشغّل «استمع» (اختيار المالك ب، 2026-12-14): يحلّ محلّ شريط التنقّل أثناء الاستماع.
// خط عريض مستدير بلا إطار، بألوان التطبيق.
const svg = (d, size = 26, w = 3) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const PlayIcon = () => svg(<path d="M8 5.5v13l10-6.5z" fill="currentColor" />, 34);
const PauseIcon = () => svg(<path d="M8.5 5.5v13M15.5 5.5v13" />, 34, 3.6);
const StopIcon = () => svg(<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />);
const PrevIcon = () => svg(<path d="M13 6l6 6-6 6M6 6l6 6-6 6" />);
const NextIcon = () => svg(<path d="M11 6l-6 6 6 6M18 6l-6 6 6 6" />);

function stateText(v) {
  if (v.status === 'error') return `${VOICE_ERRORS[v.error] || VOICE_ERRORS.error} — اضغط ▶ لإعادة المحاولة`;
  if (v.status === 'loading') return 'يُجهَّز الصوت…';
  if (!v.chunks) return '';
  const where = `${v.cur + 1} من ${v.chunks.length}`;
  return v.status === 'paused' ? `متوقّف · ${where}` : `يُقرأ ${where}`;
}

export default function LibraryVoicePlayer({ voice: v, voices = Object.keys(VOICE_NAMES) }) {
  const n = v.chunks?.length || 0;
  const done = n ? (v.cur + (v.status === 'playing' ? 0.5 : 0)) / n : 0;
  const otherVoice = voices[(voices.indexOf(v.voice) + 1) % voices.length];
  return (
    <div className="library-voice">
      <div className="library-voice-bar"><i style={{ width: `${Math.round(done * 100)}%` }} /></div>
      <div className="library-voice-state" role="status">{stateText(v)}</div>
      <div className="library-voice-row">
        <button type="button" className="library-icon" onClick={v.close} aria-label="أوقف الاستماع"><StopIcon /></button>
        <button type="button" className="library-icon" onClick={() => v.jump(1)} disabled={!n || v.cur >= n - 1} aria-label="الفقرة التالية"><NextIcon /></button>
        <button type="button" className="library-icon library-voice-main" onClick={v.toggle} disabled={v.status === 'loading'} aria-label={v.status === 'playing' ? 'إيقاف مؤقت' : 'تشغيل'}>
          {v.status === 'playing' || v.status === 'loading' ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" className="library-icon" onClick={() => v.jump(-1)} disabled={!n || v.cur <= 0} aria-label="الفقرة السابقة"><PrevIcon /></button>
        <div className="library-voice-opts">
          <button type="button" className="library-voice-text" onClick={v.nextSpeed} aria-label="السرعة">{v.speed}×</button>
          <button type="button" className="library-voice-text" onClick={() => v.setVoice(otherVoice)} aria-label="بدّل الصوت">{VOICE_NAMES[v.voice] || v.voice}</button>
        </div>
      </div>
    </div>
  );
}
