# Fine print

Read a brand deal before you sign it. Paste a contract, or drop in a PDF, DOCX or TXT, and Fine print marks the clauses that cost creators money: usage with no end date, paid ads, exclusivity, slow pay, endless revisions and more. Each mark comes with the words it found, one plain sentence on what they mean, and a polite reply you can copy. It also lists what the contract leaves out, such as a pay date or a late fee, and puts all your asks into one email.

It is free, and the contract never leaves your browser. There is no upload, no AI and no account. The page also carries a security policy that tells the browser to block its scripts from connecting to any server.

This is a reader's aid, not legal advice, and it can miss things.

![A marked-up sample contract with notes beside it](screenshot.png)

## Run it

```
npm install
npm run build
npm test
```

Then open `site/index.html` through any static server, for example `npx esbuild --servedir=site`. The `site/` folder is self-contained and uses relative paths, so you can host it anywhere. "Try the sample" opens an invented contract that is bad on purpose.

With a note focused, `N` and `P` move to the next and previous mark.

## What it looks for

- **Your work:** usage with no end, any media, paid ads and whitelisting, ownership and work for hire, raw footage, AI replicas and training.
- **Your money:** waits over 30 days, pay that depends on a client, approval or results, cancelling without pay, unlimited revisions, refunds and deductions.
- **Your freedom and risk:** exclusivity (how long, how wide), one-sided termination, behaviour clauses, indemnity, automatic renewal.
- **Missing:** the fee, a pay date, a usage end date, a late fee, a cancellation fee, a revision limit, and any word on paid ads or AI.

## How it works

It is a list of word patterns, not a model, so the same contract always gives the same marks.

- `src/rules-rights.js`, `src/rules-money.js`: the rules, with the explanation and reply for each.
- `src/words.js`: lengths of time ("ninety (90) days") and negation ("excluding paid media").
- `src/find.js`: splits text into sentences and runs the rules. `src/missing.js`: the gaps.
- `src/text.js`: rejoins lines that a PDF or an email broke. `src/pdf.js`, `src/docx.js`, `src/open-file.js`: reading files. PDFs use [pdf.js](https://mozilla.github.io/pdf.js/), loaded only when you open one.
- `src/view.js`, `src/main.js`: the page. Contract text is only ever added as text, never as HTML.

To add a wording, put the sentence in `test/clauses.js` first, watch it fail, then widen the rule.

## How often it is wrong

The rules were measured on sentences written after them, counted on the first run, before any fix:

| Set | Sentences | Marks missed | False alarms |
| --- | --- | --- | --- |
| Unusual paraphrases | 68 | 28 of 43 | 4 |
| Typical contract, term sheet and email wording, written without sight of the rules | 100 | 13 of 65 | 4 |

The rules were improved after each run, so both sets are now regression tests and no longer say how it does on new wording. All of these sentences are invented. It has not been measured on real signed contracts. `node tools/measure.mjs held-back-2` prints the current result.

## Limits

- English only. Unusual wording gets past it, so read the parts without marks too.
- It reads one sentence at a time. A clause that gets its meaning from a definition or a schedule elsewhere can be missed or misread.
- A gap is only "missing" from the text you gave it. It may be in a separate brief or email.
- Scanned PDFs have no text to read. The page says so and asks you to paste the text instead.
- PDFs with columns or complicated tables can come out in the wrong order. Old `.doc` files need saving as DOCX.
- The replies are starting points. The numbers in them (30 days, two rounds, 50%) are common asks, not rules.

## Licence

MIT, see `LICENSE`. STIX Two Text, Public Sans and Nanum Pen Script are under the SIL Open Font License (`site/fonts/`). pdf.js is under Apache 2.0 (`site/vendor/`).
