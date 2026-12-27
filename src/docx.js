const LIMIT = 30_000_000; // unpacked bytes, so a tiny file cannot swell to fill the memory

/** Reads one file out of a zip, or null if it is not there. A DOCX is a zip of XML files. */
export async function unzip(bytes, wanted) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const [method, size, name, extra, comment, header] = [view.getUint16(at + 10, true), view.getUint32(at + 20, true), view.getUint16(at + 28, true), view.getUint16(at + 30, true), view.getUint16(at + 32, true), view.getUint32(at + 42, true)];
    if (new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name)) === wanted) {
      const start = header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true);
      return inflate(bytes.subarray(start, start + size), method);
    }
    at += 46 + name + extra + comment;
  }
  return null;
}

async function inflate(data, method) {
  const stream = new Blob([data]).stream();
  const decoder = new TextDecoder();
  let text = '', size = 0;
  for await (const chunk of readAll(method === 8 ? stream.pipeThrough(new DecompressionStream('deflate-raw')) : stream)) {
    size += chunk.length;
    if (size > LIMIT) throw new Error('too big');
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

// Safari cannot loop over a stream directly.
async function* readAll(stream) {
  const reader = stream.getReader();
  for (let r = await reader.read(); !r.done; r = await reader.read()) yield r.value;
}

const inside = (node, name) => { for (let n = node.parentNode; n; n = n.parentNode) if (n.nodeName === name) return true; return false; };

function paragraphText(p) {
  return [...p.getElementsByTagName('*')].filter((n) => !inside(n, 'mc:Fallback')).map((n) => {
    if (n.nodeName === 'w:t') return n.textContent; // deleted text sits in w:delText, so it stays out
    return n.nodeName === 'w:tab' && n.parentNode.nodeName === 'w:r' ? ' ' : n.nodeName === 'w:br' ? '\n' : '';
  }).join('');
}

function bodyText(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('broken xml');
  const blocks = [];
  let row = null;
  for (const p of doc.getElementsByTagName('w:p')) {
    if (inside(p, 'w:p')) continue; // a text box: its words are already in the paragraph that holds it
    let tr = p.parentNode;
    while (tr && tr.nodeName !== 'w:tr') tr = tr.parentNode;
    const text = paragraphText(p).trim();
    if (!text) continue;
    // "Payment | Net 60" in a table reads as one line, "Payment: Net 60".
    if (tr && tr === row && blocks.at(-1).length < 60 && !/[.;:]$/.test(blocks.at(-1))) blocks[blocks.length - 1] += `: ${text}`;
    else blocks.push(text);
    row = tr;
  }
  return blocks.join('\n\n');
}

export async function docxText(bytes) {
  const body = await unzip(bytes, 'word/document.xml');
  if (body === null) throw new Error('no document');
  const notes = await unzip(bytes, 'word/footnotes.xml');
  return [bodyText(body), notes ? bodyText(notes) : ''].filter(Boolean).join('\n\n');
}
