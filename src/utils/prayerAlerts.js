import { cityByName, DEFAULT_CITY } from '../constants/prayerCities';
import { ADHAN_VOICES, ALERT_TONES, ALERT_TYPES, PRAYER_SLOTS } from '../constants/prayerSlots';
import { cityDay, clockText, prayerTimes } from './sayeghTimes';

// إعدادات «مواقيت الصلاة» وتنبيهاتها. منطق صرف. تُزامَن (PREFERENCE_KEYS).
export const PRAYER_KEY = 'quran-fives-prayer-times-v1';
const DAYS_AHEAD = 14;    // تُجدَّد عند كل فتح
const BASE_ID = 9400;     // 9400–9679: 14 يوماً × 20
const START = { fajr: 'note', dhuhr: 'note', asr: 'note', maghrib: 'note', isha: 'note' };

/** { city, voice, alerts: { وقت: نوع }, tones: { وقت: نغمة } } */
export function normalizePrayer(raw) {
  const pick = (from, valid) => Object.fromEntries(PRAYER_SLOTS.map((s) => [s.id, from?.[s.id]]).filter(([, v]) => valid(v)));
  return {
    city: cityByName(raw?.city ?? DEFAULT_CITY).name,
    voice: ADHAN_VOICES.some((v) => v.id === raw?.voice) ? raw.voice : ADHAN_VOICES[0].id,
    alerts: raw?.alerts ? pick(raw.alerts, (v) => v in ALERT_TYPES) : START,
    tones: pick(raw?.tones, (v) => ALERT_TONES.some((t) => t.id === v)),
  };
}

export const typeOf = (settings, slot) => settings.alerts[slot] || 'off';
export const toneOf = (settings, slot) => settings.tones[slot] || ALERT_TONES[0].id;

/** القناة التي يصدر منها صوت هذا الوقت: { id, name, alarm, sound }. لا أذان بلا ملفّه: يصير إشعاراً */
export function channelFor(settings, slot, hasSound = () => true) {
  const type = typeOf(settings, slot.id);
  if (type === 'adhan') {
    const voice = ADHAN_VOICES.find((v) => v.id === settings.voice);
    if (hasSound(voice.sound)) return { id: `prayer-adhan-${voice.id}`, name: `أذان ${voice.name}`, alarm: true, sound: voice.sound };
  }
  const alarm = type === 'alarm';
  const tone = ALERT_TONES.find((t) => t.id === toneOf(settings, slot.id));
  const label = alarm ? 'منبّه' : 'إشعار';
  if (tone.id === 'phone') return { id: `prayer-${alarm ? 'alarm' : 'note'}-phone-${slot.id}`, name: `${label} ${slot.name}`, alarm, sound: '' };
  return { id: `prayer-${alarm ? 'alarm' : 'note'}-${tone.id}`, name: `${label} المواقيت: ${tone.name}`, alarm, sound: tone.sound };
}

/** { channels, alerts } للأيام القادمة */
export function prayerSchedule(settings, now = Date.now(), hasSound) {
  const city = cityByName(settings.city);
  const active = PRAYER_SLOTS.map((slot, k) => ({ slot, k, type: typeOf(settings, slot.id) })).filter((x) => x.type !== 'off');
  const channels = new Map();
  const alerts = [];
  if (!active.length) return { channels: [], alerts };
  for (let d = -1; d < DAYS_AHEAD - 1; d++) {   // أمس أيضاً: منتصف ليلته وسحرها قد يأتيان بعد الآن
    const day = cityDay(city, now, d);
    const times = prayerTimes(day, city);
    const row = (Date.parse(day) / 86400000) % DAYS_AHEAD;
    for (const { slot, k, type } of active) {
      const at = times[slot.id];
      if (at === null || at <= now) continue;
      const channel = channelFor(settings, slot, hasSound);
      channels.set(channel.id, channel);
      alerts.push({
        id: BASE_ID + row * 20 + k, at, channel: channel.id, title: slot.name, text: clockText(at, city.tz),
        exact: type !== 'note', insistent: type === 'alarm', open: 'prayer', card: true,   // AlertCard.java
      });
    }
  }
  return { channels: [...channels.values()], alerts };
}

const NEXT = PRAYER_SLOTS.filter((s) => s.main || s.next);
/** { slot, at } أقرب وقت من الأوقات الكبرى، ولو من ليلة أمس أو من الغد */
export function nextPrayer(city, now = Date.now()) {
  let best = null;
  for (const d of [-1, 0, 1]) {
    const times = prayerTimes(cityDay(city, now, d), city);
    for (const slot of NEXT) {
      const at = times[slot.id];
      if (at !== null && at > now && (!best || at < best.at)) best = { slot, at };
    }
  }
  return best;
}
