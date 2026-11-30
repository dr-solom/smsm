/* Merge hand-written per-option explanations into banks-src/<book>/enrich.json.
   File: banks-src/<book>/manual-wrong.json = { "q12": ["reason for option 0", "", ...], ... }
   An empty string leaves the existing slot untouched; a non-empty string replaces it. */
import fs from 'fs';
const book = process.argv[2];
if (!book) { console.error('usage: node tools/apply-manual-wrong.mjs <book>'); process.exit(1); }
const mf = `banks-src/${book}/manual-wrong.json`;
if (!fs.existsSync(mf)) { console.error('no ' + mf); process.exit(1); }
const manual = JSON.parse(fs.readFileSync(mf, 'utf8'));
const ef = `banks-src/${book}/enrich.json`;
const enrich = fs.existsSync(ef) ? JSON.parse(fs.readFileSync(ef, 'utf8')) : {};
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
let set = 0, bad = 0;
for (const [id, arr] of Object.entries(manual)) {
  const i = Number(id.replace(/^q/, ''));
  const q = src.questions[i];
  if (!q) { bad++; continue; }
  const e = enrich[id] || (enrich[id] = { why: String(q.explain || ''), wrong: (q.options || []).map(() => '') });
  if (!Array.isArray(e.wrong)) e.wrong = (q.options || []).map(() => '');
  arr.forEach((txt, j) => {
    if (!txt) return;
    if (j === q.answer) { bad++; return; }
    e.wrong[j] = txt; set++;
  });
}
fs.writeFileSync(ef, JSON.stringify(enrich));
console.log(JSON.stringify({ book, applied: set, skipped: bad }));
