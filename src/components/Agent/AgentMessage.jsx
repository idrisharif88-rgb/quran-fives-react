import { useState } from 'react';
import { libraryApi } from '../../utils/libraryApi';
import { copyText } from '../../utils/verseNoteShare';
import { MicIcon, BookIcon, CopyIcon, RetryIcon } from './AgentIcons';

// مقطع المكتبة: يظهر مقتطفه، والضغط يفتح نصّه كاملاً في مكانه
function PassageCard({ p }) {
  const [full, setFull] = useState(null);
  const [state, setState] = useState('idle');
  const open = async () => {
    if (full || state === 'loading') { setFull(null); return; }
    setState('loading');
    try { setFull((await libraryApi.fetchLibraryPassage(p.id)).text); setState('idle'); } catch { setState('error'); }
  };
  return (
    <button type="button" className="agent-card agent-passage" onClick={open} aria-expanded={Boolean(full)}>
      <BookIcon />
      <span className="agent-passage-body">
        <span className="agent-card-title">{p.book}{p.chapter ? ` · ${p.chapter}` : ''}</span>
        <span className="agent-passage-text">{full || p.snippet}</span>
        {state === 'loading' && <span className="agent-muted">يُحمَّل…</span>}
        {state === 'error' && <span className="agent-muted">تعذّر فتح النصّ</span>}
      </span>
    </button>
  );
}

// نسخ الجواب مع مراجع آياته
function CopyButton({ m }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    const refs = (m.verses || []).map((v) => `${v.surah} ${v.a}: ${v.text}`);
    if (await copyText([m.text, ...refs].filter(Boolean).join('\n\n'))) { setDone(true); setTimeout(() => setDone(false), 1500); }
  };
  return (
    <button type="button" className="agent-mini" onClick={copy} aria-label="انسخ الجواب">
      <CopyIcon /> <span aria-live="polite">{done ? 'نُسخ' : 'انسخ'}</span>
    </button>
  );
}

export default function AgentMessage({ m, onJump, onRetry }) {
  if (m.role === 'user') {
    return (
      <div className="agent-msg agent-msg-user">
        {m.voice && <span className="agent-voice-tag"><MicIcon size={14} /> صوتي</span>}
        <p>{m.text}</p>
        {m.stopped && <span className="agent-voice-tag">أُوقف</span>}
      </div>
    );
  }
  if (m.role === 'error') {
    return (
      <div className="agent-msg agent-msg-error" role="alert">
        <p>{m.text}</p>
        {m.retry && <button type="button" className="agent-mini" onClick={() => onRetry(m.id)}><RetryIcon /> أعد المحاولة</button>}
      </div>
    );
  }
  return (
    <div className="agent-msg agent-msg-model">
      {m.text && <p className="agent-answer">{m.text}</p>}
      {(m.verses || []).map((v) => (
        <button type="button" key={`${v.s}:${v.a}`} className="agent-card" onClick={() => onJump(v.s, v.a)}>
          <span className="agent-card-title">{v.surah} · {v.a}</span>
          <span className="agent-verse">{v.text}</span>
        </button>
      ))}
      {(m.passages || []).map((p) => <PassageCard key={p.id} p={p} />)}
      {m.text && <CopyButton m={m} />}
    </div>
  );
}
