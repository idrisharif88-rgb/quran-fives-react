import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { SYNC_URL } from './syncConfig';
import { readAccount, authHeaders } from './syncAccount';

// «وثائقي» (server/docsRoutes.js، المالك وحده). الملفات على الخادم مشفّرة؛ الهاتف لا يحفظ نسخة دائمة —
// الفتح والمشاركة يمرّان بنسخة مؤقّتة في ذاكرة التطبيق المؤقّتة (Cache).
const url = (p) => `${SYNC_URL}/api/${p}`;
export const DOC_ACCEPT = 'application/pdf,.pdf,.docx,.doc,.txt,image/*';
export const MAX_DOC_BYTES = 50 * 1024 * 1024;

async function call(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(url(path), { method, headers: { ...authHeaders(readAccount()), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw Object.assign(new Error('offline'), { code: 'offline' });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error('http ' + res.status), { status: res.status, code: data.code || 'error' });
  return data;
}

// نوع الملف: المتصفّح يترك type فارغاً أحياناً (Word على أندرويد)
export function mimeOf(file) {
  if (file.type) return file.type;
  const ext = file.name.toLowerCase().split('.').pop();
  return { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', txt: 'text/plain', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic' }[ext] || '';
}

export function uploadDoc(file, meta, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url('docs'));
    const headers = { ...authHeaders(readAccount()), 'Content-Type': mimeOf(file), 'X-File-Name': encodeURIComponent(file.name), 'X-File-Meta': encodeURIComponent(JSON.stringify(meta)) };
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* فارغ */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(Object.assign(new Error('http ' + xhr.status), { code: xhr.status === 413 ? 'too-big' : data.code || 'error' }));
    };
    xhr.onerror = () => reject(Object.assign(new Error('offline'), { code: 'offline' }));
    xhr.send(file);
  });
}

export const listDocs = () => call('docs');
export const editDoc = (id, meta) => call(`docs/${id}`, { method: 'PATCH', body: meta });
export const deleteDoc = (id) => call(`docs/${id}`, { method: 'DELETE' });
export const docText = (id) => call(`docs/${id}/text`);
export const estimateDocText = (id) => call(`docs/${id}/text/estimate`, { method: 'POST' });
export const runDocText = (id) => call(`docs/${id}/text/run`, { method: 'POST' });
export const saveFolders = (folders) => call('docs-folders', { method: 'PUT', body: { folders } });

export async function fetchDocBlob(id) {
  let res;
  try { res = await fetch(url(`docs/${id}/file`), { headers: authHeaders(readAccount()) }); } catch { throw Object.assign(new Error('offline'), { code: 'offline' }); }
  if (!res.ok) throw Object.assign(new Error('http ' + res.status), { code: 'error' });
  return res.blob();
}

const blobBase64 = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1]);
  r.onerror = reject;
  r.readAsDataURL(blob);
});

/** يفتح أو يشارك الملف: في التطبيق قائمة المشاركة (تفتحه تطبيقات الهاتف)، وفي المتصفّح نافذة جديدة أو تنزيل */
export async function shareDoc(doc, id, blob) {
  const file = blob || await fetchDocBlob(id);
  const name = (doc.name || doc.title || 'doc').replace(/[\\/:*?"<>|]/g, '_');
  if (Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({ path: `docs-share/${name}`, data: await blobBase64(file), directory: Directory.Cache, recursive: true });
    const { uri } = await Filesystem.getUri({ path: `docs-share/${name}`, directory: Directory.Cache });
    await Share.share({ title: doc.title, files: [uri] }).catch(() => {});
    return;
  }
  const href = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

export const DOC_ERRORS = {
  offline: 'لا اتصال بالإنترنت',
  'too-big': 'الملف أكبر من 50 م.ب',
  'bad-kind': 'نوع غير مقبول — PDF أو صورة أو Word أو نصّ',
  'bad-meta': 'اكتب العنوان',
  empty: 'الملف فارغ',
  'ocr-off': 'مفتاح Gemini للكتب غير موجود على الخادم',
  ocr: 'تعذّرت القراءة — جرّب مرة أخرى',
  'ocr-busy': 'Gemini مشغول — جرّب بعد قليل',
  error: 'حدث خطأ',
};
