// Reads one day of times from taqwimalsayegh.com, as its own «change date» form asks for it.
const SITE = 'https://taqwimalsayegh.com';
const AGENT = { 'User-Agent': 'Mozilla/5.0 (compatible; prayer-times-check)' };

// The three big times come after their label on the page, the others before it.
const AFTER_LABEL = { 'أذان المغرب': 'maghrib', 'أذان الظهر': 'dhuhr', 'صلاة الصبح': 'subh' };
const BEFORE_LABEL = {
  'غروب': 'sunset', 'أول فضيلة العشاء': 'isha', 'منتصف الليل': 'midnight', 'السحر': 'sahar', 'الزوال': 'zawal',
  'أول فضيلة العصر': 'asrFadl', 'آخر فضيلة الظهر': 'dhuhrEnd', 'العصر': 'asr', 'الإمساك': 'imsak', 'أذان الفجر': 'fajr',
  'آخر فضيلة الصبح': 'subhEnd', 'شروق': 'sunrise', 'غروب القمر': 'moonset', 'شروق القمر': 'moonrise',
};
/** The moon rises or sets on most days, not all; everything else must be on the page */
export const REQUIRED = [...Object.values(AFTER_LABEL), ...Object.values(BEFORE_LABEL)].filter((id) => !id.startsWith('moon'));

/** Page HTML → { fajr: '05:12', … } on a 12-hour clock with no am/pm, as the site writes it */
export function parseTimes(html) {
  const words = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n')
    .split('\n').map((w) => w.trim()).filter(Boolean);
  const isTime = (w) => /^\d{1,2}:\d{2}$/.test(w ?? '');
  const times = {};
  words.forEach((word, i) => {
    if (AFTER_LABEL[word] && isTime(words[i + 1])) times[AFTER_LABEL[word]] = words[i + 1].padStart(5, '0');
    if (BEFORE_LABEL[word] && isTime(words[i - 1])) times[BEFORE_LABEL[word]] = words[i - 1].padStart(5, '0');
  });
  return times;
}

async function ask(url, headers) {
  const res = await fetch(url, { headers: { ...AGENT, ...headers }, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`the site answered ${res.status}`);
  return res;
}

/** The date written on the page («December 30 2026») → '2026-12-30' */
export function pageDay(html) {
  const found = html.replace(/<[^>]+>/g, ' ').match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\s+(\d{4})\b/);
  return found ? new Date(`${found[1]} ${found[2]} ${found[3]} UTC`).toISOString().slice(0, 10) : null;
}

/** One day ('2026-12-30') → times. Each day needs a new session: within one, the site repeats the first day. */
export async function siteTimes(day, { lat, lon, tz }) {
  const home = await ask(SITE);
  const cookie = home.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const token = (await home.text()).match(/(?:csrf-token" content="|csrfToken = ['"]|name="_token" value=")(\w{30,})/)?.[1];
  if (!token) throw new Error('the site has no form token: its page has changed');
  const query = new URLSearchParams({ country: 'Yemen', city: 'Sanaa', currentTime: day, latitude: lat, longitude: lon, timezone: tz, _token: token });
  const html = await (await ask(`${SITE}/home/post?${query}`, { Cookie: cookie })).text();
  if (pageDay(html) !== day) throw new Error(`asked for ${day}, the site showed ${pageDay(html)}`);
  const times = parseTimes(html);
  const missing = REQUIRED.filter((id) => !times[id]);
  if (missing.length) throw new Error(`not found on the page: ${missing.join(', ')}`);
  return times;
}
