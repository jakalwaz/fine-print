/** Makes an element. Strings become text nodes, never HTML, so contract text stays inert. */
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** A paragraph with its marked stretches highlighted. Overlapping marks share a highlight. */
function clauseText(text, marks) {
  const cuts = [...new Set([0, text.length, ...marks.flatMap((m) => [m.start, m.end])])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((from, i) => {
    const piece = text.slice(from, cuts[i + 1]);
    const on = marks.filter((m) => m.start <= from && m.end >= cuts[i + 1]);
    if (!on.length) return piece;
    const mark = el('mark', {}, piece);
    mark.dataset.notes = on.map((m) => m.key).join(' ');
    return mark;
  });
}

const tick = (id, checked) => el('label', { className: 'tick' }, Object.assign(el('input', { type: 'checkbox', checked, value: id })), ' Put it in the email');

function note(mark, repeat, leftOut) {
  const article = el('article', { className: 'note', id: `note-${mark.key}`, tabIndex: -1 },
    el('h3', {}, repeat ? `${mark.title}, again` : mark.title),
    el('p', {}, el('q', {}, mark.phrase), ` ${mark.means}`));
  article.dataset.key = mark.key;
  if (!repeat) {
    const copy = el('button', { type: 'button', className: 'plain' }, 'Copy this ask');
    copy.dataset.copy = mark.ask;
    article.append(el('details', {}, el('summary', {}, 'What to ask for'), el('p', { className: 'ask' }, mark.ask), copy), tick(mark.rule, !leftOut.has(mark.rule)));
  }
  return article;
}

/** The contract: each paragraph on the paper, with its notes beside it on the pad. */
export function contract({ paragraphs, marks }, leftOut) {
  const seen = new Set();
  return paragraphs.map((text, i) => {
    const here = marks.filter((m) => m.paragraph === i);
    const notes = here.map((m) => { const repeat = seen.has(m.rule); seen.add(m.rule); return note(m, repeat, leftOut); });
    return el('div', { className: notes.length ? 'row marked' : 'row' }, el('p', { className: 'clause' }, ...clauseText(text, here)), el('div', { className: 'notes' }, ...notes));
  });
}

export const gaps = (missing, leftOut) => missing.map((g) => el('li', {}, el('h3', {}, g.title), el('p', {}, g.means), tick(`no-${g.id}`, !leftOut.has(`no-${g.id}`))));

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const tally = ({ marks, missing }) => `${count(marks.length, 'mark', 'marks')}, ${missing.length ? `${count(missing.length, 'thing', 'things')} missing` : 'nothing on the missing list'}`;
