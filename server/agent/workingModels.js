import { listModels, countTokens } from './gemini.js';

// نماذج Gemini التي تعمل فعلاً وتقرأ النصّ (طلب المالك 2026-12-14: «احذف غير المستعمل»).
// Google يُبقي في قائمته نماذج أوقفها (gemini-2.5-pro يجيب 404)، فيُسأل كلّ نموذج عن عدّ رموز
// «hi» — مجاني — ويُحذف ما أجاب 404. وتُحذف نماذج الصور والصوت والروبوتات: لا تقرأ وثيقة.
const NOT_TEXT = /image|tts|transcribe|robotics|nano-banana|customtools|omni|embedding|audio|live/;
const TTL = 12 * 3600_000;
const cache = new Map();   // apiKey → { at, list }

export async function workingModels({ apiKey, fetchImpl, now = Date.now }) {
  const hit = cache.get(apiKey);
  if (hit && now() - hit.at < TTL) return hit.list;
  const candidates = (await listModels({ apiKey, fetchImpl })).filter((m) => !NOT_TEXT.test(m.id));
  const checked = await Promise.all(candidates.map(async (m) => {
    try { await countTokens({ apiKey, model: m.id, parts: [{ text: 'hi' }], fetchImpl }); return m; } catch (e) { return e.status === 404 ? null : m; }
  }));
  const list = checked.filter(Boolean);
  if (list.length) cache.set(apiKey, { at: now(), list });
  return list;
}

// النموذج المحفوظ إن كان يعمل، وإلا الافتراضي (أو أوّل نموذج يعمل). القائمة الفارغة (خطأ شبكة) لا تغيّر شيئاً.
export function usableModel(model, list, fallback) {
  if (!list.length || list.some((m) => m.id === model)) return model;
  return list.some((m) => m.id === fallback) ? fallback : list[0].id;
}
