/* Per-option explanations taken from the source app's own explanation text.
   The four extracted banks (accounting, legal, management, microeconomics) write
   their explanation as prose that names the wrong options instead of lettered
   segments, so each wrong slot is filled only when one sentence clearly belongs
   to that option: the sentence must contain a word that is distinctive to that
   option (not present in the question, the right answer or any other option) and
   must not contain a word distinctive to another wrong option. Otherwise the
   slot stays empty. Nothing is invented and nothing is reworded. */
import fs from 'fs';
const book = process.argv[2];
if (!book) { console.error('usage: node tools/enrich-opts.mjs <book>'); process.exit(1); }
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
const AR = s => String(s == null ? '' : s)
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const words = s => AR(s).split(' ').filter(w => w.length >= 3);
const STOP = new Set(('هذا هذه ذلك التي الذي التى الذين من في على عن الى إلى مع او أو ثم كما لكن بين عند قد كان كانت يكون تكون هو هي هم ما لا أن ان إن كل بعض غير حيث لأن لان وهو وهي').split(' '));
function sentences(t) {
  return String(t || '').split(/(?<=[.؟!])\s+|\n+/).map(s => s.trim()).filter(s => s.length > 12);
}
const out = {};
let mcq = 0, slots = 0, filled = 0, tf = 0, essay = 0, whyN = 0;
src.questions.forEach((q, idx) => {
  const id = 'q' + idx;
  const e = String(q.explain || '').trim();
  if (q.type === 'tf') {
    tf++;
    const wrong = ['', ''];
    if (e) wrong[1 - q.answer] = e;
    out[id] = { why: e.replace(/^(صح|خطأ)\.\s*/, ''), wrong };
    if (e) whyN++;
    return;
  }
  if (q.type === 'essay') { essay++; out[id] = { why: e, wrong: [] }; if (e) whyN++; return; }
  mcq++;
  const opts = q.options || [];
  const wrong = opts.map(() => '');
  const optSets = opts.map(o => new Set(words(o)));
  const qSet = new Set(words(q.q || ''));
  const wrongIdx = opts.map((_, i) => i).filter(i => i !== q.answer);
  const sent = sentences(e);
  wrongIdx.forEach(i => {
    slots++;
    const mine = [...optSets[i]].filter(w => !STOP.has(w) && !qSet.has(w)
      && wrongIdx.every(j => j === i || !optSets[j].has(w)));
    if (!mine.length) return;
    const others = wrongIdx.filter(j => j !== i)
      .map(j => [...optSets[j]].filter(w => !STOP.has(w) && !qSet.has(w) && !optSets[i].has(w)));
    // a sentence that names the right answer is explaining why it is right, not
    // why this option is wrong, so it is never used for a wrong slot
    const rightWords = [...optSets[q.answer]].filter(w => !STOP.has(w) && !qSet.has(w)
      && wrongIdx.every(j => !optSets[j].has(w)));
    const hit = sent.find(s => {
      const sw = new Set(words(s));
      if (!mine.some(w => sw.has(w))) return false;
      if (rightWords.some(w => sw.has(w))) return false;
      return !others.some(list => list.some(w => sw.has(w)));
    });
    if (!hit) return;
    wrong[i] = hit.endsWith('.') ? hit : hit + '.';
    filled++;
  });
  out[id] = { why: e, wrong };
  if (e) whyN++;
});
fs.writeFileSync(`banks-src/${book}/enrich.json`, JSON.stringify(out));
console.log(JSON.stringify({ book, questions: src.questions.length, mcq, tf, essay, why: whyN, wrongSlots: slots, wrongFilled: filled, pct: slots ? +(100 * filled / slots).toFixed(1) : 0 }));
