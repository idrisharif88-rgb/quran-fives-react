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
    async write(next) {
      const merged = { ...(await this.read()), ...next };
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file + '.tmp', JSON.stringify(merged));
      await fs.rename(file + '.tmp', file);
      return merged;
    },
  };
}
