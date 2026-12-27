import { NUMBER, durations } from './words.js';

const has = (sentences, ...tests) => sentences.some((s) => tests.every((t) => t.test(s)));
const lasting = (s) => durations(s).length > 0 || /\buntil\b[^;]{0,40}\d|\b(?:for|during|throughout) the (?:\w+ )?(?:term|campaign|flight)\b/i.test(s);
const PAID = /\b(?:pay|pays|payable|payments?|paid|remit\w*|invoices?)\b/i;
const WHEN = /\bnet[\s-]*\d+|\b(?:up)?on (?:\w+ ){0,3}(?:signing|signature|execution|delivery|posting|publication|completion|receipt)\b|\bup ?front\b|\bin advance\b|\b(?:by|on|before)\b[^;]{0,20}\b(?:\d{1,2}(?:st|nd|rd|th)?|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
const NONE = /\bno (?:late|interest)\b|\b(?:late (?:fees?|charges?)|interest)\W{1,3}(?:none|no\b|n\/?a\b|(?:is|are|will|shall) not\b)/i;

/** Things a deal should say. `said` gets the sentences and the rule ids already marked. */
export const GAPS = [
  { id: 'fee', title: 'The amount', said: (s) => has(s, /[$£€¥]\s?\d|\d\s?(?:usd|gbp|eur|cad|aud|dollars|pounds|euros)\b|\b(?:usd|gbp|eur|cad|aud)\s?\d/i),
    means: 'No fee is written down, so there is nothing to hold them to.', ask: 'the exact fee and currency, and what it covers' },
  { id: 'paydate', title: 'A pay date', said: (s, marked) => marked.has('slow') || s.some((x) => PAID.test(x) && (WHEN.test(x) || durations(x).length > 0)),
    means: 'It does not say when you get paid.', ask: 'a payment date, no later than 30 days after delivery' },
  { id: 'usageend', title: 'When usage ends', said: (s, marked) => marked.has('forever') || s.some((x) => /\b(?:us(?:e|age|ing)|licen[cs]\w*|display|exploit|rights|may (?:post|repost|share|publish|run|feature|show))\b/i.test(x) && !/\b(?:exclusivity|compet\w+|invoices?|notice)\b/i.test(x) && lasting(x)),
    means: 'It does not say when they have to stop using your content.', ask: 'an end date for usage, for example 90 days from the first post' },
  { id: 'latefee', title: 'A late fee', said: (s) => has(s.filter((x) => !NONE.test(x)), /\blate (?:payments?|fees?|charges?|invoices?)\b|\binterest (?:at|of \d|shall|will|accru|on)|\boverdue\b|\bpast due\b/i),
    means: 'Nothing happens if they pay you late.', ask: 'a late payment charge, for example 2% a month on overdue invoices' },
  { id: 'killfee', title: 'A cancellation fee', said: (s, marked) => marked.has('nokill') || has(s, /\bkill fee\b|\bcancellation fee\b|\b(?:cancel|terminat)\w*/i, /\bkill fee\b|\bcancellation fee\b|\b(?:pay|pays|paid|payable|owed)\b|\d\s?%/i),
    means: 'It does not say what you are paid if they cancel.', ask: 'a cancellation fee: 50% after signing, and the full fee once I have filmed' },
  { id: 'rounds', title: 'A limit on changes', said: (s, marked) => marked.has('revisions') || has(s, new RegExp(`\\b(?:${NUMBER}|single) (?:\\w+ ){0,2}?(?:rounds?|revisions?|edits?|sets? of)\\b|\\b(?:rounds?|revisions?|edits?)\\b[^;]{0,12}[:x]\\s*\\d`, 'i')),
    means: 'It does not say how many rounds of changes the fee covers.', ask: 'a limit of two rounds of revisions, with a price for extra ones' },
  { id: 'adsunsaid', title: 'Whether they can run ads', said: (s, marked) => marked.has('ads') || has(s, /\bpaid[ -](?:media|ads?|advertis\w+|social|usage|promotion)|\borganic\w*\b|\bwhitelist\w*|\bspark ads?\b|\bboost\w*/i),
    means: 'Paid ads are not mentioned, so nothing says they cost extra.', ask: 'a line saying usage is organic only, and paid ads need a separate fee' },
  { id: 'ai', title: 'AI', said: (s, marked) => marked.has('ai') || has(s, /\bA\.?I\b|\b(?:artificial intelligence|digital replicas?|machine learning)\b/),
    means: 'It does not say whether they can use your face and voice with AI.', ask: 'a line saying my content, face and voice will not be used to train AI or make replicas' },
];
