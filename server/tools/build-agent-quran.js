// يبني agent/quran.json من نصّ المصحف في التطبيق: [[سورة، آية، نصّ]…] وأسماء السور.
// الخادم يُرفع وحده (scp)، فلا يقرأ src/ مباشرة. أعِد التشغيل إن تغيّر نصّ المصحف:
//   node tools/build-agent-quran.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QURAN_VERSES } from '../../src/data/quranVerses.js';
import { SURAH_METADATA } from '../../src/data/quranConstants.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'agent', 'quran.json');
const data = {
  surahs: SURAH_METADATA.map((s) => s.name),
  verses: QURAN_VERSES.map((v) => [v.s, v.a, v.t]),
};
fs.writeFileSync(out, JSON.stringify(data));
console.log(`agent/quran.json: ${data.verses.length} آية، ${data.surahs.length} سورة`);
