/* Split the source app's own explanation into: why (why the right answer is right)
   and wrong[] (one reason per wrong option), using the lettered (أ/ب/ج/د/هـ) cues
   the source explanations already use. Never invents a reason: if a letter has no
   cue in the text, that slot stays empty. */
import fs from 'fs';
const book = process.argv[2];
if (!book) { console.error('usage: node tools/enrich-split.mjs <book>'); process.exit(1); }
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز'];
const L2I = {}; LETTERS.forEach((l, i) => { L2I[l] = i; L2I[l.replace('هـ', 'ه')] = i; });

const out = {};
let mcq = 0, mcqSplit = 0, slots = 0, filled = 0, tf = 0, essay = 0;
src.questions.forEach((q, idx) => {
  const id = `q${idx}`;
  const e = String(q.explain || '').trim();
  if (q.type === 'tf') {
    tf++;
    const why = e.replace(/^(صح|خطأ)\.\s*/, '');
    const wrong = ['', ''];
    wrong[1 - q.answer] = e;                     // the opposite choice is wrong for exactly this reason
    out[id] = { why, wrong };
    return;
  }
  if (q.type === 'essay') { essay++; out[id] = { why: e, wrong: [] }; return; }
  mcq++;
  const opts = q.options || [];
  let why = '', wrong = opts.map(() => '');
  let body = e;
  const head = body.match(/^الإجابة\s*\(?\s*([أبجد]|هـ|ه)\s*\)?\s*[.:،]?\s*/);
  if (head) { body = body.slice(head[0].length); }
  // segments keyed by option letter
  const re = /\(\s*([أبجد]|هـ|ه)\s*\)/g;
  const marks = [];
  let m;
  while ((m = re.exec(body))) marks.push({ at: m.index, end: re.lastIndex, letter: m[1] });
  const pick = q.answer;
  if (marks.length) {
    why = body.slice(0, marks[0].at).replace(/[\s.،؛]*(?:أما|و|اما)?[\s.،؛]*$/, '').trim();
    marks.forEach((mk, k) => {
      const seg = body.slice(mk.end, k + 1 < marks.length ? marks[k + 1].at : body.length)
        .replace(/^[\s.،؛]*(?:فهو|فهي|هو|هي|أنه|أنها|:\s*)?/, '')
        .replace(/[\s.،؛]*(?:أما|و|اما)?[\s.،؛]*$/, '').trim();
      const i = L2I[mk.letter];
      if (i == null || i === pick || i >= wrong.length) return;
      if (!seg) return;
      wrong[i] = seg.endsWith('.') ? seg : seg + '.';
    });
  }
  if (!why) {
    // no letter cues: keep the whole explanation as the reason for the right answer
    why = e.replace(/^الإجابة\s*\(?\s*[أبجد]\s*\)?\s*[.:،]?\s*/, '');
    wrong = opts.map(() => '');
  }
  if (head) mcqSplit++;
  const filledHere = wrong.filter(Boolean).length;
  slots += Math.max(0, opts.length - 1);
  filled += filledHere;
  if (filledHere === opts.length - 1) out[id] = { why, wrong };
  else out[id] = { why, wrong };
});
fs.writeFileSync(`banks-src/${book}/enrich.json`, JSON.stringify(out, null, 1), 'utf8');
console.log(JSON.stringify({ book, mcq, withLetterHead: mcqSplit, wrongSlots: slots, wrongFilled: filled, pct: slots ? +(100 * filled / slots).toFixed(1) : 0, tf, essay }, null, 1));
