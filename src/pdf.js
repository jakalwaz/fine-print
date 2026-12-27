/** Groups the text pieces of a page into lines, with a blank line wherever the gap says "new paragraph". */
export function pageLines(items) {
  const lines = [];
  for (const { str, transform, height } of items) {
    if (str === undefined) continue;
    const y = transform[5], last = lines.at(-1);
    if (last && (str.trim() === '' || Math.abs(last.y - y) < (last.height || height || 8) * 0.5)) last.text += str;
    else if (str.trim()) lines.push({ y, height, text: str });
  }
  const gaps = lines.slice(1).map((l, i) => lines[i].y - l.y).filter((g) => g > 0).sort((a, b) => a - b);
  const usual = gaps[Math.floor(gaps.length / 3)] ?? 0;
  return lines.map((l, i) => ({ text: l.text.trim(), apart: i > 0 && Math.abs(lines[i - 1].y - l.y) > usual * 1.35 }));
}

const shape = (line) => line.text.replace(/\d+/g, '#');
const PAGE_NUMBER = /^(?:page\s*)?\d{1,3}(?:\s*(?:of|\/)\s*\d{1,3})?$/i;

/** Drops page numbers, and headers or footers that repeat on most pages. */
export function withoutFurniture(pages) {
  const edges = pages.flatMap((p) => [...new Set([p[0], p.at(-1)].filter(Boolean).map(shape))]);
  const repeated = (line) => pages.length > 1 && edges.filter((e) => e === shape(line)).length > pages.length / 2;
  return pages.map((p) => p.filter((line, i) => !((i === 0 || i === p.length - 1) && (repeated(line) || PAGE_NUMBER.test(line.text)))));
}

export async function pdfText(bytes) {
  const pdfjs = await import(new URL('vendor/pdf.js', document.baseURI).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.js', document.baseURI).href;
  const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false, verbosity: 0 });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let n = 1; n <= pdf.numPages; n++) pages.push(pageLines((await (await pdf.getPage(n)).getTextContent()).items));
    const blank = pages.flatMap((p, i) => (p.map((l) => l.text).join('').length < 20 ? [i + 1] : []));
    const text = withoutFurniture(pages).map((p) => p.map((l) => (l.apart ? `\n${l.text}` : l.text)).join('\n')).join('\n');
    return { text, blank, pages: pages.length };
  } finally {
    await task.destroy();
  }
}
