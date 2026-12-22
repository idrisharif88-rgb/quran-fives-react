// أصوات النقر القصيرة (Web Audio، بلا ملفّات). نُقلت من App.jsx كما هي (2026-12-22).

let counterCtx = null;

// نقرة العدّاد: 'up' للزيادة، 'down' للنقص
export const playNightCounterSound = async (type) => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!counterCtx) {
      counterCtx = new AudioCtx();
    }
    const ctx = counterCtx;
    if (ctx.state === 'suspended') await ctx.resume();

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(type === 'up' ? 0.5 : 0.3, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (type === 'up' ? 0.06 : 0.12));
    gain.connect(ctx.destination);

    if (type === 'up') {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.08);
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.08);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch {
    // ignore
  }
};

let navCtx = null;

// التنقّل بين الخماسيات والصفحات
export const playKhmasiyatNavSound = async () => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!navCtx) {
      navCtx = new AudioCtx();
    }
    const ctx = navCtx;
    if (ctx.state === 'suspended') await ctx.resume();

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.4, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.06);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // ignore
  }
};
