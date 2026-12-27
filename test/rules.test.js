import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../src/find.js';
import { emailFor } from '../src/email.js';
import { SAMPLE } from '../src/sample.js';
import { CLAUSES } from './clauses.js';
import { CONTRACTS } from './contracts.js';
import { HELD_BACK } from './held-back.js';
import { HELD_BACK_2 } from './held-back-2.js';

const marks = (text) => [...new Set(read(text).marks.map((m) => m.rule))].sort();

for (const [sentence, expected] of CLAUSES) {
  test(`${expected.join(', ') || 'clean'}: ${sentence}`, () => assert.deepEqual(marks(sentence), [...expected].sort()));
}

for (const c of CONTRACTS) {
  test(`contract: ${c.name}`, () => {
    assert.deepEqual(marks(c.text), [...c.marks].sort());
    assert.deepEqual(read(c.text).missing.map((m) => m.id).sort(), [...c.missing].sort());
  });
}

test('every mark points at the exact words in the text', () => {
  const { paragraphs, marks: found } = read(SAMPLE);
  assert.ok(found.length > 10);
  for (const m of found) {
    assert.ok(m.end > m.start);
    assert.ok(paragraphs[m.paragraph].slice(m.start, m.end).includes(m.phrase));
    assert.ok(m.means && m.ask && !/undefined|null|NaN/.test(m.means + m.ask));
  }
});

test('curly quotes and odd dashes match, and the original characters are kept', () => {
  const { paragraphs, marks: found } = read('Brand may create a digital replica of Creator’s face. Payment is Net\u201160.');
  assert.deepEqual(found.map((m) => m.rule), ['ai', 'slow']);
  assert.ok(paragraphs[0].includes('Creator’s'));
});

test('exclusivity says how long and how wide', () => {
  const means = (s) => read(s).marks[0].means;
  assert.match(means('Creator shall not promote any competing brand for ninety (90) days.'), /90 days/);
  assert.match(means('Creator shall not promote any competing brand.'), /no end date/);
});

test('the email asks once per subject and leaves out what was unticked', () => {
  const result = read('Payment is Net 60. All later invoices are Net 90. Creator shall deliver raw footage.');
  const email = emailFor(result);
  assert.equal(email.split('Net 60').length, 2);
  assert.match(email, /raw footage/i);
  assert.doesNotMatch(emailFor(result, new Set(['raw'])), /raw footage/i);
});

test('hostile or enormous text neither breaks nor stalls it', () => {
  const nasty = '<img src=x onerror=alert(1)> Creator shall not '.repeat(6000) + 'a'.repeat(200000) + ' ,'.repeat(50000);
  const began = performance.now();
  read(nasty);
  assert.ok(performance.now() - began < 3000);
  assert.deepEqual(read('').marks, []);
});

test('list items keep the words that introduced them', () => {
  assert.deepEqual(marks('Brand shall not:\n(a) use the Content in perpetuity;\n(b) run the Content as paid ads.'), []);
  assert.deepEqual(marks('During the Term, Creator shall not:\n(a) smoke;\n(b) promote any competing brand.'), ['exclusive']);
});

test('hard-wrapped lines, page breaks in words and list numbers are put back together', () => {
  const wrapped = '1. Usage. Brand may use the Content on its own social media chan-\nnels for as long as it likes, and Creator grants Brand a non-\nexclusive licence to do so in\nperpetuity without any further payment to the Creator at all.\n2. Fee. The fee is $500.';
  const { paragraphs } = read(wrapped);
  assert.equal(paragraphs.length, 2);
  assert.match(paragraphs[0], /channels .* non-exclusive .* in perpetuity/);
});

for (const [name, set, mostMissed, mostWrong] of [['first', HELD_BACK, 4, 0], ['second', HELD_BACK_2, 4, 1]]) {
  test(`the ${name} held-back set has not got worse`, () => {
    const results = set.map(([s, expected]) => [marks(s), expected]);
    const missed = results.flatMap(([got, want]) => want.filter((r) => !got.includes(r)));
    const wrong = results.flatMap(([got, want]) => got.filter((r) => !want.includes(r)));
    assert.ok(missed.length <= mostMissed && wrong.length <= mostWrong, `missed ${missed}; wrong ${wrong}`);
  });
}
