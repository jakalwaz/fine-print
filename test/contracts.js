// Whole invented contracts: the marks and the gaps each one should produce.
export const CONTRACTS = [
  {
    name: 'a harsh one-page agreement',
    text: `INFLUENCER AGREEMENT

This Agreement is made between Puddle & Sons Ltd ("Company") and the undersigned ("Influencer").

1. Services. Influencer will create two (2) short videos featuring the Product.

2. Fee. Company will pay Influencer $400. Payment is due Net 90 from receipt of invoice.

3. Rights. All Content is a work made for hire and the sole property of Company. Company may use the Content in all media, worldwide, in perpetuity, including paid advertising.

4. Exclusivity. Influencer shall not work with any competitor for twelve (12) months.

5. Changes. Influencer shall make unlimited revisions.

6. Liability. Influencer shall indemnify Company from all claims.`,
    marks: ['slow', 'ownership', 'media', 'forever', 'ads', 'exclusive', 'revisions', 'indemnity'],
    missing: ['latefee', 'killfee', 'ai'],
  },
  {
    name: 'a fair agreement',
    text: `CREATOR AGREEMENT

This Agreement is between Thistle Kettle Co ("Brand") and the creator named below ("Creator").

1. Work. Creator will make one vertical video of up to 45 seconds.

2. Fee. Brand will pay $900 within 14 days of delivery. Late payments accrue interest at 2% per month.

3. Usage. Brand may post the video on its own organic channels for 60 days. Paid ads are not included and need a separate fee. Creator keeps ownership of the video.

4. Changes. The Fee covers two rounds of revisions.

5. Cancelling. If Brand cancels after filming, Brand pays 50% of the Fee.

6. AI. Brand will not use the video or Creator's likeness to train AI or make replicas.`,
    marks: [], missing: [],
  },
  {
    name: 'a vague email-style deal',
    text: `Hi! Here are the terms for the campaign.

You will make three videos for Moon Bucket and send them to us for approval.

We will pay you after the campaign. We can use the videos on our channels.

If you are happy with this, reply "agreed" and we will send the product.`,
    marks: [], missing: ['fee', 'paydate', 'usageend', 'latefee', 'killfee', 'rounds', 'adsunsaid', 'ai'],
  },
  {
    name: 'an agency agreement with a client behind it',
    text: `TALENT SERVICES AGREEMENT between Fernlight Agency ("Agency") and Talent.

Compensation: €1,200 total. Agency shall remit payment within thirty (30) days after receiving payment from Client.

Usage: Client may use the Deliverables for twelve (12) months on its owned channels. Talent shall authorize Spark Ads for the same period.

Term: this Agreement renews automatically each month unless Talent gives 30 days' notice.

Termination: Agency may cancel at any time without payment to Talent.

Talent will supply raw footage on request. Up to two rounds of edits are included.`,
    marks: ['waits', 'ads', 'renewal', 'terminate', 'nokill', 'raw'],
    missing: ['latefee', 'ai'],
  },
];
