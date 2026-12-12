// تجربة المساعد من الطرفية بمفتاح حقيقي، دون الخادم ودون حساب:
//   GEMINI_API_KEY_FILE=/path/key.txt node tools/agent-try.js "آيات الصبر في البقرة" [model|auto] [minimal|low|medium|high]
// المفتاح يُقرأ من الملفّ ولا يُطبع. المكتبة تُستعمل إن وُجدت data/library/library.db.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadQuran } from '../agent/quranIndex.js';
import { runWithModel } from '../agent/agentLoop.js';
import { DEFAULT_SETTINGS } from '../agent/agentStore.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const keyFile = process.env.GEMINI_API_KEY_FILE;
const apiKey = (process.env.GEMINI_API_KEY || (keyFile ? fs.readFileSync(keyFile, 'utf8') : '')).trim();
if (!apiKey) { console.error('ضع GEMINI_API_KEY_FILE'); process.exit(1); }
const question = process.argv[2] || 'كم مرة وردت كلمة الصبر في سورة البقرة؟';
const model = process.argv[3] || DEFAULT_SETTINGS.model;
const thinkingLevel = process.argv[4] ?? DEFAULT_SETTINGS.thinkingLevel;

const dbFile = path.join(here, '..', 'data', 'library', 'library.db');
let db = null;
const openLibrary = async () => {
  if (!db && fs.existsSync(dbFile)) db = new (await import('node:sqlite')).DatabaseSync(dbFile, { readOnly: true });
  return db;
};

const started = Date.now();
const out = await runWithModel({ apiKey, model, thinkingLevel, question, ctx: { quran: loadQuran(), library: fs.existsSync(dbFile), openLibrary } });
console.log(`النموذج: ${out.model} · تفكير ${thinkingLevel || 'افتراضي'} · ${out.rounds} جولات · ${((Date.now() - started) / 1000).toFixed(1)} ث · رموز ${out.usage.input}/${out.usage.output}\n`);
console.log(out.answer, '\n');
out.verses.forEach((v) => console.log(`📖 ${v.surah} ${v.a}: ${v.text}`));
out.passages.forEach((p) => console.log(`📚 ${p.book} · ${p.chapter || ''} (#${p.id})`));
