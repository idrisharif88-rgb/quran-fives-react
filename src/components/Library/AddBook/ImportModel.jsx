import { useEffect, useState } from 'react';
import { getImportSettings, saveImportSettings } from '../../../utils/libraryImportApi';

/**
 * نموذج قراءة النصّ (لـ«أضف كتاباً» و«وثائقي»)، مستقلّ عن نموذج المساعد. القائمة من Google بمفتاح الكتب.
 * لا خانات أسعار (ملاحظة التجربة 2026-12-14: «لا أعرف الأسعار»، وGoogle لا يعطيها آلياً):
 * onSettings يعطي الإعداد، ومعه السعر إن كان محفوظاً لهذا النموذج من قبل، فتظهر التكلفة وحدها.
 */
export default function ImportModel({ onSettings }) {
  const [cfg, setCfg] = useState(null);
  const [models, setModels] = useState([]);

  const apply = (settings) => { setCfg(settings); onSettings(settings); };
  useEffect(() => {
    getImportSettings().then(({ settings, models: list }) => { apply(settings); setModels(list || []); }, () => {});
  }, [onSettings]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cfg) return null;
  const list = models.some((m) => m.id === cfg.model) ? models : [{ id: cfg.model }, ...models];
  return (
    <label className="price-model"><span>النموذج</span>
      <select dir="ltr" value={cfg.model} onChange={async (e) => apply((await saveImportSettings({ model: e.target.value })).settings)} aria-label="نموذج قراءة النصّ">
        {list.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}
      </select>
    </label>
  );
}
