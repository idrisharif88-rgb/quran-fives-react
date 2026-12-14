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

export function splitChunks(text) {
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
  return out.reduce((acc, c) => {
    if (acc.length && !/[\p{L}\p{N}]/u.test(c)) acc[acc.length - 1] += c; else acc.push(c);
    return acc;
  }, []);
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
