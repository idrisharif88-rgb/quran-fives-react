import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

// «استمع» أثناء التوليد: ما يصل من Gemini يُحوَّل MP3 ويُرسل فوراً لكل من ينتظره، ويُحفظ كاملاً في آخره.
// قطعة لم تكتمل (انقطاع أو خطأ) لا تُحفظ، والردّ يُقطع فيعرف التطبيق أنّها ناقصة.
const FFMPEG = (rate) => ['-loglevel', 'error', '-probesize', '32', '-analyzeduration', '0', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0',
  '-b:a', '48k', '-write_xing', '0', '-flush_packets', '1', '-f', 'mp3', 'pipe:1'];

export function createLiveVoice(dir) {
  const running = new Map();   // مفتاح القطعة → { parts, listeners, first, whole }

  function encode(entry, rate) {
    const ff = spawn('ffmpeg', FFMPEG(rate), { stdio: ['pipe', 'pipe', 'ignore'] });
    ff.stdin.on('error', () => {});   // يُعرف الخطأ من close
    ff.stdout.on('data', (d) => { entry.parts.push(d); entry.gotFirst(); entry.listeners.forEach((l) => l.data(d)); });
    const closed = new Promise((resolve, reject) => {
      ff.on('error', reject);
      ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`))));
    });
    closed.catch(() => {});
    return { ff, closed };
  }

  async function produce(entry, key, source) {
    let enc = null;
    try {
      for await (const { pcm, rate } of source()) {
        enc ??= encode(entry, rate);
        if (!enc.ff.stdin.write(pcm)) await Promise.race([new Promise((r) => { enc.ff.stdin.once('drain', r); }), enc.closed]);
      }
      if (!enc) throw new Error('no audio');
      enc.ff.stdin.end();
      await enc.closed;
    } catch (e) {
      enc?.ff.stdin.destroy();
      enc?.ff.kill('SIGKILL');   // SIGTERM لا يوقفه وهو ينتظر الدخل، فيبقى على الخادم
      throw e;
    }
    await fs.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, `${key}.${process.pid}.live.tmp`);
    await fs.writeFile(tmp, Buffer.concat(entry.parts));
    await fs.rename(tmp, path.join(dir, `${key}.mp3`));
  }

  /** يبدأ توليد القطعة، أو يشارك في توليد جارٍ. source(): مولّد { pcm, rate } */
  function start(key, source) {
    if (running.has(key)) return running.get(key);
    const entry = { parts: [], listeners: new Set() };
    entry.first = new Promise((resolve, reject) => { entry.gotFirst = resolve; entry.failFirst = reject; });
    entry.first.catch(() => {});
    entry.whole = produce(entry, key, source).then(
      () => entry.listeners.forEach((l) => l.end(true)),
      (e) => { entry.failFirst(e); entry.listeners.forEach((l) => l.end(false)); throw e; },
    ).finally(() => running.delete(key));
    entry.whole.catch(() => {});
    running.set(key, entry);
    return entry;
  }

  /** يرسل ما وصل ثم ما يصل. الخطأ قبل أوّل صوت يُرمى، وبعده يُقطع الردّ */
  async function send(entry, res) {
    await entry.first;
    // no-store: ردّ قد ينقطع لا يُحفظ على الجهاز؛ وX-Accel-Buffering: لا يجمعه nginx قبل إرساله
    res.set({ 'Cache-Control': 'private, no-store', 'X-Accel-Buffering': 'no' }).type('audio/mpeg');
    const listener = { data: (d) => res.write(d), end: (ok) => (ok ? res.end() : res.destroy()) };
    entry.listeners.add(listener);
    res.on('close', () => entry.listeners.delete(listener));
    res.write(Buffer.concat(entry.parts));
  }

  return { start, send, running };
}
