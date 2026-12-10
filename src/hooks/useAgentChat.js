import { useCallback, useEffect, useRef, useState } from 'react';
import { askAgent, AGENT_ERROR_TEXT } from '../utils/agentApi';

// محادثة «المساعد» للجلسة وحدها: لا تُحفظ ولا تُزامن. آخر الأدوار تُرسل نصّاً مع كل سؤال.
const HISTORY_TURNS = 6;

export default function useAgentChat() {
  const [messages, setMessages] = useState([]);   // { id, role: 'user'|'model'|'error', text, voice, verses, passages }
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(async (text, { voice = false } = {}) => {
    const question = text.trim();
    if (!question || busy) return;
    const history = messages.filter((m) => m.role !== 'error').slice(-HISTORY_TURNS)
      .map((m) => ({ role: m.role, text: m.text }));
    setMessages((list) => [...list, { id: Date.now(), role: 'user', text: question, voice }]);
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const r = await askAgent(question, history, ctrl.signal);
      setLeft(r.left);
      setMessages((list) => [...list, { id: Date.now() + 1, role: 'model', text: r.answer, verses: r.verses || [], passages: r.passages || [] }]);
    } catch (e) {
      if (e.name === 'AbortError') return;
      setMessages((list) => [...list, { id: Date.now() + 1, role: 'error', text: AGENT_ERROR_TEXT[e.kind] || AGENT_ERROR_TEXT.error }]);
    } finally {
      if (abortRef.current === ctrl) { abortRef.current = null; setBusy(false); }
    }
  }, [busy, messages]);

  return { messages, busy, left, send };
}
