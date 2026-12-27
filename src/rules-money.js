import { CREATOR, NUMBER, durations, toNumber } from './words.js';

const CHANGES = '(?:revisions?|edits?|changes?|amendments?|re-?edits?|re-?shoots?|re-?films?|rounds?|tweaks?)';
const MONEY = '(?:fees?|payments?|compensation|amounts?|sums?|monies|money)';
const MUTUAL = /\b(?:either|each|both|neither) part(?:y|ies)\b|\bmutual\w*/i;
const PAY = /\b(?:pay|pays|payable|payments?|paid|due|remit\w*|settled?|invoices?|fees?|compensation)\b/i;

/** The first payment wait of more than 30 days in a sentence, or null. */
function slowPayment(s) {
  const net = new RegExp(`\\bnet[\\s-]*(${NUMBER})\\b`, 'i').exec(s);
  if (net && toNumber(net[1]) > 30) return { start: net.index, end: net.index + net[0].length, text: `${toNumber(net[1])} days` };
  if (!/\b(?:pay|pays|payable|payments?|paid|remit\w*|settled?|invoices?|fees?|balance|terms)\b/i.test(s)) return null;
  const wait = durations(s).find((d) => d.days > 30
    && (/\b(?:within|in|than|exceed|be|to)\s+$/i.test(s.slice(0, d.start)) || /^\s*(?:after|following|from|of|post|end of month|eom)\b/i.test(s.slice(d.end)))
    && !/^\s*(?:of|for) (?:\w+ ){0,2}(?:use|usage|rights)\b/i.test(s.slice(d.end))
    && !/\b(?:us(?:e|age)|licen[cs]e\w*|exclusiv\w*|post(?:s|ed)? live)\b[^;,]*$/i.test(s.slice(0, d.start)));
  return wait ?? null;
}

/** Rules about getting paid, being cut loose, and carrying the risk. See find.js for the fields. */
export const MONEY_RULES = [
  {
    id: 'slow', title: 'Slow payment', name: 'payment terms', ownNo: true,
    find: slowPayment,
    no: [/\b(?:overdue|late|unpaid|past due|accrue\w*|refund\w*|repay\w*)\b/i, new RegExp(`\\b(?:submit|send|issue|provide)\\w* (?:\\w+ ){0,3}invoices?\\b(?![^;]*\\b(?:brand|company|client|agency)\\b[^;]*\\bpay)`, 'i')],
    means: (s) => `You could wait ${slowPayment(s).text} for your money, and often the clock only starts once you invoice.`,
    ask: () => 'Could we bring payment in to 30 days or less from delivery? Half on signing and half on delivery also works for me.',
  },
  {
    id: 'waits', title: 'Pay that depends', name: 'when payment is due',
    needs: PAY,
    yes: [/\b(?:upon|on|after|until|following|once|when)\b[^;,]{0,30}\b(?:receipt|receiv\w+|collect\w*)\b[^;]{0,40}\bfrom (?:the |its |end )?(?:client|brand|advertiser|sponsor|customer)/i,
      /\b(?:once|when|after|until|if|only if)\b (?:the |its |our |end )*(?:client|brand|advertiser|sponsor|customer) (?:has |have )?(?:pays|paid|remits|settles|settled)\b/i, /\b(?:once|when|after|until|unless)\b[^;]{0,30}\b(?:it|agency|we) (?:has |have )?(?:been paid|received?s?)\b/i, /\breceipt of (?:the )?(?:client|brand|sponsor|advertiser)(?:'s)? (?:funds|payment|money)\b/i,
      /\b(?:once|when|after|until)\b[^;]{0,30}\b(?:signs? off|approv\w+)\b/i, /\bas soon as\b[^;]{0,40}\b(?:client|brand|advertiser)\b[^;]{0,20}\b(?:pay|paid|settle)\w*/i,
      /\b(?:until|once|when|after)\b[^;]{0,20}\b(?:funds|money|payment)\b[^;]{0,40}\b(?:client|brand|advertiser|sponsor)\b/i, /\bpaid[- ]when[- ]paid\b|\bpay[- ]when[- ]paid\b/i,
      /\b(?:contingent|conditional|conditioned|dependent|depends?) (?:up)?on\b/i,
      /\bonly (?:if|when|once|after)\b[^;]{0,60}\b(?:performance|views|sales|goals?|targets?|results|reach\w*|engagement|conver\w+|approv\w+|accept\w+)\b/i,
      /\b(?:payable|due|paid|payment)\b[^;]{0,40}\b(?:up)?on (?:\S+ ){0,3}(?:approval|acceptance|satisfaction)\b/i],
    no: [/\bregardless of\b|\bcancel\w*/i, new RegExp(`\\b(?:licen[cs]e|rights?|usage)\\b[^;]{0,60}\\b(?:contingent|conditional|conditioned|dependent|start\\w*|begin\\w*|commence\\w*|upon receipt)\\b`, 'i')],
    means: () => 'You get paid only after something you do not control, such as a client paying or someone signing off.',
    ask: () => 'Could payment be due on a fixed date after I deliver, whatever happens with approvals, results or other payments on your side?',
  },
  {
    id: 'nokill', title: 'Cancelled, unpaid', name: 'cancellation', ownNo: true,
    yes: [/\b(?:cancel|call(?:ed)? off|terminat|withdraw|postpon|end)\w*\b[^;]{0,90}\bwithout (?:(?:any|further|incurring|owing|additional|making|paying|a) )*(?:payments?|liability|obligation|compensation|penalty|fees?|paying)\b/i,
      new RegExp(`\\b(?:cancel\\w*|call(?:ed)? off|terminat\\w*|pull(?:s|ed)?|not (?:proceed|go ahead))\\b[^;]{0,60}\\b(?:owes? nothing|(?:no|not|nothing)\\b[^;]{0,40}\\b(?:${MONEY}|owed|paid|pay))\\b`, 'i'),
      new RegExp(`\\b(?:no|not)\\b[^;]{0,30}\\b(?:${MONEY}|pay)\\b[^;]{0,60}\\bif\\b[^;]{0,40}\\bcancel`, 'i'),
      /\b(?:no|not (?:\w+ ){0,4}a) (?:kill|cancellation|termination) fee\b/i, /\b(?:can't|cannot|won't|don't|unable to) (?:offer|pay|provide) (?:an? )?(?:kill|cancellation) fee\b/i, /\bkill fee\b[^;]{0,15}\b(?:not|none|n\/a)\b/i],
    no: [MUTUAL, new RegExp(`\\b${CREATOR} (?:may |can |shall be entitled to )?(?:cancel|terminate|withdraw)`, 'i')],
    means: () => 'If they call it off, you get nothing, even for days you have already worked or kept free.',
    ask: () => 'Could we add a cancellation fee: 50% if the project is cancelled after signing, and the full fee once I have filmed?',
  },
  {
    id: 'revisions', title: 'Endless changes', name: 'revisions',
    yes: [new RegExp(`\\bunlimited (?:\\w+ ){0,3}?${CHANGES}\\b|\\b${CHANGES}\\b[^;]{0,30}\\b(?:unlimited|without limit)`, 'i'),
      new RegExp(`\\bas many (?:\\w+ ){0,2}?${CHANGES}\\b`, 'i'),
      new RegExp(`\\b(?:any|all)(?: and all)? (?:\\w+ ){0,2}?${CHANGES}\\b[^;]{0,40}\\b(?:request|requir|desir|ask|want)\\w*`, 'i'),
      new RegExp(`\\b(?:${CHANGES}|revise|re-?edit|re-?shoot|edit(?:ing)?|amend|change)\\b[^;]{0,60}\\buntil\\b[^;]{0,40}\\b(?:satisf|approv|accept|happy|sign)\\w*`, 'i'), /\ball (?:changes|revisions|edits) (?:are |is )?included\b/i,
      new RegExp(`\\b(?:${CHANGES}|revise)\\b[^;]{0,60}\\b(?:at no (?:additional|extra|further) (?:cost|charge|fee)|without (?:additional|extra|further) (?:compensation|payment|charge|fee|cost)|free of charge|(?:own|sole) (?:cost|expense))`, 'i')],
    no: [new RegExp(`\\b${NUMBER} (?:\\w+ )?(?:rounds?|revisions?|sets?|re-?shoots?)\\b`, 'i'), /\bnot unlimited\b/i],
    means: () => 'There is no limit on rounds of changes, so the job can keep growing while the fee stays the same.',
    ask: () => 'Could we cap revisions at two rounds, with extra rounds at an agreed price?',
  },
  {
    id: 'clawback', title: 'Fee taken back', name: 'refunds',
    yes: [new RegExp(`\\b${CREATOR}\\b(?! be)[^;]{0,60}\\b(?:refund|repay|reimburse|return|forfeit)s?\\b[^;]{0,60}\\b${MONEY}\\b`, 'i'), new RegExp(`\\bmay (?:withhold|reduce|deduct|claw back|set[- ]?off)\\b[^;]{0,60}\\b${MONEY}\\b`, 'i'), /\brequire (?:the )?(?:repayment|refund|return) of\b/i, /\bdeductions?\b[^;]{0,60}\b(?:fees?|payments?)\b/i],
    means: () => 'They can keep or take back money for work you have already done.',
    ask: () => 'Could we limit refunds to work I have not delivered? Anything already delivered should stay paid.',
  },
  {
    id: 'terminate', title: 'They can walk away', name: 'ending the deal', ownNo: true,
    yes: [/\b(?:terminat\w*|cancel\w*|exit|walk away|end (?:this|the))\b[^;]{0,100}\b(?:at any time|for any (?:or no )?reason|sole discretion|without (?:cause|notice|reason|giving)|immediately|for convenience|whenever it)\b/i,
      /\b(?:at any time|for any (?:or no )?reason|sole discretion|without (?:cause|notice|reason))\b[^;]{0,60}\b(?:terminate|cancel|end (?:this|the))\b/i],
    no: [MUTUAL, /\bmaterial\w* breach|\bimmediately if\b/i, /\b(?:is|are|be|gets?) (?:cancel|terminat)\w* for any reason\b/i, new RegExp(`\\b${CREATOR} (?:may|can) (?:\\w+ )?(?:terminate|cancel|end)`, 'i'), /\bmay not (?:terminate|cancel|end)\b/i],
    means: () => 'They can drop the deal whenever they like, and the contract does not give you the same way out.',
    ask: () => "Could ending the deal work the same way for both of us, with 14 days' written notice and payment for everything done up to that point?",
  },
  {
    id: 'morals', title: 'Behaviour clause', name: 'the behaviour clause', noun: true, ownNo: true,
    yes: [/\bmoral turpitude\b|\bmorals?(?: clause)?\b(?! rights)|\bmorality\b|\bimmoral\w*\b|\bdisrepute\b|\bscandal\w*\b|\bpublic (?:\w+ )?(?:ridicule|contempt|hatred|embarrassment|controversy)\b/i,
      /\breflect(?:s|ing)? (?:\w+ ){0,3}(?:unfavou?rably|negatively|poorly|badly)\b/i, /\b(?:harm(?:s|ing|ful)?|damag(?:e|es|ing)|tarnish(?:es|ing)?|injur(?:e|es|ing|ious)|diminish(?:es|ing)?|detrimental)(?: to)? (?:[\w']+ ){0,4}(?:reputation|goodwill|image)\b/i],
    no: [MUTUAL, /\bmoral rights\b(?![^;]*\bturpitude)/i],
    means: () => 'They can end the deal over your behaviour, and words like these leave them to decide what counts.',
    ask: () => 'Could we limit this to proven illegal conduct, make it apply to both of us, and confirm that work already delivered is still paid?',
  },
  {
    id: 'indemnity', title: 'Their legal bills', name: 'indemnity', noun: true,
    yes: [new RegExp(`\\b${CREATOR} (?:agrees? to |will |shall |must )?(?:cover|pay)\\b[^;]{0,30}\\b(?:losses|legal fees|legal costs|damages|claims)\\b`, 'i'), /\b(?:full responsibility|liable|responsible) for (?:any|all)\b[^;]{0,30}\b(?:legal|claims|losses|damages|costs)\b/i, /\bindemnif\w*|\bindemnit\w*|\bhold(?:s|ing)?\b[^;]{0,40}\bharmless\b/i],
    no: [MUTUAL, /\b(?:brand|company|client|agency|advertiser|sponsor|we) (?:shall|will|agrees? to|hereby)[^;]{0,20} (?:indemnif|defend|hold)/i, /\bindemnified (?:\w+ ){0,3}by (?:the )?(?:brand|company|client|agency)/i],
    means: () => 'If someone sues them over this, you may have to pay, with no upper limit unless one is written down.',
    ask: () => 'Could we make this mutual, limit mine to claims caused by my own breach, and cap it at the fee?',
  },
  {
    id: 'renewal', title: 'Renews by itself', name: 'renewal', noun: true,
    yes: [/\b(?:rolls? over|restarts?)\b/i, /\bauto\w*[ -](?:\w+ ){0,3}?(?:renew|extend|roll)\w*/i, /\b(?:renew|extend|roll)\w*(?: over)? (?:\w+ ){0,3}?automatically\b/i, /\bsuccessive (?:[\w-]+ ){0,3}(?:terms?|periods?)\b/i,
      /\b(?:renew|extend|roll)\w*\b[^;]{0,60}\bunless\b[^;]{0,60}\b(?:cancel|terminat|notice|notif)\w*/i],
    means: () => 'The deal starts again unless you remember to cancel in time.',
    ask: () => 'Could the agreement end on its end date, and renew only if we both agree in writing?',
  },
];
