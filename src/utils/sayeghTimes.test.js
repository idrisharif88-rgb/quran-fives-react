import { describe, expect, it } from 'vitest';
import { clockText, cityDay, leftText, prayerTimes, zoneOffset } from './sayeghTimes';
import { channelFor, nextPrayer, normalizePrayer, prayerSchedule } from './prayerAlerts';
import { CITIES, cityByName } from '../constants/prayerCities';
import { PRAYER_SLOTS } from '../constants/prayerSlots';

const sanaa = cityByName('صنعاء');
const at = (iso) => Date.parse(iso);

describe('prayer times', () => {
  it('follows the Sayegh rules between the times', () => {
    const t = prayerTimes('2026-12-29', sanaa);
    const min = (a, b) => (t[b] - t[a]) / 60000;
    expect(min('imsak', 'fajr')).toBe(5);
    expect(min('zawal', 'dhuhr')).toBe(2);
    expect(min('sunset', 'maghrib')).toBe(15);
    const order = ['imsak', 'fajr', 'subh', 'subhEnd', 'sunrise', 'zawal', 'dhuhr', 'asrFadl', 'dhuhrEnd', 'asr', 'sunset', 'maghrib', 'isha', 'midnight', 'sahar'];
    expect([...order].sort((a, b) => t[a] - t[b])).toEqual(order);
  });

  it('the moon matches the site to the minute', () => {
    const t = prayerTimes('2026-12-29', sanaa);
    expect(clockText(t.moonrise, sanaa.tz)).toBe('11:14 م');
    expect(clockText(t.moonset, sanaa.tz)).toBe('10:51 ص');
  });

  it('summer time and the city clock', () => {
    expect(zoneOffset('Asia/Aden', at('2026-07-01T00:00:00Z'))).toBe(3);
    expect(zoneOffset('Europe/Berlin', at('2026-07-01T00:00:00Z'))).toBe(2);
    expect(zoneOffset('Europe/Berlin', at('2026-12-01T00:00:00Z'))).toBe(1);
    expect(zoneOffset('Asia/Tehran', at('2026-12-01T00:00:00Z'))).toBe(3.5);
    expect(cityDay(sanaa, at('2026-12-29T22:00:00Z'))).toBe('2026-12-30');
  });

  it('a time that never comes is «—», not a wrong hour', () => {
    const t = prayerTimes('2026-06-21', cityByName('ستوكهولم'));
    expect([t.fajr, t.imsak, t.midnight, t.isha]).toEqual([null, null, null, null]);
    expect(clockText(t.fajr, 'Europe/Stockholm')).toBe('—');
    expect(t.sunrise).toBeLessThan(t.dhuhr);
  });

  it('every city has a valid zone and noon near midday', () => {
    expect(new Set(CITIES.map((c) => c.name)).size).toBe(CITIES.length);
    for (const c of CITIES) {
      const noon = prayerTimes('2026-12-29', c).zawal;
      const hour = ((noon / 3600000 + zoneOffset(c.tz, noon)) % 24);
      expect(hour, c.name).toBeGreaterThan(11);
      expect(hour, c.name).toBeLessThan(14.1);
    }
  });

  it('says what is left', () => {
    expect(leftText(134 * 60000)).toBe('بعد 2 س و 14 د');
    expect(leftText(30000)).toBe('بعد 1 د');
  });
});

describe('prayer alerts', () => {
  const now = at('2026-12-29T15:00:00Z');   // 18:00 في صنعاء

  it('starts with a notice at the five prayers in Sanaa', () => {
    const s = normalizePrayer(null);
    expect(s.city).toBe('صنعاء');
    const { alerts, channels } = prayerSchedule(s, now);
    // الرسالة: اسم الوقت وساعته بتوقيت المدينة، بلا اسم المدينة
    for (const a of alerts) expect(a).toMatchObject({ card: true, text: clockText(a.at, cityByName(s.city).tz) });
    expect(alerts[0].text).toMatch(/^\d{1,2}:\d{2}/);
    expect(channels.map((c) => c.id)).toEqual(['prayer-note-calm']);
    expect(alerts.every((a) => a.at > now && !a.exact)).toBe(true);
    expect(new Set(alerts.map((a) => a.id)).size).toBe(alerts.length);
  });

  it('every time on, two weeks: unique ids, inside the range kept for prayer', () => {
    const all = Object.fromEntries(PRAYER_SLOTS.map((x) => [x.id, 'alarm']));
    const { alerts } = prayerSchedule(normalizePrayer({ alerts: all }), now);
    const ids = alerts.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.min(...ids)).toBeGreaterThanOrEqual(9400);
    expect(Math.max(...ids)).toBeLessThan(9680);
    expect(alerts.length).toBeLessThan(260);
  });

  it('midnight of the running night is still scheduled after 12', () => {
    const late = at('2026-12-29T20:00:00Z');
    const { alerts } = prayerSchedule(normalizePrayer({ alerts: { sahar: 'alarm' } }), late);
    expect(alerts[0].at - late).toBeLessThan(6 * 3600000);
  });

  it('adhan, alarm and phone tones each get their own channel; no adhan file means a notice', () => {
    const s = normalizePrayer({ voice: 'a4', alerts: { fajr: 'adhan', sunrise: 'alarm', asr: 'note' }, tones: { sunrise: 'birds', asr: 'phone' } });
    const of = (id, has) => channelFor(s, PRAYER_SLOTS.find((x) => x.id === id), has);
    expect(of('fajr')).toMatchObject({ id: 'prayer-adhan-a4', alarm: true, sound: 'adhan_4' });
    expect(of('fajr', () => false)).toMatchObject({ id: 'prayer-note-calm', alarm: false });
    expect(of('sunrise')).toMatchObject({ id: 'prayer-alarm-birds', alarm: true, sound: 'tone_birds' });
    expect(of('asr')).toMatchObject({ id: 'prayer-note-phone-asr', sound: '' });
  });

  it('finds the next time, tomorrow too', () => {
    expect(nextPrayer(sanaa, now).slot.id).toBe('isha');
    expect(nextPrayer(sanaa, at('2026-12-29T22:30:00Z')).slot.id).toBe('fajr');
  });

  it('drops broken settings', () => {
    expect(normalizePrayer({ city: 'x', voice: 'z', alerts: { fajr: 'loud', asr: 'off' }, tones: { asr: 'q' } }))
      .toEqual({ city: 'صنعاء', voice: 'a1', alerts: { asr: 'off' }, tones: {} });
  });
});
