import { useEffect, useState } from 'react';
import { getImportSettings, saveImportSettings } from '../../../utils/libraryImportApi';

/**
 * سعر مليون رمز (إدخال / إخراج) بالدولار للنموذج، من صفحة أسعار Google. يُحفظ على الخادم.
 * onPrices يعطي الأسعار الحالية لحساب التقدير.
 */
export default function ImportPrices({ onPrices }) {
  const [cfg, setCfg] = useState(null);
  const [draft, setDraft] = useState({ priceIn: '', priceOut: '' });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    getImportSettings().then(({ settings }) => {
      setCfg(settings);
      setDraft({ priceIn: settings.priceIn ?? '', priceOut: settings.priceOut ?? '' });
      onPrices(settings);
      if (settings.priceIn == null || settings.priceOut == null) setOpen(true);
    }, () => {});
  }, [onPrices]);

  const num = (v) => (v === '' ? null : Number(v));
  const save = async () => {
    const next = { priceIn: num(draft.priceIn), priceOut: num(draft.priceOut) };
    if ([next.priceIn, next.priceOut].some((v) => v !== null && !(Number.isFinite(v) && v >= 0))) return;
    const { settings } = await saveImportSettings(next);
    setCfg(settings);
    onPrices(settings);
    setOpen(false);
  };

  if (!cfg) return null;
  if (!open) {
    return (
      <button type="button" className="addbook-prices-line" onClick={() => setOpen(true)}>
        <bdi dir="ltr">{cfg.model}</bdi> · {cfg.priceIn ?? '—'} / {cfg.priceOut ?? '—'} $ لكل مليون رمز ✎
      </button>
    );
  }
  return (
    <div className="addbook-prices">
      <p className="addbook-hint">السعر من صفحة أسعار Google للنموذج <bdi dir="ltr">{cfg.model}</bdi> ($ لكل مليون رمز):</p>
      <div className="addbook-two">
        <label className="addbook-label">الإدخال
          <input className="addbook-input" inputMode="decimal" dir="ltr" value={draft.priceIn} onChange={(e) => setDraft({ ...draft, priceIn: e.target.value })} />
        </label>
        <label className="addbook-label">الإخراج
          <input className="addbook-input" inputMode="decimal" dir="ltr" value={draft.priceOut} onChange={(e) => setDraft({ ...draft, priceOut: e.target.value })} />
        </label>
      </div>
      <button type="button" className="addbook-secondary" onClick={save}>احفظ السعر</button>
    </div>
  );
}
