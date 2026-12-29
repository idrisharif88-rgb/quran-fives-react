import { useCallback, useEffect, useState } from 'react';
import { SOUND_END_EVENT, playSound, stopSound } from '../utils/phoneAlerts';

/** سماع أذان أو نغمة: { playing: اسم الملفّ أو '', toggle(ملفّ), stop }. يسكت بإغلاق النافذة أو مغادرة التطبيق. */
export default function useSoundPreview() {
  const [playing, setPlaying] = useState('');

  const stop = useCallback(() => { stopSound(); setPlaying(''); }, []);
  const toggle = useCallback((sound) => {
    if (sound === playing) stop();
    else setPlaying(playSound(sound) ? sound : '');
  }, [playing, stop]);

  useEffect(() => {
    const ended = () => setPlaying('');
    const hidden = () => { if (document.visibilityState === 'hidden') stop(); };
    window.addEventListener(SOUND_END_EVENT, ended);
    window.addEventListener('pagehide', stop);   // إعادة تحميل الصفحة لا تفكّ المكوّن
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener(SOUND_END_EVENT, ended);
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', hidden);
      stopSound();
    };
  }, [stop]);

  return { playing, toggle, stop };
}
