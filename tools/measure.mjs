// Prints how the rules do on a set of labelled sentences. Usage: node tools/measure.mjs [clauses|held-back|...]
import { read } from '../src/find.js';

const set = Object.values(await import(`../test/${process.argv[2] ?? 'held-back'}.js`))[0];
const total = { due: 0, missed: 0, clean: 0, falseAlarms: 0 };
for (const [sentence, expected] of set) {
  const got = new Set(read(sentence).marks.map((m) => m.rule));
  const missed = expected.filter((r) => !got.has(r)), extra = [...got].filter((r) => !expected.includes(r));
  total.due += expected.length; total.missed += missed.length; total.clean += expected.length ? 0 : 1; total.falseAlarms += extra.length;
  if (missed.length || extra.length) process.stdout.write(`${missed.map((r) => `missed ${r}`).concat(extra.map((r) => `false alarm ${r}`)).join(', ')}: ${sentence}\n`);
}
process.stdout.write(`${set.length} sentences. Missed ${total.missed} of ${total.due} marks. ${total.falseAlarms} false alarms; ${total.clean} sentences should be clean.\n`);
