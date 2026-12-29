import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// الاستماع إلى المكتبة: المقطع يُقسم قطعاً متّصلة (تُعرض كما هي وتُضاء أثناء قراءتها)، وكل قطعة
// تُحوّل صوتاً مرّة واحدة وتُحفظ في data/library/voice — المستمع التالي لا يكلّف شيئاً.
export const VOICES = ['Charon', 'Kore'];
const MAX_CHUNK = 700;
// يتغيّر مع تغيّر التعليمات، فتُولَّد القطع من جديد
const STYLE_VERSION = 'v1';
const STYLE = 'اقرأ النص التالي بالعربية الفصحى، بصوت هادئ واضح كقارئ كتب، مع ضبط الإعراب الصحيح. لا تقرأ هذه التعليمات:\n';

/** قطع متّصلة تغطّي النصّ كلّه (join('') === text): فقرات، والطويلة تُقسم عند علامة وقف */
// لا تُقطع آية ﴿…﴾ ولا زيادة المحقّق […] بين قطعتين (تُعرض بتنسيقها)
const open = (t) => (t.split('﴿').length - t.split('﴾').length) + (t.split('[').length - t.split(']').length) > 0;

// موضع قطع بين min وmax: بعد علامة وقف، وإلا عند مسافة؛ 0 = لا موضع
function cutAt(text, min, max) {
  const fits = (e) => e >= min && e <= max && !open(text.slice(0, e));
  const ends = (re) => [...text.slice(0, max + 1).matchAll(re)].map((m) => m.index + m[0].length).filter(fits);
  return ends(/[.!؟?؛;:،\n]+\s*/g)[0] ?? ends(/\s+/g).at(-1) ?? 0;
}

// القطعة تُسمع بعد أن تكتمل، فبداية المقطع قصيرة ليبدأ الصوت سريعاً، ثم أطول منها ريثما تجهز البقيّة.
// بقيّة القطع كما كانت، فما حُفظ من صوتها يبقى صالحاً.
function quickStart(first) {
  const out = [];
  let rest = first;
  for (const [longerThan, min, max] of [[250, 60, 180], [450, 180, 350]]) {
    const cut = rest.length > longerThan ? cutAt(rest, min, max) : 0;
    if (!cut) break;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  return [...out, rest];
}

/** quick: بداية قصيرة (التطبيق يطلبها بـ split=2)؛ التطبيقات الأقدم تبقى على تقسيمها، فصوتها المحفوظ عندها برقم القطعة */
export function splitChunks(text, { quick = false } = {}) {
  const out = [];
  const paras = String(text).match(/[^\n]*(\n+|$)/g).filter(Boolean);
  let cur = '';
  const push = () => { if (cur) out.push(cur); cur = ''; };
  for (const p of paras) {
    if (p.length > MAX_CHUNK) {
      push();
      const parts = p.match(/[^.!؟?؛;:،]+[.!؟?؛;:،]*\s*/g) || [p];
      for (const s of parts) {
        if (cur && cur.length + s.length > MAX_CHUNK && !open(cur)) push();
        cur += s;
      }
      if (!open(cur)) push();
    } else {
      if (cur && cur.length + p.length > MAX_CHUNK && !open(cur)) push();
      cur += p;
      if (cur.length > MAX_CHUNK / 2 && !open(cur)) push();
    }
  }
  push();
  // قطعة بلا حروف (فراغ أو أسطر) تُضمّ إلى سابقتها
  const chunks = out.reduce((acc, c) => {
    if (acc.length && !/[\p{L}\p{N}]/u.test(c)) acc[acc.length - 1] += c; else acc.push(c);
    return acc;
  }, []);
  return quick && chunks.length ? [...quickStart(chunks[0]), ...chunks.slice(1)] : chunks;
}

/** ما يُقرأ: بلا أقواس المحقّق ولا أقواس الآيات */
export const speakable = (chunk) => chunk.replace(/[[\]﴿﴾]/g, '').replace(/\s+/g, ' ').trim();

export const cacheKey = (voice, chunk) => crypto.createHash('sha256').update(`${STYLE_VERSION}|${voice}|${speakable(chunk)}`).digest('hex');
export const prompt = (chunk) => STYLE + speakable(chunk);

export function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const run = promisify(execFile);
let noFfmpeg = false;

/** مخزن الصوت: MP3 إن وُجد ffmpeg على الخادم (أصغر بعشر مرّات)، وإلا WAV */
export function createVoiceCache(dir) {
  const find = async (key) => {
    for (const ext of ['mp3', 'wav']) {
      const file = path.join(dir, `${key}.${ext}`);
      try { await fs.access(file); return { file, type: ext === 'mp3' ? 'audio/mpeg' : 'audio/wav' }; } catch { /* غير موجود */ }
    }
    return null;
  };
  async function save(key, pcm, rate) {
    await fs.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, `${key}.${process.pid}.tmp`);
    await fs.writeFile(tmp, wav(pcm, rate));
    if (!noFfmpeg) {
      try {
        await run('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'wav', '-i', tmp, '-b:a', '48k', '-f', 'mp3', `${tmp}.mp3`]);
        await fs.rename(`${tmp}.mp3`, path.join(dir, `${key}.mp3`));
        await fs.rm(tmp, { force: true });
        return find(key);
      } catch (e) {
        if (e.code === 'ENOENT') { noFfmpeg = true; console.warn('library voice: ffmpeg غير مثبّت — يُحفظ WAV'); }
        else console.error('library voice: ffmpeg —', e.message);
        await fs.rm(`${tmp}.mp3`, { force: true });
      }
    }
    await fs.rename(tmp, path.join(dir, `${key}.wav`));
    return find(key);
  }
  return { find, save };
}
