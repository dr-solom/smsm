import fs from 'fs';
const book = process.argv[2] || 'business-math';
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
const paras = JSON.parse(fs.readFileSync(`banks-src/${book}/paras.json`, 'utf8'));

const AR = /[\u064B-\u0652\u0670\u0640]/g;
const norm = (s) => String(s || '').replace(AR, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();

import { CONCEPTS, classify } from './concepts.mjs';

const chapters = {};
for (const q of src.questions) {
  const ch = Number(q.ch) || 0;
  const c = chapters[ch] = chapters[ch] || { total: 0, tf: 0, mcq: 0, essay: 0, concepts: {}, unclassified: 0, seen: new Map(), dupes: 0 };
  c.total++; c[q.type] = (c[q.type] || 0) + 1;
  const key = norm(q.q);
  if (c.seen.has(key)) { c.dupes++; continue; }
  c.seen.set(key, 1);
  const hit = classify(norm(q.q), ch);
  if (hit) c.concepts[hit] = (c.concepts[hit] || 0) + 1;
  else { c.unclassified++; if (process.env.UNCL) console.log('UNCL ch' + ch, '|', q.type, '|', q.q.slice(0, 90)); }
}

const lines = [`# تقرير التغطية — ${book}`, ''];
let gaps = 0;
for (const ch of Object.keys(chapters).sort((a, b) => a - b)) {
  const c = chapters[ch];
  const info = paras.chapters.find(p => p.n === Number(ch)) || {};
  lines.push(`## الفصل ${ch} — ${info.label || ''} (${info.title || ''})`);
  lines.push(`إجمالي الأسئلة: ${c.total} (صح/خطأ ${c.tf}، اختيار ${c.mcq}، مقالي ${c.essay}) — مكرر: ${c.dupes} — بدون تصنيف: ${c.unclassified}`);
  const entries = Object.entries(c.concepts).sort((a, b) => b[1] - a[1]);
  for (const [k, v] of entries) lines.push(`- ${k}: ${v}`);
  const missing = CONCEPTS.map(x => x[0]).filter(n => !c.concepts[n] && (info.topics || []).some(t => norm(t).includes(norm(n).slice(0, 6)) || norm(n).includes(norm(t).slice(0, 6))));
  if (missing.length) { lines.push(`- **مفاهيم في منهج الفصل بدون أسئلة:** ${missing.join('، ')}`); gaps += missing.length; }
  lines.push('');
}
fs.writeFileSync(`/tmp/coverage-${book}.md`, lines.join('\n'), 'utf8');
console.log(lines.join('\n'));
console.log('concept gaps:', gaps);
