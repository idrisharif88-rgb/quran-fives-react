import zlib from 'node:zlib';

// قارئ ZIP صغير لملف Word (.docx) بلا مكتبة: يجد الملف في الفهرس المركزي ويفكّ ضغطه (deflate أو مخزَّن).
const MAX_OUT = 64 * 1024 * 1024;   // ملف مضغوط خبيث يتمدّد إلى ما لا نهاية

export function readZipEntry(buf, name) {
  // نهاية الفهرس المركزي: التوقيع 0x06054b50 في آخر 64KB
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not-zip');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad-zip');
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const entry = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (entry === name) {
      if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error('bad-zip');
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return zlib.inflateRawSync(data, { maxOutputLength: MAX_OUT });
      throw new Error('zip-method');
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}
