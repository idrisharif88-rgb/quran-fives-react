import fs from 'node:fs/promises';
import path from 'node:path';

// إعدادات المساعد (النموذج والحدّ اليومي) واستهلاكه لكل حساب: data/agent/.
// الاستهلاك ملفّ لكل شهر، فالفوترة لاحقاً تقرأ الشهر كما هو.
export const DEFAULT_SETTINGS = { model: 'auto', dailyLimit: 20, thinkingLevel: 'low' };

const today = (now = new Date()) => now.toISOString().slice(0, 10);

export function createAgentStore(dataDir) {
  const dir = path.join(dataDir, 'agent');
  let queue = Promise.resolve();
  // الكتابات بالترتيب: سؤالان في اللحظة نفسها لا يمحو أحدهما عدّ الآخر
  const serial = (fn) => (queue = queue.then(fn, fn));

  async function readJson(file, fallback) {
    try { return JSON.parse(await fs.readFile(path.join(dir, file), 'utf8')); } catch { return fallback; }
  }
  async function writeJson(file, value) {
    await fs.mkdir(dir, { recursive: true });
    const target = path.join(dir, file);
    await fs.writeFile(`${target}.tmp`, JSON.stringify(value));
    await fs.rename(`${target}.tmp`, target);
  }

  const settings = async () => ({ ...DEFAULT_SETTINGS, ...(await readJson('settings.json', {})) });
  const saveSettings = (next) => serial(async () => {
    const merged = { ...(await settings()), ...next };
    await writeJson('settings.json', merged);
    return merged;
  });

  const monthFile = (day) => `usage-${day.slice(0, 7)}.json`;
  const usedToday = async (user, now = new Date()) => {
    const day = today(now);
    return (await readJson(monthFile(day), { users: {} })).users[user]?.days?.[day] || 0;
  };
  // models: { [نموذج]: { input, output } } — لكل نموذج سعره، فالمجموع وحده لا يعطي التكلفة
  const record = (user, { input = 0, output = 0, models = {} }, now = new Date()) => serial(async () => {
    const day = today(now);
    const file = monthFile(day);
    const month = await readJson(file, { users: {} });
    const u = (month.users[user] ??= { questions: 0, input: 0, output: 0, days: {} });
    u.questions += 1;
    u.input += input;
    u.output += output;
    u.days[day] = (u.days[day] || 0) + 1;
    month.models ??= {};
    for (const [id, t] of Object.entries(models)) {
      const m = (month.models[id] ??= { input: 0, output: 0 });
      m.input += t.input || 0;
      m.output += t.output || 0;
    }
    await writeJson(file, month);
  });
  // الشهر الحالي: مجموع الحسابات وكل حساب
  const usage = async (now = new Date()) => {
    const { users, models = {} } = await readJson(monthFile(today(now)), { users: {} });
    const list = Object.entries(users).map(([user, u]) => ({ user, questions: u.questions, input: u.input, output: u.output }));
    const total = list.reduce((t, u) => ({ questions: t.questions + u.questions, input: t.input + u.input, output: t.output + u.output }), { questions: 0, input: 0, output: 0 });
    return { month: today(now).slice(0, 7), total, models, users: list.sort((a, b) => b.questions - a.questions) };
  };

  return { settings, saveSettings, usedToday, record, usage };
}
