#!/usr/bin/env node
// ينسخ محتوى التطبيق المضمّن (خواص السور، الأحراز والتعاويذ، فقهيات) إلى server/agent/content
// كي يقرأه المساعد. أعد تشغيله بعد تعديل ملفات src/data:  node server/tools/build-agent-content.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '..', '..', 'src', 'data');
const out = path.join(here, '..', 'agent', 'content');
fs.mkdirSync(out, { recursive: true });

const virtues = JSON.parse(fs.readFileSync(path.join(src, 'surahVirtues.json'), 'utf8')).map(({ s, a, t, p }) => ({ s, a, t, p }));
const amulets = JSON.parse(fs.readFileSync(path.join(src, 'amulets.json'), 'utf8')).map(({ title, use, how, verses, p }) => ({ title, use, how, verses, p }));
const { FIQH_DATA } = await import(pathToFileURL(path.join(src, 'fiqhData.js')));
const fiqh = FIQH_DATA.map(({ id, imam, question, answer, source }) => ({ id, imam, question, answer, source }));

for (const [name, data] of Object.entries({ virtues, amulets, fiqh })) {
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(data));
  console.log(`${name}: ${data.length}`);
}
