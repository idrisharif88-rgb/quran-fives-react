import fs from 'node:fs/promises';
import path from 'node:path';
import { workingModels, usableModel } from '../agent/workingModels.js';

// إعدادات تحويل الكتب المصوّرة (المالك): النموذج، وسعر مليون رمز إدخال وإخراج بالدولار كما في
// صفحة أسعار Google (ai.google.dev/gemini-api/docs/pricing). بلا سعر يُعرض عدد الرموز وحده.
export const DEFAULT_IMPORT = { model: 'gemini-3.5-flash-lite', priceIn: null, priceOut: null };
export const MODEL_ID = /^[a-z0-9][a-z0-9.-]{1,80}$/;

// apiKey (مفتاح الكتب): نموذج محفوظ أوقفته Google يُستبدل بالافتراضي عند القراءة، فلا يفشل الاستخراج
export function createImportSettings(dataDir, { apiKey, fetchImpl } = {}) {
  const file = path.join(dataDir, 'library', 'import-settings.json');
  return {
    async raw() {
      try { return { ...DEFAULT_IMPORT, ...JSON.parse(await fs.readFile(file, 'utf8')) }; } catch { return { ...DEFAULT_IMPORT }; }
    },
    async read() {
      const cur = await this.raw();
      if (!apiKey) return cur;
      let list = [];
      try { list = await workingModels({ apiKey, fetchImpl }); } catch { /* بلا قائمة: يبقى المحفوظ */ }
      const model = usableModel(cur.model, list, DEFAULT_IMPORT.model);
      return model === cur.model ? cur : this.write({ model });
    },
    // السعر لكل نموذج: تبديل النموذج يحفظ سعر السابق ويستعيد سعر الجديد إن كُتب من قبل
    async write(next) {
      const cur = await this.raw();
      const prices = { ...(cur.prices || {}), [cur.model]: { priceIn: cur.priceIn, priceOut: cur.priceOut } };
      const merged = { ...cur, ...next, prices };
      if (next.model && next.model !== cur.model && next.priceIn === undefined && next.priceOut === undefined) {
        Object.assign(merged, prices[next.model] || { priceIn: null, priceOut: null });
      }
      merged.prices[merged.model] = { priceIn: merged.priceIn, priceOut: merged.priceOut };
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file + '.tmp', JSON.stringify(merged));
      await fs.rename(file + '.tmp', file);
      return merged;
    },
  };
}
