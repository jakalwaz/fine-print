import { CREATOR, durations } from './words.js';

const FOOTAGE = '(?:footage|files?|videos?|clips?|content|materials?|recordings?|takes|assets|images|photos?)';
const RIVALS = "(?:compet\\w+|rivals?|similar\\s+(?:\\w+\\s+){0,2}(?:products?|brands?|goods|services|compan\\w+|business\\w*)|(?:products?|brands?|services|compan\\w+)\\s+(?:that\\s+are\\s+)?similar|(?:any\\s+)?other\\s+(?:[\\w-]+,?\\s+){0,6}?(?:brands?|compan(?:y|ies)|business(?:es)?|sponsors?|labels?|makers?|advertisers?)|same\\s+(?:\\w+\\s+)?(?:category|industry|sector))";
const PROMOTE = '(?:work|partner|collaborat|promot|endors|engag|appear|provid|perform|accept|enter|post|creat|advertis|represent|sign|take|contract|featur|do\\b)';

/** Rules about what they may do with your work, your name and your time. See find.js for the fields. */
export const RIGHTS = [
  {
    id: 'forever', title: 'No end date', name: 'usage with no end date',
    yes: [/\bperpetual(?:ly)?\b|\b(?:in )?perpetuity\b|\bin perpetuum\b|\bindefinite(?:ly)?\b|\bforever\b|\beverlasting\b|\bfor all time\b/i, /\bno (?:time limit|end date|expiry date)\b/i,
      /\bunlimited (?:period|duration|term|time)\b/i,
      /\bwithout (?:any )?(?:time limit|expir\w+|end date|(?:limit\w*|restrict\w*) (?:as to|in|on|of) (?:time|duration))/i,
      /\b(?:duration|term|life|period) of (?:[\w-]+ ){0,6}?copyright\b/i,
      /\b(?:does not|shall not|will not|never) expires?\b|\bno expir\w+/i,
      /\b(?:as|so) long as (?:the )?(?!creator|influencer|talent|you\b)\w+ (?:wish|want|desire|see|choose|deem|like|need)\w*/i],
    no: [/\b(?:confidential|non-disclosure|secre)\w*/i, /\b(?:its|brand's|company's) (?:trade ?marks?|logos?)\b/i],
    means: () => 'They can keep using this for as long as they like, for the one fee you were paid.',
    ask: () => 'Could we put an end date on usage, for example 90 days from the first post? I can quote a renewal if you want to keep using it after that.',
  },
  {
    id: 'media', title: 'Anywhere at all', name: 'where the content can be used',
    yes: [/\b(?:any|all|every)(?: and all)?(?: other)?(?: forms? of| types? of)? (?:media|medium|channels|platforms|mediums|formats)\b/i,
      /\b(?:now|presently) (?:known|existing)\b[^;]{0,40}\b(?:hereafter|later|future|hereinafter)\b/i,
      /\bthroughout the universe\b|\b(?:television|billboards?|out-of-home|broadcast|(?:connected )?TV|OOH|in[- ]store|print (?:ads?|media|and))\b/i],
    no: [/\b(?:remov|delet|take down|ceas|disclos|comply)\w*/i, /\b(?:confidential)\w*/i],
    means: () => 'The content can go anywhere, including TV, billboards and shops, not only social media.',
    ask: () => 'Could we list the exact places the content will appear, such as your own Instagram, TikTok and website? I can price anything beyond those separately.',
  },
  {
    id: 'ads', title: 'Paid ads', name: 'paid ads', noun: true,
    yes: [/\bpaid[ -](?:\w+ (?:and|or) )?(?:media|ads?|advertis\w+|social|amplification|usage|promotion|placements?|campaigns?|boosting|spend)\b/i,
      /\b(?:white|allow)[- ]?list\w*/i, /\bspark[- ](?:ads?|codes?|authori[sz]ation)\b/i, /\b(?:partnership|branded content|dark|collection) ads?\b|\bdark posts?\b/i,
      /\bboost(?:ed|ing|s)?\b(?=[^;]{0,40}\b(?:posts?|content|videos?|ads?|deliverables)\b)/i,
      /\b(?:ad|advertiser|media) (?:accounts?|access|spend|buys?|permissions?)\b/i, /\b(?:performance marketing|(?:paid|sponsored) placements?)\b/i, /\bas (?:an? )?(?:\w+ )?(?:ads?|advertisements?)\b/i,
      /\badvertising(?:,? (?:and|or|\w+,?)){0,4} purposes\b/i],
    no: [/\b(?:label|disclos|hashtag)\w*|#ad\b/i, /(?<!no |without )\b(?:separate|additional|extra) (?:(?:\w+ )?(?:fee|charge|payment|agreement)\b|[$£€])/i],
    means: () => 'They can put money behind your content and run it as an ad, which is worth more than a normal post.',
    ask: () => 'Could we take paid ads out of the base fee? I am happy to quote them separately, priced per month, with an end date.',
  },
  {
    id: 'exclusive', title: 'Blocked from rivals', name: 'exclusivity', noun: true, ownNo: true,
    yes: [new RegExp(`\\b(?:not|don't|won't|refrain\\w*|abstain\\w*|avoid\\w*|never|nor)\\b[^;]{0,50}?\\b${PROMOTE}[^;]{0,110}?\\b${RIVALS}`, 'i'),
      /\bexclusive(?:ly)? (?:to|with)\b/i, /\bsteer clear of\b[^;]{0,60}\b(?:compet\w+|rivals?)\b/i, /\b(?:services?|work|appear|available)\b[^;]{0,20} exclusively\b|\bon an exclusive basis\b/i,
      /(?<!non-)\bexclusivity\b|\bnon-?compet(?:e|ition)\b/i],
    no: [/\b(?:no|without|not include (?:any )?|not subject to (?:any )?|not require (?:any )?)\s*(?:\w+ )?exclusivity\b/i, /\bexclusivity\b[^;]{0,20}(?::\s*(?:none|no\b|n\/?a)|\b(?:is|does|shall|will) not\b)/i,
      /\bnot (?:be )?exclusive\b/i, /\b(?:in|within|during) the (?:content|videos?|posts?|deliverables)\b/i],
    skip: (s) => exclusivity(s).days <= 30 && /\b(?:following|namely|listed|named|schedule|exhibit|appendix)\b/i.test(s),
    means: (s) => {
      const { days, text } = exclusivity(s);
      const how = days ? `for ${text}` : /\bterm\b/i.test(s) ? 'for as long as the deal runs' : 'with no end date given';
      return `You turn down paid work from their rivals ${how}${/\b(?:following|namely|listed|schedule|exhibit)\b/i.test(s) ? '' : ', and the rivals are not named'}.`;
    },
    ask: () => 'Could we keep exclusivity to 14 days after posting, against a short list of named competitors? If you need it longer or wider, I can price it to cover the work I would turn down.',
  },
  {
    id: 'ownership', title: 'They own it', name: 'ownership',
    yes: [/\bworks?[- ](?:made[- ])?for[- ]hire\b/i,
      /\b(?:assign|transfer|convey|sell)(?:s|ed|ing)?\b[^;]{0,80}?\b(?:rights?|title|interest|copyrights?|ownership|intellectual property)\b/i,
      new RegExp(`\\bproperty of (?!(?:the )?(?:${CREATOR}|its|their|his|her|each|such|third)\\b)[^;,.]{2,30}`, 'i'),
      new RegExp(`\\b(?!${CREATOR})\\w+ (?:(?:shall|will|to) (?:\\w+ )?own|owns|(?:shall |will )?(?:be|is|are|become) the (?:\\w+ ){0,3}owner|(?:shall |will )?(?:retain|hold)s? (?:\\w+ ){0,3}ownership)\\b`, 'i'),
      new RegExp(`\\b(?:owned (?:\\w+ )?by|belongs? (?:\\w+ )?to|vests? (?:\\w+ )?in) (?!(?:the )?${CREATOR})`, 'i'),
      /\bwaives?\b[^;]{0,40}\bmoral rights\b/i, /\b(?:copyrights?|title|ownership)\b[^;]{0,60}\b(?:pass(?:es)?|transfers?|vests?) (?:\w+ )?(?:to|in|with)\b/i,
      new RegExp(`\\b${CREATOR} (?:relinquish|surrender|give)\\w*(?: up)? (?:\\w+ ){0,3}(?:claims?|rights?|ownership)\\b`, 'i'), /\b(?:full|complete|total) buy-?out\b/i],
    no: [new RegExp(`\\b${CREATOR} (?:shall |will |hereby )?(?:retains?|keeps?|owns?|reserves?|remains?)\\b`, 'i'), /\bassign\w*\b[^;]{0,30}\b(?:this|the) agreement\b/i],
    skip: (s) => /\b(?:trade ?marks?|logos?|brand materials|samples?|pre-existing)\b/i.test(s) && !/\b(?:content|deliverables?|videos?|work product|footage|posts?)\b/i.test(s),
    means: () => 'The work becomes theirs. You could need permission to put your own video in your portfolio.',
    ask: () => 'Could I keep ownership of the content and give you a licence to use it instead? You would still get everything the campaign needs.',
  },
  {
    id: 'raw', title: 'Raw footage', name: 'raw footage', noun: true,
    yes: [new RegExp(`\\b(?:raw|unedited|uncut) (?:[\\w-]+ ){0,3}?${FOOTAGE}\\b`, 'i'), /\b(?:project|source|working|native) files\b|\bouttakes\b|\bcamera originals\b|\b(?:unused|all) (?:takes|footage)\b|\b(?:edit|layered) files\b/i],
    means: () => 'They get everything you filmed, and can cut new videos from it without paying again.',
    ask: () => 'Could we limit delivery to the finished videos? Raw footage is something I license separately, and I can send a price.',
  },
  {
    id: 'ai', title: 'AI and your face', name: 'AI use', noun: true,
    yes: [/\bartificial intelligence\b|\bmachine[- ]learning\b|\bgenerative\b|\bdeep ?fakes?\b|\bsynthetic\w*\b|\blarge language\b/i, /\bA\.?I\b/,
      /\b(?:digital|virtual|computer-generated) (?:\w+ )?(?:replicas?|doubles?|twins?|avatars?|likeness|clones?|versions?)\b|\bclon(?:e|es|ed|ing)\b/i,
      /\btrain(?:ing)?\b[^;]{0,50}\b(?:models?|algorithms?)\b/i],
    no: [new RegExp(`\\b${CREATOR} (?:shall|will|must|agrees to) (?:\\w+ )?(?:disclose|label|declare|tell)\\b`, 'i')],
    means: () => 'They could make new videos of you, or train software on your face and voice, without you being there.',
    ask: () => 'Could we remove the AI wording and say that my content, face and voice will not be used to train AI or to make replicas? If you have a specific use in mind, let us agree it separately in writing.',
  },
];

const exclusivity = (s) => durations(s).toSorted((a, b) => b.days - a.days)[0] ?? {};
