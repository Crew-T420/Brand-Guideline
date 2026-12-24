// Makes a zip from [name, bytes] pairs with what Node already has.
import { deflateRawSync, crc32 } from 'node:zlib';

const header = (sig, size, fields) => {
  const b = Buffer.alloc(size);
  let p = b.writeUInt32LE(sig, 0);
  for (const [value, bytes] of fields) p = b.writeUIntLE(value, p, bytes);
  return b;
};

export const zip = (files) => {
  const body = [], index = [];
  let offset = 0;
  for (const [name, bytes] of files) {
    const n = Buffer.from(name), data = Buffer.from(bytes), packed = deflateRawSync(data, { level: 9 });
    // version, UTF-8 names, deflate, time, date (1 January 2027), checksum, sizes, name length, extra length
    const common = [[20, 2], [0x800, 2], [8, 2], [0, 2], [0x5e21, 2], [crc32(data), 4], [packed.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
    body.push(header(0x04034b50, 30, common), n, packed);
    index.push(header(0x02014b50, 46, [[20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]), n);
    offset += 30 + n.length + packed.length;
  }
  const dir = Buffer.concat(index);
  const end = header(0x06054b50, 22, [[0, 2], [0, 2], [files.length, 2], [files.length, 2], [dir.length, 4], [offset, 4], [0, 2]]);
  return Buffer.concat([...body, dir, end]);
};
