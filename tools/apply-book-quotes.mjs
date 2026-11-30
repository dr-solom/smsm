/* Assign a verified book quote to each question by concept.
   banks-src/<book>/concepts.json: ordered [{name, re:[patterns]}] (first match wins)
   banks-src/<book>/quotes.json:   {concept: {q, page}}
   Writes src/srcPage into banks-src/<book>/enrich.json (creating it if needed). */
import fs from 'fs';
const book = process.argv[2];
if (!book) { console.error('usage: node tools/apply-book-quotes.mjs <book>'); process.exit(1); }
const dir = `banks-src/${book}`;
const src = JSON.parse(fs.readFileSync(`${dir}/source.json`, 'utf8'));
const quotes = JSON.parse(fs.readFileSync(`${dir}/quotes.json`, 'utf8'));
const concepts = JSON.parse(fs.readFileSync(`${dir}/concepts.json`, 'utf8'));
const enrichPath = `${dir}/enrich.json`;
const enrich = fs.existsSync(enrichPath) ? JSON.parse(fs.readFileSync(enrichPath, 'utf8')) : {};
const norm = (s) => String(s || '').replace(/[\u064B-\u065F\u0640]/g, '').replace(/\s+/g, ' ').trim();
const rules = concepts.map(c => ({ name: c.name, chs: c.chapters || null, res: (c.re || []).map(p => new RegExp(p)) }));
let hit = 0, miss = 0, noQuote = 0;
const byCh = {};
src.questions.forEach((q, idx) => {
  const id = `q${idx}`;
  const text = norm(q.q);
  const rule = rules.find(r => (!r.chs || r.chs.includes(Number(q.ch))) && r.res.some(re => re.test(text)));
  const e = enrich[id] || (enrich[id] = {});
  if (rule) {
    const qu = quotes[rule.name];
    if (qu) { e.src = qu.q; e.srcPage = String(qu.page); e.concept = rule.name; hit++; byCh[q.ch] = (byCh[q.ch] || 0) + 1; }
    else { noQuote++; e.concept = rule.name; delete e.src; delete e.srcPage; }
  } else { miss++; delete e.src; delete e.srcPage; delete e.concept; }
});
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
const total = src.questions.length;
console.log(JSON.stringify({ book, total, withQuote: hit, pct: +(100 * hit / total).toFixed(1), conceptButNoQuote: noQuote, unmatched: miss, byCh }, null, 1));
