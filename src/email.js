/** One polite email with every ask, once per subject. `leftOut` holds the ids the reader unticked. */
export function emailFor({ marks, missing }, leftOut = new Set()) {
  const asks = marks.filter((m, i) => !leftOut.has(m.rule) && marks.findIndex((x) => x.rule === m.rule) === i);
  const gaps = missing.filter((g) => !leftOut.has(`no-${g.id}`));
  if (!asks.length && !gaps.length) return '';
  const changes = asks.map((m, i) => `${i + 1}. ${m.name[0].toUpperCase()}${m.name.slice(1)}. It says: "${m.quote}"\n${m.ask}`);
  return [
    'Hi,',
    'Thanks for sending the agreement over. I have read it through, and there are a few points I would like to sort out before I sign.',
    ...(changes.length ? ['Could we change these?', ...changes] : []),
    ...(gaps.length ? [`Could we ${changes.length ? 'also ' : ''}add these?`, gaps.map((g) => `- ${g.ask[0].toUpperCase()}${g.ask.slice(1)}`).join('\n')] : []),
    'I am happy to talk any of this through. If it works for you, please send an updated copy and I will take another look.',
    'Thanks,',
  ].join('\n\n');
}
