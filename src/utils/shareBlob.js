import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const isCancel = (e) => e?.name === 'AbortError' || /cancell?ed/i.test(e?.message || '');

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * يفتح قائمة المشاركة بصورة PNG؛ متصفّح لا يشارك الملفات ينزّلها.
 * يعيد false إن ألغى المستخدم. يرمي عند الفشل.
 */
export async function shareImageBlob(blob, { name, title }) {
  try {
    if (Capacitor.isNativePlatform()) {
      // اسم ثابت: كل مشاركة تحلّ محلّ سابقتها. لا يُحذف بعدها، فالتطبيق المستقبِل قد يقرؤه متأخّراً
      const { uri } = await Filesystem.writeFile({ path: name, data: await blobToBase64(blob), directory: Directory.Cache });
      await Share.share({ title, files: [uri] });
      return true;
    }
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.share && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title });
    else download(blob, name);
    return true;
  } catch (e) {
    if (isCancel(e)) return false;
    throw e;
  }
}
