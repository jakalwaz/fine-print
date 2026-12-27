import { emailFor } from './email.js';
import { read } from './find.js';
import { openFile, Unreadable } from './open-file.js';
import { SAMPLE } from './sample.js';
import { contract, gaps, tally } from './view.js';

const MAX_TEXT = 400_000;
const $ = (id) => document.getElementById(id);
let result = null, leftOut = new Set(), job = 0, current;

const say = (text, bad = false) => { $('status').textContent = text; $('status').classList.toggle('bad', bad); };

/** Things worth knowing about the text itself, before trusting the marks. */
function cautions(text, { marks, missing }) {
  const words = text.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  const english = words.filter((w) => /^(?:the|of|and|to|will|shall|is|for|in|a|you|we)$/.test(w)).length / (words.length || 1);
  if (words.length > 30 && english < 0.1) return 'This does not look like English. The checks only know English wording, so they will miss most things here.';
  if (words.length < 40) return 'This is very short. Paste the whole contract to see what is missing from it.';
  if (!marks.length) return `None of the checks matched${missing.length ? ', though some things are missing' : ''}. That can also mean the wording is unusual, so read it closely yourself.`;
  return '';
}

function showEmail() {
  const email = emailFor(result, leftOut);
  $('email-text').textContent = email || 'Nothing is ticked, so there is nothing to ask for.';
  $('copy-email').disabled = $('copy-top').disabled = !email;
  $('copy-email').dataset.copy = $('copy-top').dataset.copy = email;
}

function show(text, name, warning = '') {
  if (!text.trim()) { say('Paste some contract text first, or choose a file.', true); $('text').focus(); return; }
  if (text.length > MAX_TEXT) { say('That is far longer than a contract. Paste only the agreement itself.', true); return; }
  const found = read(text);
  leftOut = new Set(); current = undefined;
  result = { ...found, marks: found.marks.map((m, key) => ({ ...m, key: String(key) })) };
  $('name').textContent = name;
  $('tally').textContent = tally(result);
  $('caution').textContent = [warning, cautions(text, result)].filter(Boolean).join(' ');
  $('contract').replaceChildren(...contract(result, leftOut));
  $('gaps').replaceChildren(...gaps(result.missing, leftOut));
  $('missing').hidden = !result.missing.length;
  $('to-missing').hidden = !result.missing.length;
  $('previous').disabled = $('next').disabled = !result.marks.length;
  $('contract').querySelector('details')?.setAttribute('open', '');
  showEmail();
  say('');
  document.body.dataset.view = 'reading';
  scrollTo(0, 0);
  $('name').focus({ preventScroll: true });
}

async function take(file) {
  const mine = ++job;
  say(`Reading ${file.name}`);
  try {
    const { text, warning } = await openFile(file);
    if (mine === job) show(text, file.name, warning);
  } catch (error) {
    if (mine !== job) return;
    document.body.dataset.view = 'start';
    say(error instanceof Unreadable ? error.message : 'This file could not be read. Paste the text instead.', true);
  }
}

/** Moves to the next or previous note, starting from the last one looked at, or from what is on screen. */
function step(by) {
  const notes = [...document.querySelectorAll('.note')];
  const now = notes.findIndex((n) => n.dataset.key === current);
  const onScreen = by > 0 ? notes.find((n) => n.getBoundingClientRect().top > 60) ?? notes[0] : notes.findLast((n) => n.getBoundingClientRect().top < 60) ?? notes.at(-1);
  const next = now < 0 ? onScreen : notes[(now + by + notes.length) % notes.length];
  next.focus({ preventScroll: true });
  next.closest('.row').scrollIntoView({ block: 'start' });
  const { top, height } = next.getBoundingClientRect(), rowTop = next.closest('.row').getBoundingClientRect().top;
  if (top - rowTop + height > innerHeight - 100) next.scrollIntoView({ block: 'center' });
  point(next.dataset.key);
}

async function copy(button) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.textContent = 'Copied'; $('told').textContent = 'Copied';
    setTimeout(() => { button.textContent = label; $('told').textContent = ''; }, 1600);
  } catch {
    const text = button.closest('details')?.querySelector('.ask') ?? $('email-text');
    getSelection().selectAllChildren(text);
    text.scrollIntoView({ block: 'center' });
    $('told').textContent = 'The browser blocked copying. The text is selected, so copy it yourself.';
  }
}

/** Darkens the highlight that belongs to a note. */
function point(key) {
  current = key ?? current;
  document.querySelectorAll('#contract mark').forEach((m) => m.classList.toggle('on', m.dataset.notes.split(' ').includes(current)));
}

$('form').addEventListener('submit', (e) => { e.preventDefault(); job++; show($('text').value, 'Pasted contract'); });
$('sample').addEventListener('click', () => { job++; show(SAMPLE, 'Sample contract, invented for practice'); });
$('choose').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => { if ($('file').files[0]) take($('file').files[0]); $('file').value = ''; });
$('another').addEventListener('click', () => { result = null; $('contract').replaceChildren(); $('text').value = ''; document.body.dataset.view = 'start'; scrollTo(0, 0); $('text').focus(); });
$('next').addEventListener('click', () => step(1));
$('previous').addEventListener('click', () => step(-1));
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || !document.activeElement?.closest('.note')) return;
  if (e.key === 'n') step(1);
  if (e.key === 'p') step(-1);
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) copy(b); });
document.addEventListener('change', (e) => {
  if (!e.target.matches('.tick input')) return;
  leftOut = new Set([...leftOut].filter((id) => id !== e.target.value).concat(e.target.checked ? [] : [e.target.value]));
  showEmail();
});
for (const type of ['focusin', 'pointerover']) $('contract').addEventListener(type, (e) => point(e.target.closest('.note')?.dataset.key));

const carriesFile = (e) => e.dataTransfer?.types.includes('Files');
addEventListener('dragover', (e) => { if (carriesFile(e)) { e.preventDefault(); $('drop').hidden = false; } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').hidden = true; });
addEventListener('drop', (e) => { if (!carriesFile(e)) return; e.preventDefault(); $('drop').hidden = true; if (e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); });
