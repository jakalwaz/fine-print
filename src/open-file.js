import { docxText } from './docx.js';
import { pdfText } from './pdf.js';

const MAX_BYTES = 25_000_000;
const SCANNED = 'This PDF is a picture of a contract, so there is no text in it to read. Open it in an app that can recognise text (Google Drive, Adobe Acrobat and most phone scanners can), then paste the text here.';

/** An error whose message is written for the person using the page. */
export class Unreadable extends Error {}

function plainText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

async function readPdf(bytes) {
  try {
    const { text, blank, pages } = await pdfText(bytes);
    if (!text.trim() || blank.length === pages) throw new Unreadable(SCANNED);
    const warning = blank.length ? `${blank.length === 1 ? 'Page' : 'Pages'} ${blank.join(', ')} had no text to read, so check ${blank.length === 1 ? 'it' : 'them'} yourself. It may be blank or a scan.` : '';
    return { text, warning };
  } catch (error) {
    if (error instanceof Unreadable) throw error;
    if (error?.name === 'PasswordException') throw new Unreadable('This PDF is locked with a password. Open it, save a copy without the password, and try that.');
    throw new Unreadable('This PDF could not be opened. It may be damaged. Try saving it again, or paste the text.');
  }
}

async function readDocx(bytes) {
  let text;
  try { text = await docxText(bytes); } catch { throw new Unreadable('This Word file could not be opened. Try saving it again as DOCX or PDF, or paste the text.'); }
  if (!text.trim()) throw new Unreadable('There is no text in this Word file. If the pages are pictures, paste the text instead.');
  return { text, warning: '' };
}

/** Turns a dropped file into { text, warning }. Goes by the first bytes, not by the file name. */
export async function openFile(file) {
  if (file.size > MAX_BYTES) throw new Unreadable('This file is over 25 MB, which is too big to read here. Paste the text instead.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const starts = String.fromCharCode(...bytes.subarray(0, 1024));
  if (starts.includes('%PDF-')) return readPdf(bytes);
  if (starts.startsWith('PK')) return readDocx(bytes);
  if (starts.startsWith('\xd0\xcf\x11\xe0')) throw new Unreadable('This is an old or locked Word file. Save it as DOCX or PDF without a password, or paste the text.');
  if (!/\.(?:txt|text|md)$/i.test(file.name) && !file.type.startsWith('text/')) throw new Unreadable('Fine print reads PDF, DOCX and TXT files. For anything else, paste the text.');
  const text = plainText(bytes);
  if (!text.trim()) throw new Unreadable('This file is empty.');
  return { text, warning: '' };
}
