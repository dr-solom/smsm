import fs from 'fs';
const book = process.argv[2] || 'business-math';
const paras = JSON.parse(fs.readFileSync(`banks-src/${book}/paras.json`, 'utf8'));
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = fs.existsSync(enrichPath) ? JSON.parse(fs.readFileSync(enrichPath, 'utf8')) : {};
const norm = (s) => String(s || '').replace(/[\u064B-\u065F\u0640]/g, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\w\u0600-\u06FF ]+/g, ' ').replace(/\s+/g, ' ').trim();
const toks = (s) => new Set(norm(s).split(' ').filter(w => w.length > 2));
function bestPara(chN, qText) {
  const ch = paras.chapters.find(c => c.n === Number(chN));
  if (!ch) return null;
  const qt = toks(qText);
  let best = null, bestScore = 0;
  for (const p of ch.paragraphs) {
    const pt = toks(p); let hit = 0;
    qt.forEach(w => { if (pt.has(w)) hit++; });
    const score = hit / Math.sqrt(pt.size || 1);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return bestScore >= 1.2 ? best : null;
}
let tf = 0, src = 0;
for (const file of fs.readdirSync(`banks/${book}`)) {
  if (!/^ch\d+\.json$/.test(file)) continue;
  const shard = JSON.parse(fs.readFileSync(`banks/${book}/${file}`, 'utf8'));
  for (const q of shard.questions) {
    const e = enrich[q.id] || {};
    if (q.k === 'tf' && !e.wrong) {
      const isTrue = q.a === 0;
      const why = (q.why || '').trim();
      e.wrong = isTrue
        ? ['', 'العبارة صحيحة: ' + why]
        : [why ? 'العبارة غلط: ' + why : 'العبارة غلط.', ''];
      tf++;
    }
    if (!e.src) {
      const p = bestPara(String(q.exam ? q.id.match(/-c(\d+)-/)[1] : 0), q.q + ' ' + (q.why || ''));
      if (p) { e.src = p.length > 300 ? p.slice(0, 300) + '…' : p; src++; }
    }
    if (Object.keys(e).length) enrich[q.id] = e;
  }
}
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
console.log(JSON.stringify({ book, tf_filled: tf, src_filled: src, entries: Object.keys(enrich).length }));
