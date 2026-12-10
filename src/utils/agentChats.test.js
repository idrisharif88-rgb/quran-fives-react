import { describe, it, expect } from 'vitest';
import { readChats, storedChats, upsertChat, removeChat, titleOf, historyOf, MAX_CHATS, MAX_MESSAGES } from './agentChats';

const msg = (id, role, text, extra = {}) => ({ id: String(id), role, text, ...extra });

describe('agent chats', () => {
  it('belong to the account that saved them, and drop broken entries', () => {
    const raw = storedChats([{ id: 'a', messages: [msg(1, 'user', 'س'), { role: 'user' }] }, { bad: true }], 'me@x.com');
    expect(readChats(raw, 'me@x.com')).toEqual([{ id: 'a', messages: [msg(1, 'user', 'س')] }]);
    expect(readChats(raw, 'other@x.com')).toEqual([]);
    expect(readChats(null, 'me@x.com')).toEqual([]);
  });

  it('newest first, titled by the first question, empty chats not kept', () => {
    let chats = upsertChat([], { id: 'a', messages: [msg(1, 'user', 'أول سؤال')] }, 1);
    chats = upsertChat(chats, { id: 'b', messages: [msg(2, 'user', 'ثانٍ')] }, 2);
    chats = upsertChat(chats, { id: 'a', createdAt: 1, messages: [msg(1, 'user', 'أول سؤال'), msg(3, 'model', 'ج')] }, 3);
    expect(chats.map((c) => c.id)).toEqual(['a', 'b']);
    expect(chats[0]).toMatchObject({ title: 'أول سؤال', createdAt: 1, updatedAt: 3 });
    expect(upsertChat(chats, { id: 'a', messages: [] })).toHaveLength(1);
    expect(removeChat(chats, 'b').map((c) => c.id)).toEqual(['a']);
  });

  it('caps messages and chats', () => {
    const many = Array.from({ length: MAX_MESSAGES + 5 }, (_, i) => msg(i, 'user', `${i}`));
    expect(upsertChat([], { id: 'a', messages: many })[0].messages).toHaveLength(MAX_MESSAGES);
    let chats = [];
    for (let i = 0; i < MAX_CHATS + 3; i += 1) chats = upsertChat(chats, { id: `c${i}`, messages: [msg(i, 'user', 'x')] }, i);
    expect(chats).toHaveLength(MAX_CHATS);
    expect(chats[0].id).toBe(`c${MAX_CHATS + 2}`);
  });

  it('history skips errors and stopped questions; long titles are cut', () => {
    const h = historyOf([msg(1, 'user', 'أ', { stopped: true }), msg(2, 'error', 'خطأ'), msg(3, 'user', 'ب'), msg(4, 'model', 'ج')]);
    expect(h).toEqual([{ role: 'user', text: 'ب' }, { role: 'model', text: 'ج' }]);
    expect(titleOf([msg(1, 'user', 'ك'.repeat(60))])).toHaveLength(49);
  });
});
