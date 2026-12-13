import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// تشفير ملفّات JSON على القرص (AES-256-GCM). المفتاح خارج مجلّد البيانات، فنسخة
// احتياطية أو قرص مسروق لا يُقرأ بلا المفتاح. بلا مفتاح تُكتب الملفّات نصّاً كما كانت.
// الملفّ القديم غير المشفّر يُقرأ دائماً، ويُشفَّر عند أوّل كتابة له.
const ALG = 'aes-256-gcm';
const MAGIC = Buffer.from('QFENC1');

export class DataKeyError extends Error {
  constructor(message) {
    super(message);
    this.code = 'DATA_KEY';
  }
}

// المفتاح: 64 حرفاً سداسياً (32 بايت) من DATA_KEY أو من ملفّ DATA_KEY_FILE
export function loadDataKey({ DATA_KEY, DATA_KEY_FILE } = process.env) {
  let hex = (DATA_KEY || '').trim();
  if (!hex && DATA_KEY_FILE) hex = readFileSync(DATA_KEY_FILE, 'utf8').trim();
  if (!hex) return null;
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new DataKeyError('DATA_KEY يجب أن يكون 64 حرفاً سداسياً (openssl rand -hex 32)');
  return Buffer.from(hex, 'hex');
}

export const isSealed = (parsed) => Boolean(parsed && typeof parsed === 'object' && parsed.enc === ALG);

export function createDataCrypto(key) {
  // سجلّ → نصّ الملفّ
  function seal(record) {
    const json = JSON.stringify(record);
    if (!key) return json;
    const iv = randomBytes(12);
    const cipher = createCipheriv(ALG, key, iv);
    const data = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
    return JSON.stringify({ enc: ALG, v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') });
  }

  // نصّ الملفّ → سجلّ. ملفّ مشفّر بلا مفتاح أو بمفتاح آخر يرمي DataKeyError،
  // ولا يُعامَل كملفّ مفقود: وإلا ظهر الحساب غير موجود وأمكن تسجيله من جديد فوقه.
  function open(text) {
    const parsed = JSON.parse(text);
    if (!isSealed(parsed)) return parsed;
    if (!key) throw new DataKeyError('ملفّ مشفّر ولا مفتاح — اضبط DATA_KEY أو DATA_KEY_FILE');
    try {
      const decipher = createDecipheriv(ALG, key, Buffer.from(parsed.iv, 'base64'));
      decipher.setAuthTag(Buffer.from(parsed.tag, 'base64'));
      const json = Buffer.concat([decipher.update(Buffer.from(parsed.data, 'base64')), decipher.final()]).toString('utf8');
      return JSON.parse(json);
    } catch {
      throw new DataKeyError('تعذّر فكّ ملفّ مشفّر — المفتاح خطأ أو الملفّ تالف');
    }
  }

  // ملفّ ثنائي (وثائقي): «QFENC1» + iv(12) + tag(16) + البيانات. بلا مفتاح يُكتب كما هو،
  // وملفّ قديم بلا البادئة يُقرأ كما هو.
  function sealBuffer(buf) {
    if (!key) return buf;
    const iv = randomBytes(12);
    const cipher = createCipheriv(ALG, key, iv);
    const data = Buffer.concat([cipher.update(buf), cipher.final()]);
    return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), data]);
  }
  function openBuffer(buf) {
    if (buf.length < MAGIC.length || !buf.subarray(0, MAGIC.length).equals(MAGIC)) return buf;
    if (!key) throw new DataKeyError('ملفّ مشفّر ولا مفتاح — اضبط DATA_KEY أو DATA_KEY_FILE');
    try {
      const iv = buf.subarray(MAGIC.length, MAGIC.length + 12);
      const tag = buf.subarray(MAGIC.length + 12, MAGIC.length + 28);
      const decipher = createDecipheriv(ALG, key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(buf.subarray(MAGIC.length + 28)), decipher.final()]);
    } catch {
      throw new DataKeyError('تعذّر فكّ ملفّ مشفّر — المفتاح خطأ أو الملفّ تالف');
    }
  }

  return { seal, open, sealBuffer, openBuffer, enabled: Boolean(key) };
}

// عند التشغيل: أوّل ملفّ مشفّر يجب أن يُفكّ بالمفتاح الحالي، وإلا لا يعمل الخادم.
// بلا هذا يبدأ الخادم بمفتاح خطأ ويرفض كل دخول، أو يعامل الحسابات كأنها غير موجودة.
export async function verifyDataKey(usersDir, crypto) {
  const keys = await readdir(usersDir).catch(() => []);
  for (const key of keys) {
    const file = path.join(usersDir, key, 'account.json');
    const text = await readFile(file, 'utf8').catch(() => null);
    if (!text) continue;
    let parsed;
    try { parsed = JSON.parse(text); } catch { continue; }
    if (!isSealed(parsed)) continue;
    crypto.open(text); // يرمي DataKeyError إن لم يُفكّ
    return true;
  }
  return false;
}
