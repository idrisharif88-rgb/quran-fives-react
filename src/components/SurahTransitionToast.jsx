import { useEffect, useState } from 'react';
import './SurahTransitionToast.css';

function playToastSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    // Two soft ascending tones — distinct from the nav click
    [
      { delay: 0,    freq: 520 },
      { delay: 0.22, freq: 780 },
    ].forEach(({ delay, freq }) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001,  now + delay);
      gain.gain.exponentialRampToValueAtTime(0.28, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.25);
    });
  } catch { /* ignore */ }
}

// الحالة تحفظ أيّ تنبيه بهت وأيّها انتهى، والنصّ يُقرأ من التنبيه نفسه — بلا ضبط للحالة داخل الأثر
export default function SurahTransitionToast({ toast }) {
  const [fadedId, setFadedId] = useState(null);
  const [doneId, setDoneId] = useState(null);
  const id = toast?.id;

  useEffect(() => {
    if (!id) return undefined;
    playToastSound();
    const fadeTimer  = setTimeout(() => setFadedId(id), 2700);
    const clearTimer = setTimeout(() => setDoneId(id),  3000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(clearTimer);
    };
  }, [id]);

  if (!id || doneId === id || !toast.message) return null;

  return (
    <div className={`surah-transition-toast${fadedId === id ? ' surah-transition-toast--out' : ''}`}>
      {toast.message}
    </div>
  );
}
