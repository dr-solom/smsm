import fs from 'fs';
import { classify } from './concepts.mjs';
const book = process.argv[2] || 'business-math';
const quotes = JSON.parse(fs.readFileSync(`banks-src/${book}/quotes.json`, 'utf8'));
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = JSON.parse(fs.readFileSync(enrichPath, 'utf8'));

const AR = /[\u064B-\u0652\u0670\u0640]/g;
const norm = (s) => String(s || '').replace(AR, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();

const seenKeys = new Set(); const seqByCh = new Map();
for (const q of src.questions) {
  const chN = Number(q.ch) || 0;
  if (!src.chapters.some(c => c.n === chN)) continue;
  const key = norm(q.q);
  if (seenKeys.has(key)) continue;
  seenKeys.add(key);
  const seq = (seqByCh.get(chN) || 0) + 1; seqByCh.set(chN, seq);
  q.id = `${book.slice(0, 2)}-c${chN}-${String(seq).padStart(4, '0')}`;
}

let filled = 0, none = 0; const byConcept = {};
for (const q of src.questions) {
  if (!q.id) continue;
  const e = enrich[q.id] || {};
  delete e.src; delete e.srcPage; delete e.srcScore; delete e.srcTerms;
  const qn = norm(q.q);
  const hit = classify(qn, q.ch);
  const quote = hit && quotes[hit];
  if (quote) { e.src = quote.q; e.srcPage = String(quote.page); filled++; byConcept[hit] = (byConcept[hit] || 0) + 1; }
  else none++;
  enrich[q.id] = e;
}
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
console.log(JSON.stringify({ filled, none, concepts: Object.keys(byConcept).length, top: Object.entries(byConcept).sort((a, b) => b[1] - a[1]).slice(0, 6) }));
