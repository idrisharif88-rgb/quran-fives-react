import { useEffect, useState } from 'react';

// «الأحراز والتعاويذ» تُحمَّل عند فتح الصفحة فقط ولمن له الصلاحية، ثم تبقى في الذاكرة.
let cache = null;
let pending = null;
const load = () => {
  pending ??= import('../data/amulets.json').then((m) => { cache = m.default; return cache; });
  return pending;
};

/** @returns {object[]|null} */
export default function useAmulets() {
  const [rows, setRows] = useState(cache);
  useEffect(() => {
    if (rows) return undefined;
    let live = true;
    load().then((data) => { if (live) setRows(data); });
    return () => { live = false; };
  }, [rows]);
  return rows;
}
