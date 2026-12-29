import { zoneOffset } from '../../src/utils/sayeghTimes.js';

const clock = (ms, tz) => {
  const t = new Date(ms + zoneOffset(tz, ms) * 3600000);
  return `${String(t.getUTCHours() % 12 || 12).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
};
const minutes = (text) => (Number(text.slice(0, 2)) % 12) * 60 + Number(text.slice(3));

/** Minutes from the site's time to ours on a 12-hour dial, -360…360 */
const gap = (ours, site) => ((minutes(ours) - minutes(site) + 1080) % 720) - 360;

/** [{ id, ours, site, off }] for every time on the page */
export function compareDay(ours, site, tz) {
  return Object.entries(site).map(([id, text]) => {
    const mine = ours[id] == null ? null : clock(ours[id], tz);
    return { id, ours: mine, site: text, off: mine === null ? null : gap(mine, text) };
  });
}

export const ALLOWED_MINUTES = 1;
/** The moon is shown but does not fail the check: near midnight the site names the evening before */
const counts = (row) => !row.id.startsWith('moon');

/** { total, same, near, bad: [row] } for the prayer times alone */
export function verdict(rows) {
  const prayer = rows.filter(counts);
  const bad = prayer.filter((r) => r.off === null || Math.abs(r.off) > ALLOWED_MINUTES);
  const same = prayer.filter((r) => r.off === 0).length;
  return { total: prayer.length, same, near: prayer.length - same - bad.length, bad };
}
