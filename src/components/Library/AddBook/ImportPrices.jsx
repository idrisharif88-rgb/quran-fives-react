import { useEffect, useState } from 'react';
import { getImportSettings, saveImportSettings } from '../../../utils/libraryImportApi';

/**
 * نموذج قراءة النصّ وسعر مليون رمز (إدخال / إخراج) بالدولار، من صفحة أسعار Google. يُحفظان على الخادم.
 * النموذج هنا لقراءة الكتب والوثائق المصوّرة وحدها، مستقلّ عن نموذج المساعد (ملاحظة التجربة 7)؛
 * القائمة من Google بمفتاح الكتب، ولكل نموذج سعره المحفوظ. onPrices يعطي الإعداد الحالي لحساب التقدير.
 */
export default function ImportPrices({ onPrices }) {
  const [cfg, setCfg] = useState(null);
  const [models, setModels] = useState([]);
  const [draft, setDraft] = useState({ priceIn: '', priceOut: '' });
  const [open, setOpen] = useState(false);

  const apply = (settings) => {
    setCfg(settings);
    setDraft({ priceIn: settings.priceIn ?? '', priceOut: settings.priceOut ?? '' });
    onPrices(settings);
  };

  useEffect(() => {
    getImportSettings().then(({ settings, models: list }) => {
      apply(settings);
      setModels(list || []);
      if (settings.priceIn == null || settings.priceOut == null) setOpen(true);
    }, () => {});
  }, [onPrices]); // eslint-disable-line react-hooks/exhaustive-deps

  const num = (v) => (v === '' ? null : Number(v));
  const save = async () => {
    const next = { priceIn: num(draft.priceIn), priceOut: num(draft.priceOut) };
    if ([next.priceIn, next.priceOut].some((v) => v !== null && !(Number.isFinite(v) && v >= 0))) return;
    apply((await saveImportSettings(next)).settings);
    setOpen(false);
  };
  // تبديل النموذج يحفظ فوراً، ويستعيد سعره إن كُتب من قبل
  const pickModel = async (model) => {
    const { settings } = await saveImportSettings({ model });
    apply(settings);
    if (settings.priceIn == null || settings.priceOut == null) setOpen(true);
  };

  if (!cfg) return null;
  if (!open) {
    return (
      <button type="button" className="addbook-prices-line" onClick={() => setOpen(true)}>
        <bdi dir="ltr">{cfg.model}</bdi> · {cfg.priceIn ?? '—'} / {cfg.priceOut ?? '—'} $ لكل مليون رمز ✎
      </button>
    );
  }
  const list = models.some((m) => m.id === cfg.model) ? models : [{ id: cfg.model, name: cfg.model }, ...models];
  return (
    <div className="addbook-prices">
      {/* النموذج سطر واحد يُختصر إن طال اسمه، والسعران بعلامة $ — لا شيء يتجاوز عرض الشاشة (معاينة الجولة ب) */}
      <label className="price-model"><span>النموذج</span>
        <select dir="ltr" value={cfg.model} onChange={(e) => pickModel(e.target.value)} aria-label="نموذج قراءة النصّ">
          {list.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}
        </select>
      </label>
      <p className="addbook-hint">السعر من صفحة أسعار Google، بالدولار لكل مليون رمز:</p>
      <div className="price-grid">
        <label className="price-field">سعر الإدخال
          <span className="price-money"><span>$</span><input inputMode="decimal" dir="ltr" value={draft.priceIn} onChange={(e) => setDraft({ ...draft, priceIn: e.target.value })} /></span>
        </label>
        <label className="price-field">سعر الإخراج
          <span className="price-money"><span>$</span><input inputMode="decimal" dir="ltr" value={draft.priceOut} onChange={(e) => setDraft({ ...draft, priceOut: e.target.value })} /></span>
        </label>
      </div>
      <button type="button" className="addbook-secondary" onClick={save}>احفظ السعر</button>
    </div>
  );
}
