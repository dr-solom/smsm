import fs from 'fs';
const book = process.argv[2] || 'business-math';
const shard = process.argv[3] || 'ch1';
const out = process.argv[4] || `/downloads/smsm-${book}-${shard}-script.tsv`;
const data = JSON.parse(fs.readFileSync(`banks/${book}/${shard}.json`, 'utf8'));

const speak = (s) => String(s || '')
  .replace(/«|»/g, '')
  .replace(/=/g, ' يساوي ')
  .replace(/×/g, ' في ')
  .replace(/÷/g, ' على ')
  .replace(/[−–]/g, ' ناقص ')
  .replace(/²/g, ' تربيع ').replace(/³/g, ' تكعيب ')
  .replace(/\^2/g, ' تربيع ').replace(/\^3/g, ' تكعيب ')
  .replace(/\^(\d+)/g, ' أس $1 ')
  .replace(/[()]/g, ' ')
  .replace(/½/g, ' نصف ').replace(/⅓/g, ' ثلث ').replace(/¼/g, ' ربع ')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, m => ' أس ' + '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(m) + ' ')
  .replace(/√/g, ' جذر ')
  .replace(/[%]/g, ' في المية ')
  .replace(/Q(?![a-zA-Z])/g, ' كيو ')
  .replace(/\s+/g, ' ')
  .trim();

const rows = [];
for (const q of data.questions) {
  if (!q.why && !(q.wrong || []).some(Boolean)) continue;
  const parts = [];
  if (q.k === 'mcq' && q.o && q.a != null) parts.push(`الإجابة الصح: ${speak(q.o[q.a])}.`);
  if (q.k === 'tf' && q.a != null) parts.push(`الإجابة: ${q.a === 0 ? 'صح' : 'خطأ'}.`);
  if (q.k === 'essay' && q.model) parts.push(`الإجابة النموذجية: ${speak(q.model)}`);
  if (q.why) parts.push(`الشرح: ${speak(q.why)}`);
  const wrongs = q.k === 'tf' ? [] : (q.wrong || []).filter(Boolean).map(w => speak(w));
  if (wrongs.length) parts.push(`ليه باقي الاختيارات غلط: ${wrongs.join(' ')}`);
  rows.push([q.id, q.k, parts.join(' ')]);
}
fs.writeFileSync(out, rows.map(r => r.join('\t')).join('\n'), 'utf8');
console.log(JSON.stringify({ out, segments: rows.length, chars: rows.reduce((a, r) => a + r[2].length, 0) }));
