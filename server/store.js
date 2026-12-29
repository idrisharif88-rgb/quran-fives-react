import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { createDataCrypto } from './dataCrypto.js';

// الاسم بصيغته الموحّدة: «Ahmad» و« ahmad » حساب واحد
export function normalizeUser(user) {
  return String(user ?? '').normalize('NFKC').trim().toLowerCase();
}

// اسم مجلّد المستخدم مشتقّ من بصمة الاسم لا من الاسم نفسه: يقبل أي حروف (عربية
// وغيرها) ولا يمكن لاسم مثل «../» أن يخرج من مجلّد البيانات.
export function userKey(user) {
  return createHash('sha256').update(normalizeUser(user)).digest('hex').slice(0, 32);
}

// تخزين ملفّات: مجلّد لكل مستخدم تحت data/<subdir>/<key>/
// users للحسابات وبياناتها، و pending لرموز التأكيد المؤقّتة.
// crypto (dataCrypto.js) يشفّر الملفّات عند الكتابة؛ بلا مفتاح تبقى نصّاً.
export function createStore(dataDir, subdir = 'users', crypto = createDataCrypto(null)) {
  const usersDir = path.join(dataDir, subdir);

  const fileOf = (key, name) => path.join(usersDir, key, name);

  async function read(key, name, fallback) {
    try {
      return crypto.open(await fs.readFile(fileOf(key, name), 'utf8'));
    } catch (e) {
      // مفتاح ناقص أو خطأ ليس «ملفاً مفقوداً»: يُرمى، فلا يُكتب فوق بيانات لم تُقرأ
      if (e.code === 'DATA_KEY') throw e;
      return fallback;
    }
  }

  // كتابة ذرّية: نكتب لملف مؤقت ثم نعيد تسميته لتفادي تلف الملف عند انقطاع
  async function write(key, name, record) {
    const file = fileOf(key, name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    // اسم مؤقت لكل كتابة: طلبان معاً على الاسم نفسه كان ثانيهما يفشل (ENOENT) فيردّ الخادم 500
    const tmp = `${file}.${randomUUID()}.tmp`;
    await fs.writeFile(tmp, crypto.seal(record), 'utf8');
    await fs.rename(tmp, file);
  }

  // إنشاء حصري: يفشل إن وُجد الملف، فلا يفوز تسجيلان متزامنان بالاسم نفسه
  async function createExclusive(key, name, record) {
    const file = fileOf(key, name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    try {
      await fs.writeFile(file, crypto.seal(record), { encoding: 'utf8', flag: 'wx' });
      return true;
    } catch (e) {
      if (e.code === 'EEXIST') return false;
      throw e;
    }
  }

  async function remove(key, name) {
    await fs.rm(fileOf(key, name), { force: true });
  }

  // مجلّد المستخدم كله بما فيه (حذف الحساب)
  async function removeAll(key) {
    await fs.rm(path.join(usersDir, key), { recursive: true, force: true });
  }

  async function listKeys() {
    try {
      const entries = await fs.readdir(usersDir, { withFileTypes: true });
      return entries.filter(e => e.isDirectory()).map(e => e.name);
    } catch {
      return [];
    }
  }

  async function countUsers() {
    return (await listKeys()).length;
  }

  return { read, write, createExclusive, remove, removeAll, listKeys, countUsers };
}
