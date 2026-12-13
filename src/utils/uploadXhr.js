import { logError } from './errorLog';

// رفع ملف بتقدّم (fetch لا يعطي تقدّم الرفع) وبإلغاء (signal). مشترك بين «وثائقي» و«أضف كتاباً».
// فشلٌ بلا ردّ ليس دائماً انقطاع إنترنت: إن كان الهاتف متّصلاً فالأرجح أن جداراً قبل الخادم
// (Cloudflare أو nginx) قطع الطلب — «blocked»، ويُسجَّل في سجل الأخطاء بنوع الملف وحجمه (ملاحظة التجربة 5).

export const UPLOAD_ERRORS = {
  cancelled: 'أُلغي الرفع',
  blocked: 'رُفض الملف قبل وصوله إلى الخادم — جرّب اسماً آخر للملف، وسُجّل الخطأ للمراجعة',
};

const extOf = (name = '') => (name.includes('.') ? name.split('.').pop().toLowerCase().slice(0, 8) : '');

/**
 * @returns {Promise<object>} ردّ الخادم. يرمي خطأً فيه code: cancelled | offline | blocked | too-big | (رمز الخادم) | error
 */
export function uploadXhr({ url, headers, file, onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const fail = (code, extra) => reject(Object.assign(new Error(code), { code, ...extra }));
    if (signal?.aborted) { fail('cancelled'); return; }
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* فارغ */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else fail(xhr.status === 413 ? 'too-big' : data.code || 'error', { status: xhr.status });
    };
    xhr.onerror = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) { fail('offline'); return; }
      logError('network', new Error(`upload refused before the server: .${extOf(file.name)} ${file.size} bytes ${file.type || '?'}`), 'uploadXhr');
      fail('blocked');
    };
    xhr.onabort = () => fail('cancelled');
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}
