import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { askAgent, AGENT_ERROR_TEXT } from '../utils/agentApi';
import { readAccount } from '../utils/syncAccount';
import { loadStoredState, saveStoredState } from '../utils/persistence';
import { AGENT_CHATS_KEY, readChats, storedChats, upsertChat, removeChat, newId, historyOf } from '../utils/agentChats';

// محادثات «المساعد»: تُحفظ على الجهاز لهذا الحساب (agentChats.js). سؤال واحد في كل مرة؛
// ⏹️ يقطع الطلب، والخادم يوقف Gemini عند انقطاعه. خطأ له «أعد المحاولة».
export default function useAgentChat() {
  const account = readAccount()?.user || '';
  const [chats, setChats] = useState(() => readChats(loadStoredState(AGENT_CHATS_KEY), account));
  const [chatId, setChatId] = useState(() => chats[0]?.id || newId());
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(null);
  const abortRef = useRef(null);

  const current = useMemo(() => chats.find((c) => c.id === chatId) || { id: chatId, messages: [] }, [chats, chatId]);

  useEffect(() => { if (account) saveStoredState(AGENT_CHATS_KEY, storedChats(chats, account)); }, [chats, account]);
  useEffect(() => () => abortRef.current?.abort(), []);

  // تعديل رسائل محادثة بعينها (قد تتغيّر المحادثة المعروضة قبل وصول الجواب)
  const edit = useCallback((id, change) => {
    setChats((list) => {
      const chat = list.find((c) => c.id === id) || { id, createdAt: Date.now(), messages: [] };
      return upsertChat(list, { ...chat, messages: change(chat.messages) });
    });
  }, []);

  const ask = useCallback(async (id, question, prior, voice) => {
    const userMsg = { id: newId(), role: 'user', text: question, voice };
    edit(id, (msgs) => [...msgs, userMsg]);
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const r = await askAgent(question, historyOf(prior), ctrl.signal);
      setLeft(r.left);
      edit(id, (msgs) => [...msgs, { id: newId(), role: 'model', text: r.answer, verses: r.verses || [], passages: r.passages || [], model: r.model, at: Date.now() }]);
    } catch (e) {
      if (e.name === 'AbortError') {
        edit(id, (msgs) => msgs.map((m) => (m.id === userMsg.id ? { ...m, stopped: true } : m)));
      } else {
        edit(id, (msgs) => [...msgs, { id: newId(), role: 'error', text: AGENT_ERROR_TEXT[e.kind] || AGENT_ERROR_TEXT.error, retry: question }]);
      }
    } finally {
      if (abortRef.current === ctrl) { abortRef.current = null; setBusy(false); }
    }
  }, [edit]);

  const send = useCallback((text, { voice = false } = {}) => {
    const question = text.trim();
    if (!question || busy) return;
    ask(chatId, question, current.messages, voice);
  }, [ask, busy, chatId, current.messages]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  // يحذف رسالة الخطأ وسؤالها، ثم يعيد السؤال نفسه بالسياق الذي سبقه
  const retry = useCallback((errorId) => {
    const msgs = current.messages;
    const at = msgs.findIndex((m) => m.id === errorId);
    if (at < 0 || !msgs[at].retry || busy) return;
    const asked = msgs.slice(0, at).findLastIndex((m) => m.role === 'user');
    const prior = msgs.slice(0, Math.max(asked, 0));
    const drop = new Set([errorId, msgs[asked]?.id]);
    edit(chatId, (list) => list.filter((m) => !drop.has(m.id)));
    ask(chatId, msgs[at].retry, prior, false);
  }, [ask, busy, chatId, current.messages, edit]);

  const switchTo = useCallback((id) => { abortRef.current?.abort(); setChatId(id); }, []);
  const newChat = useCallback(() => switchTo(newId()), [switchTo]);
  const deleteChat = useCallback((id) => {
    setChats((list) => removeChat(list, id));
    if (id === chatId) switchTo(newId());
  }, [chatId, switchTo]);
  const clearAll = useCallback(() => { setChats([]); switchTo(newId()); }, [switchTo]);

  return { chats, chatId, messages: current.messages, busy, left, send, stop, retry, newChat, openChat: switchTo, deleteChat, clearAll };
}
