import { SYNC_URL } from './syncConfig';

// هل يجيب خادمنا الآن؟ سؤال خفيف بلا حساب ولا بيانات، ولا يرمي خطأً أبداً.
export async function serverReachable(timeoutMs = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return (await fetch(SYNC_URL + '/api/health', { signal: controller.signal, cache: 'no-store' })).ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
