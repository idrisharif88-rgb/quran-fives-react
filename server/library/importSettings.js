import fs from 'node:fs/promises';
import path from 'node:path';

// إعدادات تحويل الكتب المصوّرة (المالك): النموذج، وسعر مليون رمز إدخال وإخراج بالدولار كما في
// صفحة أسعار Google (ai.google.dev/gemini-api/docs/pricing). بلا سعر يُعرض عدد الرموز وحده.
export const DEFAULT_IMPORT = { model: 'gemini-3.5-flash-lite', priceIn: null, priceOut: null };
export const MODEL_ID = /^[a-z0-9][a-z0-9.\-]{1,80}$/;

export function createImportSettings(dataDir) {
  const file = path.join(dataDir, 'library', 'import-settings.json');
  return {
    async read() {
      try { return { ...DEFAULT_IMPORT, ...JSON.parse(await fs.readFile(file, 'utf8')) }; } catch { return { ...DEFAULT_IMPORT }; }
    },
    // السعر لكل نموذج: تبديل النموذج يحفظ سعر السابق ويستعيد سعر الجديد إن كُتب من قبل
    async write(next) {
      const cur = await this.read();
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
