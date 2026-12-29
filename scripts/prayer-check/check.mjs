// «Prayer times check»: today's times in Sanaa, the app's beside taqwimalsayegh.com's.
// One minute apart is normal (a few seconds on either side of a minute). Exit 1: more than that, or the site could not be read.
import { cityDay, prayerTimes } from '../../src/utils/sayeghTimes.js';
import { cityByName, DEFAULT_CITY } from '../../src/constants/prayerCities.js';
import { PRAYER_SLOTS } from '../../src/constants/prayerSlots.js';
import { siteTimes } from './siteTimes.mjs';
import { ALLOWED_MINUTES, compareDay, verdict } from './compare.mjs';

const TRIES = 3;
const WAIT_MS = 5000;

async function readSite(day, city) {
  for (let n = 1; ; n++) {
    try { return await siteTimes(day, city); } catch (e) {
      if (n === TRIES) throw e;
      await new Promise((r) => { setTimeout(r, WAIT_MS); });
    }
  }
}

const city = cityByName(DEFAULT_CITY);
const day = process.argv[2] || cityDay(city);
const github = (text) => (process.env.GITHUB_ACTIONS ? `::error::${text}` : text);
try {
  const rows = compareDay(prayerTimes(day, city), await readSite(day, city), city.tz);
  const name = (id) => PRAYER_SLOTS.find((s) => s.id === id)?.name ?? id;
  const order = (row) => PRAYER_SLOTS.findIndex((s) => s.id === row.id);
  const mark = (row) => (row.off === 0 ? '✔ same' : `${Math.abs(row.off ?? 0) <= ALLOWED_MINUTES && row.off !== null ? '≈' : '✖'} ${row.off === null ? 'not in the app' : `${row.off > 0 ? '+' : ''}${row.off} min`}`);
  console.log(`  ${day} — Sanaa        app    site`);
  for (const row of rows.sort((a, b) => order(a) - order(b))) console.log(`  ${row.ours ?? '  —  '}  ${row.site}  ${mark(row)}  ${name(row.id)}`);
  const result = verdict(rows);
  console.log(`\n  ${result.same} of ${result.total} the same, ${result.near} one minute apart`);
  if (result.bad.length) {
    console.log(github(`Prayer times differ from the site by more than a minute on ${day}: ${result.bad.map((r) => `${r.id} (app ${r.ours}, site ${r.site})`).join(', ')}`));
    process.exitCode = 1;
  }
} catch (e) {
  console.log(github(`The prayer times were not compared on ${day}: ${e.message}`));
  process.exitCode = 1;
}
