// صوت يُسمع وهو يصل («استمع» في المكتبة): الردّ يُقرأ قطعة قطعة، وMediaSource يعطي مشغّل <audio> نفسه
// ما وصل، فتبقى السرعة والإيقاف كما هي. إن اكتمل قبل تشغيله فهو ملفّ عاديّ.
const TYPE = 'audio/mpeg';

/** بلا دعم (متصفّح قديم) يُطلب الصوت كاملاً كما كان */
export const canStreamSound = () => {
  const M = globalThis.MediaSource;
  return typeof M?.isTypeSupported === 'function' && M.isTypeSupported(TYPE);
};

/** Response → { url(), release() } بعد وصول أوّل الصوت. url() رابط يُشغَّل، جديد في كل مرّة */
export async function openSound(res, live) {
  const type = res.headers.get('content-type') || TYPE;
  const parts = [];
  const urls = new Set();
  let state = 'reading';   // reading | done | failed
  let wake = () => {};
  let changed = new Promise((r) => { wake = r; });
  const tell = () => { wake(); changed = new Promise((r) => { wake = r; }); };

  const reader = res.body.getReader();
  const read = async () => {
    const { done, value } = await reader.read();
    if (done) state = 'done'; else parts.push(value);
    tell();
    return !done;
  };
  await read();
  const rest = (async () => {
    try { while (state === 'reading' && await read()); } catch { state = 'failed'; tell(); }
  })();
  if (!live) {
    await rest;
    if (state === 'failed') throw new Error('sound cut');
  }

  async function feed(source) {
    const buffer = source.addSourceBuffer(TYPE);
    for (let i = 0; source.readyState === 'open'; ) {
      if (i < parts.length) {
        const updated = new Promise((resolve, reject) => {
          buffer.addEventListener('updateend', resolve, { once: true });
          buffer.addEventListener('error', reject, { once: true });
        });
        buffer.appendBuffer(parts[i++]);
        await updated;
      } else if (state === 'reading') await changed;
      else { source.endOfStream(state === 'failed' ? 'network' : undefined); return; }
    }
  }

  const keep = (u) => { urls.add(u); return u; };
  return {
    failed: () => state === 'failed',
    url() {
      if (state === 'done') return keep(URL.createObjectURL(new Blob(parts, { type })));
      const source = new MediaSource();
      source.addEventListener('sourceopen', () => { feed(source).catch(() => {}); }, { once: true });
      return keep(URL.createObjectURL(source));
    },
    release() { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); },
  };
}
