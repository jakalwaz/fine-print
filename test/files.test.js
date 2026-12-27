import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { unzip } from '../src/docx.js';
import { pageLines, withoutFurniture } from '../src/pdf.js';
import { read } from '../src/find.js';

/** A one-file zip, enough to check the reader. */
function zip(name, text, method = 8) {
  const data = method ? deflateRawSync(text) : Buffer.from(text), n = Buffer.from(name);
  const local = Buffer.alloc(30), central = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(n.length, 26);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(method, 10); central.writeUInt32LE(data.length, 20); central.writeUInt16LE(n.length, 28);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + n.length + data.length, 16);
  return new Uint8Array(Buffer.concat([local, n, data, central, n, end]));
}
const line = (str, y, height = 10) => ({ str, height, transform: [1, 0, 0, 1, 0, y] });

test('reads a packed or plain file from a zip, and says when it is not there', async () => {
  assert.equal(await unzip(zip('a.xml', 'Fee: £900'), 'a.xml'), 'Fee: £900');
  assert.equal(await unzip(zip('a.xml', 'plain', 0), 'a.xml'), 'plain');
  assert.equal(await unzip(zip('a.xml', 'x'), 'b.xml'), null);
  await assert.rejects(unzip(new Uint8Array(40), 'a.xml'));
});

test('a file that swells when unpacked is refused', async () => {
  await assert.rejects(unzip(zip('a.xml', Buffer.alloc(31_000_000)), 'a.xml'), /too big/);
});

test('PDF pieces become lines, and wide gaps become paragraphs', () => {
  const lines = pageLines([line('Payment is ', 700), line('Net 60.', 700), line('Second line', 686), line('third', 672), line('New paragraph', 640)]);
  assert.deepEqual(lines.map((l) => [l.text, l.apart]), [['Payment is Net 60.', false], ['Second line', false], ['third', false], ['New paragraph', true]]);
});

test('page numbers and repeated headers go, contract lines stay', () => {
  const page = (n, body) => [`Agreement v2 page ${n}`, body, `${n}`].map((text) => ({ text }));
  assert.deepEqual(withoutFurniture([page(1, 'one'), page(2, 'two'), page(3, 'three')]).flat().map((l) => l.text), ['one', 'two', 'three']);
});

test('"late fee: none" still counts as missing', () => {
  assert.ok(read('Late fee: none.').missing.some((g) => g.id === 'latefee'));
  assert.ok(!read('Overdue invoices accrue a late fee of 2%.').missing.some((g) => g.id === 'latefee'));
});
