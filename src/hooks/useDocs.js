import { useCallback, useEffect, useMemo, useState } from 'react';
import { listDocs, saveFolders } from '../utils/docsApi';

const KIND = (mime = '') => (mime === 'application/pdf' ? 'pdf' : mime.startsWith('image/') ? 'img' : mime.includes('word') ? 'word' : 'text');
export const kindOf = KIND;
const MONTH = new Intl.DateTimeFormat('ar', { month: 'long', year: 'numeric' });

/** «وثائقي»: القائمة من الخادم، والبحث (العنوان والملاحظة)، ومرشّح النوع والمجلّد، والتجميع بالشهر */
export default function useDocs() {
  const [data, setData] = useState({ folders: [], docs: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [folder, setFolder] = useState('');

  const reload = useCallback(() => listDocs()
    .then((r) => { setData(r); setError(null); }, (e) => setError(e.code))
    .finally(() => setLoading(false)), []);
  useEffect(() => { reload(); }, [reload]);

  const all = useMemo(() => Object.entries(data.docs).map(([id, d]) => ({ id, ...d, kind: KIND(d.mime) })).sort((a, b) => b.addedAt - a.addedAt), [data]);
  const counts = useMemo(() => all.reduce((c, d) => ({ ...c, [d.kind]: (c[d.kind] || 0) + 1 }), { all: all.length }), [all]);
  const shown = useMemo(() => {
    const q = query.trim();
    return all.filter((d) => (kind === 'all' || d.kind === kind) && (!folder || d.folder === folder) && (!q || `${d.title} ${d.note || ''}`.includes(q)));
  }, [all, kind, folder, query]);
  const groups = useMemo(() => {
    const out = [];
    for (const d of shown) {
      const label = MONTH.format(new Date(d.addedAt));
      if (out.at(-1)?.label !== label) out.push({ label, docs: [] });
      out.at(-1).docs.push(d);
    }
    return out;
  }, [shown]);

  const setFolders = async (folders) => { const r = await saveFolders(folders); setData((d) => ({ ...d, folders: r.folders })); reload(); };

  // canOcr: «استخرج النصّ» بـ Gemini مسموح لهذا الحساب (المالك، أو إذن docsOcr)
  return { canOcr: data.canOcr !== false, folders: data.folders, docs: data.docs, groups, counts, loading, error, reload, query, setQuery, kind, setKind, folder, setFolder, setFolders };
}
