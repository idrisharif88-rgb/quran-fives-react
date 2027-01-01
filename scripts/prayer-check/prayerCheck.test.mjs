import { expect, it } from 'vitest';
import { REQUIRED, pageDay, parseTimes, siteTimes } from './siteTimes.mjs';
import { compareDay, verdict } from './compare.mjs';

const at = (iso) => Date.parse(`2026-12-30T${iso}:00+03:00`);

it('reads the times beside their labels, and the date of the page', () => {
  const html = `<p>December 30 2026</p><script>غروب</script><b>أذان المغرب</b>
    <b>05:57</b><i>05:42</i><i>غروب</i><i>06:45</i><i>أول فضيلة العشاء</i><b>أذان الظهر</b><b>12:07</b><i>12:05</i><i>الزوال</i>`;
  expect(parseTimes(html)).toEqual({ maghrib: '05:57', sunset: '05:42', isha: '06:45', dhuhr: '12:07', zawal: '12:05' });
  expect(pageDay(html)).toBe('2026-12-30');
  expect(pageDay('<p>Loading</p>')).toBe(null);
});

it('one minute passes, two fail, across 12 o’clock too; a missing time fails; the moon never does', () => {
  const ours = { sunset: at('17:42'), isha: at('18:46'), zawal: at('12:00'), fajr: at('05:14'), asr: null, moonset: at('23:56') };
  const rows = compareDay(ours, { sunset: '05:42', isha: '06:45', zawal: '11:59', fajr: '05:12', asr: '03:18', moonset: '23:16' }, 'Asia/Aden');
  expect(rows.map((r) => r.off)).toEqual([0, 1, 1, 2, null, 40]);
  expect(verdict(rows)).toMatchObject({ total: 5, same: 1, near: 2 });
  expect(verdict(rows).bad.map((r) => r.id)).toEqual(['fajr', 'asr']);
});

it('the site’s form stuck on last year: asks that way, and trusts only the date on the page', async () => {
  const labels = ['غروب', 'أول فضيلة العشاء', 'منتصف الليل', 'السحر', 'الزوال', 'أول فضيلة العصر', 'آخر فضيلة الظهر', 'العصر', 'الإمساك', 'أذان الفجر', 'آخر فضيلة الصبح', 'شروق'];
  const page = (date) => `<p>${date}</p>${['أذان المغرب', 'أذان الظهر', 'صلاة الصبح'].map((l) => `<b>${l}</b><b>05:00</b>`).join('')}${labels.map((l) => `<i>05:00</i><i>${l}</i>`).join('')}<i>15:36</i><i>شروق القمر</i>`;
  const site = (pages) => async (asked) => pages[asked] ?? '<p>Loading</p>';
  expect(Object.keys(await siteTimes('2027-01-01', {}, site({ '2026-01-01': page('January 1 2027') })))).toHaveLength(REQUIRED.length);
  await expect(siteTimes('2027-01-01', {}, site({ '2026-01-01': page('January 1 2026') }))).rejects.toThrow('did not show 2027-01-01');
});
