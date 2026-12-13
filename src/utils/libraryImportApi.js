import { SYNC_URL } from './syncConfig';
import { readAccount, authHeaders } from './syncAccount';

// «أضف كتاباً» (server/libraryImportRoutes.js، المالك وحده). الخطأ يحمل code للرسالة المناسبة.
const url = (p) => `${SYNC_URL}/api/library/${p}`;
export const IMPORT_JOB_KEY = 'quran-fives-library-import-v1';   // المهمّة الجارية على هذا الجهاز
export const ACCEPT = '.docx,.txt,.pdf';

async function call(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(url(path), {
      method,
      headers: { ...authHeaders(readAccount()), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('offline'), { code: 'offline' });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok && res.status !== 409) throw Object.assign(new Error('http ' + res.status), { status: res.status, code: data.code || (res.status === 404 ? 'gone' : 'error') });
  return data;
}

/** يرفع الملف بتقدّم (fetch لا يعطي تقدّم الرفع) ويعيد المهمّة */
export function uploadBook(file, meta, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url('import'));
    const headers = {
      ...authHeaders(readAccount()),
      'Content-Type': 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
      'X-File-Meta': encodeURIComponent(JSON.stringify(meta)),
    };
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* فارغ */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(Object.assign(new Error('http ' + xhr.status), { status: xhr.status, code: xhr.status === 413 ? 'too-big' : data.code || 'error' }));
    };
    xhr.onerror = () => reject(Object.assign(new Error('offline'), { code: 'offline' }));
    xhr.send(file);
  });
}

export const getJob = (id) => call(`import/${id}`);
export const jobAction = (id, action) => call(`import/${id}/${action}`, { method: 'POST' });
export const cancelJob = (id) => call(`import/${id}`, { method: 'DELETE' });
export const getImportSettings = () => call('import-settings');
export const saveImportSettings = (next) => call('import-settings', { method: 'PUT', body: next });
export const editBook = (id, meta) => call(`books/${id}`, { method: 'PATCH', body: meta });
export const deleteBook = (id) => call(`books/${id}`, { method: 'DELETE' });

// رسائل الأخطاء بالعربية
export const IMPORT_ERRORS = {
  offline: 'لا اتصال بالإنترنت',
  'too-big': 'الملف أكبر من المسموح',
  'bad-kind': 'نوع الملف غير مدعوم — Word أو نصّ أو PDF',
  'bad-meta': 'اكتب عنوان الكتاب',
  empty: 'لم يُعثر على نصّ في الملف',
  'bad-file': 'الملف تالف أو ليس ملف Word',
  convert: 'تعذّر تحويل الملف',
  'pdf-tools': 'أدوات PDF غير مثبّتة على الخادم',
  'ocr-off': 'مفتاح Gemini للكتب غير موجود على الخادم',
  ocr: 'توقّفت القراءة — ما قُرئ محفوظ، «أكمل» يتابع',
  'ocr-busy': 'Gemini مشغول — «أكمل» بعد قليل',
  interrupted: 'أُعيد تشغيل الخادم — ما قُرئ محفوظ، «أكمل» يتابع',
  build: 'تعذّرت الإضافة إلى المكتبة — المكتبة كما كانت',
  gone: 'انتهت هذه المهمّة',
  error: 'حدث خطأ',
};
