const LIST = /^\s*(?:\(?(?:\d{1,2}(?:\.\d+)*|[a-z]|[ivx]{1,4})[.)]\s|[-\u2022*\u25cf\u25aa]\s|(?:section|article|clause)\s+\d)/i;
const HYPHENATED = /\b(?:non|self|third|all|pre|post|re|co|well|paid|work|for|in|on|one|two|long|short|full|cross|royalty|sub|twenty|thirty|forty|sixty|seventy)$/i;

const join = (a, b) => {
  if (!/\w-$/.test(a)) return `${a} ${b}`;
  return HYPHENATED.test(a.slice(0, -1)) || !/^[a-z]/.test(b) ? a + b : a.slice(0, -1) + b;
};

/** Cleans pasted or extracted text and rejoins hard-wrapped lines. Returns a list of paragraphs. */
export function tidy(text) {
  const lines = text.replace(/\r\n?|[\u2028\u2029\f\v]/g, '\n').replace(/[\ufb00-\ufb06]/g, (c) => c.normalize('NFKC')).replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\0]/g, '').replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, ' ').split('\n').map((l) => l.trim());
  const lengths = lines.filter(Boolean).map((l) => l.length).sort((a, b) => a - b);
  const width = lengths[Math.floor(lengths.length * 0.9)] ?? 0;
  const wrapped = width > 40 && width < 140; // lines this even in length were broken by a page, not a person
  const paragraphs = [];
  let previous = '';
  for (const line of lines) {
    const continues = previous && line && !LIST.test(line) && (/^[a-z(]/.test(line) && !/[.!?:;]$/.test(previous) || (wrapped && previous.length > width * 0.65));
    if (continues) paragraphs[paragraphs.length - 1] = join(paragraphs.at(-1), line);
    else if (line) paragraphs.push(line);
    previous = line;
  }
  return paragraphs;
}
