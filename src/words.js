// Shared vocabulary: who is who, how long is it, and does the sentence say "no".
export const CREATOR = '(?:creator|influencer|talent|contractor|artist|ambassador|consultant|contributor|freelancer|supplier|provider|producer|licensor|you)';

const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fourteen: 14, fifteen: 15, eighteen: 18, twenty: 20, 'twenty-four': 24, thirty: 30, 'thirty-six': 36, 'forty-five': 45, sixty: 60, 'seventy-five': 75, ninety: 90, 'one hundred twenty': 120, 'one hundred and twenty': 120, 'one hundred eighty': 180, 'one hundred and eighty': 180 };
const WORDS = Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|');
export const NUMBER = `(?:\\d{1,4}|${WORDS})(?:\\s*\\(\\s*\\d{1,4}\\s*\\))?`;
const UNIT = { day: 1, week: 7, month: 30, year: 365 };

export const toNumber = (words) => Number(/\d+/.exec(words)?.[0] ?? NUMBERS[words.toLowerCase().trim()]);

/** Every length of time in a sentence, such as "ninety (90) days", as { days, text, start, end }. */
export function durations(s) {
  const found = s.matchAll(new RegExp(`\\b(${NUMBER})[\\s-]*(?:(?:calendar|business|working|consecutive|full)\\s+)?(day|week|month|year)s?\\b`, 'gi'));
  return [...found].map((m) => {
    const count = toNumber(m[1]), unit = m[2].toLowerCase();
    return { days: count * UNIT[unit], text: `${count} ${unit}${count === 1 ? '' : 's'}`, start: m.index, end: m.index + m[0].length };
  });
}

const NEW_CLAUSE = /[;:]|\b(?:but|however|provided that|whereas)\b|,\s+(?:and\s+)?(?:\w+\s+){0,2}(?:may|shall|will|grants?|agrees?|hereby)\b/gi;
const NO = /\b(?:not|never|no|nor|neither|nothing|none|without|exclud\w*|except(?:ing)?|other than|cannot|prohibit\w*|free (?:of|from))\b(?!\s+(?:be\s+)?(?:limited to|exceed\w*|later|more than|less than|additional|extra|further|limitation|restriction|(?:\w+\s+){0,3}(?:consent|approval|notice)|payment|compensation|liability))/i;
const NO_AFTER = /^(?:(?!\b(?:and (?:may|shall|will|must)|if|unless|because|when)\b)[^;]){0,60}?(?:\b(?:is|are|be|does|do|shall|will|may)\s+(?:\w+\s+)?(?:not|never|excluded|prohibited|forbidden)\b|\bnot (?:included|permitted|allowed|granted|covered)\b|\b(?:requires?|needs?|subject to|for|at)\s+(?:an?\s+)?(?:\w+\s+)?(?:separate|additional|extra)\b|\b(?:agreed|charged|billed|priced|quoted|licensed) separately\b)|^\s*(?:\w+\s*)?[:=]\s*(?:none|no\b|n\/?a\b|not\b)/i;

/** True when the words around a match switch it off: "excluding paid media", "raw footage is not included". */
export function denied(s, start, end) {
  const before = s.slice(Math.max(0, start - 160), start);
  const cut = [...before.matchAll(NEW_CLAUSE)].at(-1);
  return NO.test(cut ? before.slice(cut.index + cut[0].length) : before) || NO_AFTER.test(s.slice(end, end + 90));
}
