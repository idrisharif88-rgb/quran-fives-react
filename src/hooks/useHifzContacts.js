import { useState, useCallback, useMemo } from 'react';
import { makeContact, sanitizeContacts } from '../utils/hifzContacts';

const clean = (saved) => ({
  contacts: sanitizeContacts(saved?.contacts),
  askedIndex: Number.isInteger(saved?.askedIndex) ? saved.askedIndex : null,
});

/**
 * جهات اتصال الشيوخ + لأيّ آية فُتحت محادثة تنتظر التأكيد.
 * @param persisted { contacts, askedIndex } المخزّنة
 * @returns { state, add, remove, markAsked } — state هو ما يُحفظ ويُزامن
 */
export default function useHifzContacts(persisted) {
  const [state, setState] = useState(() => clean(persisted));

  // يعيد false إن كانت البيانات ناقصة
  const add = useCallback((draft) => {
    const contact = makeContact(draft);
    if (!contact) return false;
    setState((prev) => ({ ...prev, contacts: [...prev.contacts, { id: String(Date.now()), ...contact }] }));
    return true;
  }, []);

  const remove = useCallback((id) => {
    setState((prev) => ({ ...prev, contacts: prev.contacts.filter((c) => c.id !== id) }));
  }, []);

  // سُجّل فتح محادثة لهذه الآية: تظهر حالة «بانتظار تأكيد الشيخ»
  const markAsked = useCallback((verseIndex) => {
    setState((prev) => ({ ...prev, askedIndex: verseIndex }));
  }, []);

  // نسخة وصلت من جهاز آخر (المزامنة الحيّة)
  const replace = useCallback((saved) => setState(clean(saved)), []);

  return useMemo(() => ({ state, add, remove, markAsked, replace }), [state, add, remove, markAsked, replace]);
}
