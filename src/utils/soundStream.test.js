import { expect, it } from 'vitest';
import { canStreamSound, openSound } from './soundStream';

const body = (steps) => new Response(new ReadableStream({
  async start(c) {
    for (const s of steps) {
      if (s === 'cut') { c.error(new Error('cut')); return; }
      c.enqueue(new Uint8Array(s));
      await new Promise((r) => { setTimeout(r, 20); });
    }
    c.close();
  },
}), { headers: { 'content-type': 'audio/mpeg' } });

it('يُعطى الصوت عند أوّل جزء، ولو لم يكتمل', async () => {
  let ctrl;
  const res = new Response(new ReadableStream({ start(c) { ctrl = c; c.enqueue(new Uint8Array([1])); } }));
  const sound = await openSound(res, true);   // لو انتظر الاكتمال لما عاد أبداً
  expect(sound.failed()).toBe(false);
  ctrl.close();
});

it('انقطع: يُعرف أنّه ناقص، وبلا بثّ يُرمى الخطأ', async () => {
  const sound = await openSound(body([[1], 'cut']), true);
  await new Promise((r) => { setTimeout(r, 60); });
  expect(sound.failed()).toBe(true);
  await expect(openSound(body([[1], 'cut']), false)).rejects.toThrow();
});

it('بلا MediaSource لا يُطلب البثّ', () => { expect(canStreamSound()).toBe(false); });
