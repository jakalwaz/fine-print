import { RIGHTS } from './rules-rights.js';
import { MONEY_RULES } from './rules-money.js';
import { GAPS } from './missing.js';
import { tidy } from './text.js';
import { denied } from './words.js';

// A rule marks a sentence when one of `yes` matches (or `find` returns a span), none of `no` match,
// and the words around the match do not switch it off. `ownNo` rules handle "not" themselves.
// `noun` rules ignore a bare heading such as "Exclusivity."
export const RULES = [...RIGHTS, ...MONEY_RULES];

const PLAIN = { '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2013': '-', '\u2014': '-', '\t': ' ' };
/** Swaps typographic characters one for one, so positions still line up with the original. */
const plain = (s) => s.replace(/[\u2018\u2019\u201c\u201d\u2010-\u2014\t]/g, (c) => PLAIN[c]);

const ABBREVIATION = /(?:^|[\s(])(?:[a-z]|e\.g|i\.e|etc|inc|ltd|co|corp|no|nos|vs|mr|ms|mrs|dr|st|u\.s|u\.k|approx|sec|art)\.\s*$/i;
const NUMBERED = /^\s*\(?\d{1,2}(?:\.\d+)*\.\s*$/;
const BREAK = /[.!?]["')\]]*\s+(?=["'([]?[A-Z0-9])|;\s*|:\s+(?=\(?[a-z0-9]{1,3}\)\s)/g;

/** Splits a paragraph into [start, end] sentence ranges. */
export function sentences(p) {
  const ranges = [];
  let start = 0;
  for (const m of p.matchAll(BREAK)) {
    const end = m.index + m[0].length;
    if (m[0][0] === '.' && ABBREVIATION.test(p.slice(Math.max(0, m.index - 8), end))) continue;
    if (NUMBERED.test(p.slice(start, end))) continue;
    ranges.push([start, end]); start = end;
  }
  return start < p.length ? [...ranges, [start, p.length]] : ranges;
}

const heading = (s, start, end) => !/[a-z]{2}/i.test((s.slice(0, start) + s.slice(end)).replace(/\b(?:and|of|the|period|clause|rights|term|scope|section|article|category|brand|use|usage|access|ads?|codes?)\b/gi, ''));

function match(rule, s) {
  if (rule.needs && !rule.needs.test(s)) return null;
  if (rule.no?.some((r) => r.test(s)) || rule.skip?.(s)) return null;
  if (rule.find) return rule.find(s);
  const hits = rule.yes.flatMap((yes) => [...s.matchAll(new RegExp(yes, `${yes.flags}g`))].map((m) => ({ start: m.index, end: m.index + m[0].length })));
  return hits.toSorted((a, b) => a.start - b.start).find(({ start, end }) => !(rule.noun && heading(s, start, end)) && (rule.ownNo || !denied(s, start, end))) ?? null;
}

/** Widens a match to the clause around it, so the highlighter covers something readable. */
function clause(s, { start, end }) {
  const before = s.slice(0, start), after = s.slice(end);
  const from = Math.max(before.lastIndexOf(', '), before.lastIndexOf(': ')) + 1;
  const to = /[,.;:](?=\s|$)|$/.exec(after).index;
  const left = start - from > 90 ? before.indexOf(' ', start - 90) + 1 || start : from;
  const right = to > 90 ? end + Math.max(after.lastIndexOf(' ', 90), 0) : end + to;
  return { start: left + /^\s*/.exec(s.slice(left, start))[0].length, end: right };
}

const LISTED = /^\s*(?:\(?[a-z0-9]{1,3}[).]|[-\u2022*])\s/i;

/** Reads contract text. Returns its paragraphs, the marked clauses, and what it does not say. */
export function read(text) {
  const paragraphs = tidy(text);
  const marks = [], all = [];
  let lead = '';
  paragraphs.forEach((original, paragraph) => {
    const p = plain(original);
    for (const [from, to] of sentences(p)) {
      const own = p.slice(from, to);
      // "Creator shall not:" belongs to every (a), (b), (c) under it.
      const intro = LISTED.test(own) ? lead : '';
      const s = intro + own;
      all.push(s);
      for (const rule of RULES) {
        const hit = match(rule, s);
        if (!hit || hit.end <= intro.length) continue;
        const span = clause(s, hit), shift = from - intro.length;
        const start = Math.max(span.start, intro.length) + shift, phrase = [Math.max(hit.start, intro.length) + shift, hit.end + shift];
        marks.push({ rule: rule.id, title: rule.title, name: rule.name, paragraph, start, end: span.end + shift, phrase: original.slice(...phrase).trim(), quote: original.slice(start, span.end + shift).trim(), means: rule.means(s), ask: rule.ask(s) });
      }
      if (/:\s*$/.test(own)) lead = own.replace(/:\s*$/, ' ').slice(-200);
      else if (!intro) lead = '';
    }
  });
  marks.sort((a, b) => a.paragraph - b.paragraph || a.start - b.start);
  const marked = new Set(marks.map((m) => m.rule));
  const missing = all.length ? GAPS.filter((g) => !g.said(all, marked)).map(({ id, title, means, ask }) => ({ id, title, means, ask })) : [];
  return { paragraphs, marks, missing };
}
