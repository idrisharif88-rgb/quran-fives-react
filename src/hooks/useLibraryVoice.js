import { useCallback, useEffect, useRef, useState } from 'react';
import { readVoice, saveVoice } from '../utils/libraryVoiceApi';
import { useShelf } from '../components/Library/libraryShelf';

// مشغّل «استمع» في قارئ المكتبة: يجلب قطع المقطع، ويقرأ كل قطعة بصوت Gemini، ويجهّز قطعتين بعدها
// (ثم أوّل المقطع التالي nextId) أثناء قراءة الحالية. عند آخر قطعة يستدعي onFinished: القارئ ينتقل إلى التالي ويعيد رقمه فتتابع
// القراءة فيه، أو يعيد null في آخر الكتاب فيُغلق المشغّل.
// status: idle | loading | playing | paused | error
const SPEEDS = [1, 1.25, 1.5, 0.75];

export default function useLibraryVoice({ passageId, nextId, onFinished }) {
  const { voice: voiceApi } = useShelf();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle');
  const [chunks, setChunks] = useState(null);
  const [cur, setCur] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [voice, setVoiceState] = useState(readVoice);
  const [error, setError] = useState('');

  const audioRef = useRef(null);
  const urls = useRef(new Map());        // رقم القطعة → صوتها (soundStream)
  const ctrl = useRef(null);
  const prepared = useRef('');           // المقطع التالي الذي جُهّز أوّله
  const live = useRef({ passageId, chunks: null, cur: 0, voice, speed, nextId, onFinished, voiceApi });
  // آخر القيم لمستمعي الصوت (onended) والطلبات — تُحدَّث بعد كل عرض، قبل تأثير المقطع الجديد
  useEffect(() => { Object.assign(live.current, { voice, speed, nextId, onFinished }); });

  const audio = () => {
    if (!audioRef.current) audioRef.current = new Audio();
    return audioRef.current;
  };

  const clearUrls = () => {
    for (const u of urls.current.values()) u.then((x) => x.release(), () => {});
    urls.current.clear();
  };

  const reset = useCallback(() => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    audioRef.current?.pause();
    clearUrls();
  }, []);

  const chunkUrl = (n) => {
    if (!urls.current.has(n)) {
      const { passageId: id, voice: v, chunks: list } = live.current;
      const p = live.current.voiceApi.fetchVoiceChunk(id, n, v, list[n], ctrl.current.signal);
      p.catch(() => urls.current.delete(n));
      urls.current.set(n, p);
    }
    return urls.current.get(n);
  };

  const fail = (e) => {
    if (e?.name === 'AbortError') return;
    setError(e?.kind || 'error');
    setStatus('error');
  };

  const prepareNext = () => {
    const { nextId: id, voice: v } = live.current;
    const key = `${id}|${v}`;
    if (!id || prepared.current === key) return;
    prepared.current = key;
    live.current.voiceApi.prepareVoice(id, v, ctrl.current.signal);
  };

  const playAt = useCallback(async (n) => {
    const list = live.current.chunks;
    if (!list) return;
    if (n >= list.length) {
      const next = live.current.onFinished?.();
      if (next) live.current.begin(next); else live.current.close();
      return;
    }
    live.current.cur = n;
    setCur(n);
    setStatus('loading');
    try {
      const signal = ctrl.current.signal;
      const first = chunkUrl(n);
      if (n + 1 < list.length) chunkUrl(n + 1);   // معها لا بعدها: الأولى قصيرة
      let sound = await first;
      if (sound.failed()) { urls.current.delete(n); sound = await chunkUrl(n); }   // انقطع وهو يُجهَّز
      if (signal.aborted || live.current.cur !== n) return;
      const a = audio();
      a.src = sound.url();
      a.onerror = () => { if (sound.failed()) { urls.current.delete(n); fail(); } };
      a.playbackRate = live.current.speed;
      a.onended = () => live.current.playAt(live.current.cur + 1);
      await a.play();
      setStatus('playing');
      if (n + 2 < list.length) chunkUrl(n + 2); else prepareNext();
    } catch (e) { fail(e); }
  }, []);

  useEffect(() => { live.current.playAt = playAt; }, [playAt]);

  const begin = useCallback(async (id) => {
    reset();
    live.current.passageId = id;
    setError('');
    setStatus('loading');
    setChunks(null);
    live.current.chunks = null;
    try {
      const plan = await live.current.voiceApi.fetchVoicePlan(id, ctrl.current.signal);
      live.current.chunks = plan.chunks;
      setChunks(plan.chunks);
      playAt(0);
    } catch (e) { fail(e); }
  }, [reset, playAt]);

  const start = () => { setOpen(true); begin(passageId); };

  const toggle = () => {
    const a = audioRef.current;
    if (status === 'playing') { a?.pause(); setStatus('paused'); }
    else if (status === 'paused' && a) { a.play().then(() => setStatus('playing'), fail); }
    else if (status === 'error') { if (live.current.chunks) playAt(live.current.cur); else begin(live.current.passageId); }
  };

  const jump = (d) => {
    const list = live.current.chunks;
    if (!list) return;
    audioRef.current?.pause();
    playAt(Math.max(0, Math.min(list.length - 1, live.current.cur + d)));
  };

  const close = useCallback(() => { reset(); setOpen(false); setStatus('idle'); setChunks(null); live.current.chunks = null; setError(''); }, [reset]);
  useEffect(() => { Object.assign(live.current, { begin, close }); }, [begin, close]);

  const nextSpeed = () => {
    const s = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(s);
    live.current.speed = s;
    if (audioRef.current) audioRef.current.playbackRate = s;
  };

  // تبديل الصوت: القطعة الحالية تُعاد بالصوت الجديد
  const setVoice = (v) => {
    saveVoice(v);
    setVoiceState(v);
    live.current.voice = v;
    if (!live.current.chunks) return;
    const n = live.current.cur;
    reset();
    playAt(n);
  };

  // مقطع جديد (التالي تلقائياً أو بالأسهم) والمشغّل مفتوح: يبدأ قراءته

  // الخروج من القارئ يوقف الصوت ويحرّر الذاكرة
  useEffect(() => () => {
    ctrl.current?.abort();
    audioRef.current?.pause();
    for (const u of urls.current.values()) u.then((x) => x.release(), () => {});
  }, []);

  return { open, status, chunks, cur, speed, voice, error, start, toggle, jump, close, nextSpeed, setVoice };
}
