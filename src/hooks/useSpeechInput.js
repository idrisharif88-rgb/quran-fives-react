import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

// الكلام → نصّ على الهاتف نفسه: في التطبيق خدمة أندرويد (الإضافة الأصلية — npx cap sync قبل الـAPK)،
// وفي الموقع SpeechRecognition في المتصفح إن وُجد. الصوت لا يُرسل إلى خادمنا، النصّ وحده.
const LANG = 'ar-SA';
const native = Capacitor.isNativePlatform();
const WebSR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export default function useSpeechInput() {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const webRef = useRef(null);
  const supported = native || Boolean(WebSR);

  useEffect(() => () => {
    if (native) { SpeechRecognition.stop().catch(() => {}); SpeechRecognition.removeAllListeners().catch(() => {}); }
    webRef.current?.abort();
  }, []);

  const start = useCallback(async () => {
    setText('');
    setError('');
    if (native) {
      try {
        let perm = await SpeechRecognition.checkPermissions();
        if (perm.speechRecognition !== 'granted') perm = await SpeechRecognition.requestPermissions();
        if (perm.speechRecognition !== 'granted') { setError('اسمح للتطبيق باستعمال الميكروفون'); return false; }
        if (!(await SpeechRecognition.available()).available) { setError('خدمة تحويل الكلام غير متوفرة على هذا الهاتف'); return false; }
        await SpeechRecognition.removeAllListeners();
        await SpeechRecognition.addListener('partialResults', (d) => { if (d.matches?.[0]) setText(d.matches[0]); });
        await SpeechRecognition.addListener('listeningState', (d) => setListening(d.status === 'started'));
        setListening(true);
        await SpeechRecognition.start({ language: LANG, partialResults: true, popup: false, maxResults: 1 });
        return true;
      } catch {
        setListening(false);
        setError('تعذّر تشغيل الميكروفون');
        return false;
      }
    }
    if (!WebSR) { setError('المتصفح لا يدعم الكلام — اكتب سؤالك'); return false; }
    const rec = new WebSR();
    rec.lang = LANG;
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => setText(Array.from(e.results).map((r) => r[0].transcript).join(' '));
    rec.onerror = (e) => { if (e.error !== 'aborted') setError(e.error === 'not-allowed' ? 'اسمح للموقع باستعمال الميكروفون' : 'لم أسمع شيئاً'); };
    rec.onend = () => setListening(false);
    webRef.current = rec;
    setListening(true);
    rec.start();
    return true;
  }, []);

  // الإيقاف لا يُنتظر: خدمة أندرويد قد لا تردّ إن كانت توقّفت وحدها بعد الصمت
  const stop = useCallback(() => {
    setListening(false);
    if (native) SpeechRecognition.stop().catch(() => {});
    else webRef.current?.stop();
  }, []);

  const cancel = useCallback(() => {
    stop();
    setText('');
    setError('');
  }, [stop]);

  return { supported, listening, text, error, start, stop, cancel };
}
