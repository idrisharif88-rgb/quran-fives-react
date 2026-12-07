import { useEffect, useState } from 'react';

// بيانات «خواص السور» تُحمَّل عند الحاجة فقط (≈120 KB) ولمن له الصلاحية، ثم تبقى في الذاكرة.
let cache = null;
let pending = null;
const load = () => {
  pending ??= import('../data/surahVirtues.json').then((m) => { cache = m.default; return cache; });
  return pending;
};

/** @returns {object[]|null} السطور، أو null حتى تُحمَّل (أو إن كانت الصلاحية مغلقة) */
export default function useSurahVirtues(enabled = true) {
  const [rows, setRows] = useState(enabled ? cache : null);
  useEffect(() => {
    if (!enabled || rows) return undefined;
    let live = true;
    load().then((data) => { if (live) setRows(data); });
    return () => { live = false; };
  }, [enabled, rows]);
  return enabled ? rows : null;
}
