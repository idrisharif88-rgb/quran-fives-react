// محادثات «المساعد» على هذا الجهاز (لا تُزامن بين الأجهزة؛ تدخل نسخة جوجل درايف مع بقية بيانات الجهاز).
// مربوطة بالحساب: حساب آخر على الجهاز نفسه لا يراها، وتُمسح عند تسجيل الخروج (SESSION_STORAGE_KEYS).
// دوال صافية: كل تعديل يعيد نسخة جديدة، والحفظ في useAgentChat.
export const AGENT_CHATS_KEY = 'quran-fives-agent-chats-v1';
export const MAX_CHATS = 50;
export const MAX_MESSAGES = 120;
const TITLE_CHARS = 48;

const isMessage = (m) => m && typeof m.id === 'string' && ['user', 'model', 'error'].includes(m.role) && typeof m.text === 'string';
const isChat = (c) => c && typeof c.id === 'string' && Array.isArray(c.messages);

/** المحفوظ إن كان لهذا الحساب، وإلا قائمة فارغة. يُسقط أيّ مدخل تالف. */
export function readChats(raw, account) {
  if (!raw || typeof raw !== 'object' || !account || raw.account !== account || !Array.isArray(raw.chats)) return [];
  return raw.chats.filter(isChat).map((c) => ({ ...c, messages: c.messages.filter(isMessage) }));
}

export const storedChats = (chats, account) => ({ account, chats });

export const newId = (now = Date.now()) => `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function titleOf(messages) {
  const first = messages.find((m) => m.role === 'user')?.text.trim() || 'محادثة';
  return first.length > TITLE_CHARS ? `${first.slice(0, TITLE_CHARS)}…` : first;
}

/** يضع المحادثة أولاً (الأحدث فوق) بعنوانها ووقتها، ويقصّ الأقدم من الرسائل والمحادثات */
export function upsertChat(chats, chat, now = Date.now()) {
  if (!chat.messages.length) return chats.filter((c) => c.id !== chat.id);
  const messages = chat.messages.slice(-MAX_MESSAGES);
  const next = { id: chat.id, createdAt: chat.createdAt || now, updatedAt: now, title: titleOf(messages), messages };
  return [next, ...chats.filter((c) => c.id !== chat.id)].slice(0, MAX_CHATS);
}

export const removeChat = (chats, id) => chats.filter((c) => c.id !== id);

/** الأدوار السابقة نصّاً للخادم: بلا رسائل الخطأ ولا الأسئلة الموقوفة */
export const historyOf = (messages, turns = 6) => messages
  .filter((m) => m.role !== 'error' && !m.stopped).slice(-turns).map((m) => ({ role: m.role, text: m.text }));
