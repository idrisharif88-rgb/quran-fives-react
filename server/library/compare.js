// يقارن قاعدة مكتبة جديدة بالحالية قبل استبدالها (fetch-books.sh).
// الاستعمال: node library/compare.js <الحالية.db> <الجديدة.db>
// يخرج بـ 1 إن ضاع كتاب، أو نقصت مقاطع كتاب أو المجموع أكثر من 5%: محوّل معطوب لا يصل للمستخدمين.
// الزيادة مقبولة دائماً (كتب جديدة أو تقسيم أدقّ). بلا قاعدة حالية لا شيء يُقارن.
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const MAX_DROP = 0.05;

export function bookCounts(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare(`SELECT b.uri, b.title, COUNT(p.id) AS n FROM book b
      LEFT JOIN passage p ON p.book_id = b.id GROUP BY b.id`).all();
    return new Map(rows.map((r) => [r.uri, { title: r.title, n: r.n }]));
  } finally {
    db.close();
  }
}

// { ok, problems: [نصّ], total: { old, next } }
export function compareLibraries(oldCounts, newCounts, maxDrop = MAX_DROP) {
  const problems = [];
  let oldTotal = 0;
  let newTotal = 0;
  for (const [uri, { title, n }] of oldCounts) {
    oldTotal += n;
    const next = newCounts.get(uri);
    if (!next) problems.push(`ضاع كتاب: ${title}`);
    else if (next.n < n * (1 - maxDrop)) problems.push(`نقص ${title}: ${n} ← ${next.n} مقطعاً`);
  }
  for (const { n } of newCounts.values()) newTotal += n;
  if (newTotal < oldTotal * (1 - maxDrop)) problems.push(`نقص المجموع: ${oldTotal} ← ${newTotal} مقطعاً`);
  return { ok: problems.length === 0, problems, total: { old: oldTotal, next: newTotal } };
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  const [current, next] = process.argv.slice(2);
  if (!next) {
    console.error('node library/compare.js <الحالية.db> <الجديدة.db>');
    process.exit(2);
  }
  if (!fs.existsSync(current)) {
    console.log('لا قاعدة حالية — لا مقارنة');
    process.exit(0);
  }
  const result = compareLibraries(bookCounts(current), bookCounts(next));
  console.log(`المقاطع: ${result.total.old} ← ${result.total.next}`);
  for (const p of result.problems) console.log(`❌ ${p}`);
  process.exit(result.ok ? 0 : 1);
}
