import fs from 'fs';
import path from 'path';

const book = process.argv[2];
if (!book) { console.error('usage: node tools/build-bank.mjs <book>'); process.exit(1); }
const srcPath = `banks-src/${book}/source.json`;
const src = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = fs.existsSync(enrichPath) ? JSON.parse(fs.readFileSync(enrichPath, 'utf8')) : {};

const norm = (s) => (s || '').replace(/[\u064B-\u065F\u0640]/g, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const hash = (s) => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };

const dir = `banks/${book}`;
fs.mkdirSync(dir, { recursive: true });

const seen = new Map();
const byCh = new Map();
let dupes = 0, missing = 0;

src.questions.forEach((q, qIdx) => {
  const chN = Number(q.ch) || 0;
  if (!src.chapters.some(c => c.n === chN)) { missing++; return; }
  const key = norm(q.q) + (q.type === 'mcq' && Array.isArray(q.options) ? '|' + q.options.map(norm).join('|') : '');
  if (seen.has(key)) { dupes++; return; }
  const seq = (byCh.get(chN) || 0) + 1;
  byCh.set(chN, seq);
  const id = `${book.slice(0,2)}-c${chN}-${String(seq).padStart(4, '0')}`;
  const e = enrich['q' + qIdx] || enrich[id] || enrich[hash(key)] || {};
  const kind = q.type === 'tf' ? 'tf' : q.type === 'mcq' ? 'mcq' : 'essay';
  const rec = {
    id, k: kind,
    q: q.q,
    o: kind === 'tf' ? ['صح', 'خطأ'] : (q.options || null),
    a: kind === 'essay' ? null : (typeof q.answer === 'number' ? q.answer : (q.answer === true ? 0 : q.answer === false ? 1 : null)),
    why: e.why || q.explain || '',
    wrong: e.wrong || [],
    src: e.src || '',
    srcPage: e.srcPage || q.srcPage || '',
    d: e.d || (kind === 'tf' ? 1 : kind === 'mcq' ? 2 : 3),
    exam: q.exam || null,
  };
  if (e.essay && kind === 'essay') { rec.model = e.essay.model || q.model; rec.points = e.essay.points || q.points; }
  else if (kind === 'essay') { rec.model = q.model; rec.points = q.points; }
  if (e.sec) rec.sec = e.sec;
  if (!rec.why) rec.why = '';
  seen.set(key, rec);
  if (!byCh.has('_list' + chN)) byCh.set('_list' + chN, []);
  byCh.get('_list' + chN).push(rec);
});

const index = { book, title: src.title, built: new Date().toISOString().slice(0, 10), chapters: [], totals: { tf: 0, mcq: 0, essay: 0, all: 0 } };
for (const c of src.chapters) {
  const list = byCh.get('_list' + c.n) || [];
  const shard = `ch${c.n}.json`;
  const counts = { tf: 0, mcq: 0, essay: 0, all: list.length };
  list.forEach(q => counts[q.k]++);
  if (list.length) fs.writeFileSync(path.join(dir, shard), JSON.stringify({ book, chapter: 'ch' + c.n, label: c.short, order: c.n, questions: list }), 'utf8');
  const chRec = { id: (c.id != null ? String(c.id) : 'ch' + c.n), n: c.n, label: c.short, title: c.title, topics: c.topics, shard: list.length ? shard : null, counts, studyQuiz: (c.studyQuiz || []).length };
  if (c.cancelled) chRec.cancelled = true;
  index.chapters.push(chRec);
  index.totals.tf += counts.tf; index.totals.mcq += counts.mcq; index.totals.essay += counts.essay; index.totals.all += counts.all;
}
index.enriched = { why: 0, wrong: 0, src: 0 };
for (const q of seen.values()) { if (q.why) index.enriched.why++; if (q.wrong && q.wrong.length) index.enriched.wrong++; if (q.src) index.enriched.src++; }
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(index, null, 1), 'utf8');
console.log(JSON.stringify({ book, chapters: index.chapters.length, totals: index.totals, dupes, missing, enriched: index.enriched }, null, 1));
