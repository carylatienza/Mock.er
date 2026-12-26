// Reads the 8-bit RGBA or RGB PNGs in tests/fixtures without a browser or a dependency.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

/** @returns {{ width: number, height: number, data: Uint8ClampedArray }} */
export function readPng(path) {
  const file = readFileSync(path);
  const width = file.readUInt32BE(16), height = file.readUInt32BE(20);
  const channels = { 2: 3, 6: 4 }[file[25]];
  if (file[24] !== 8 || !channels || file[28]) throw new Error('Only 8-bit, non-interlaced RGB and RGBA are supported.');
  const parts = [];
  for (let at = 8; at < file.length;) {
    const length = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const left = i >= channels ? rows[y * stride + i - channels] : 0;
      const up = y ? rows[(y - 1) * stride + i] : 0;
      const corner = y && i >= channels ? rows[(y - 1) * stride + i - channels] : 0;
      let add = 0;
      if (filter === 1) add = left;
      else if (filter === 2) add = up;
      else if (filter === 3) add = (left + up) >> 1;
      else if (filter === 4) {
        const dl = Math.abs(up - corner), du = Math.abs(left - corner), dc = Math.abs(left + up - 2 * corner);
        add = dl <= du && dl <= dc ? left : du <= dc ? up : corner;
      }
      rows[y * stride + i] = raw[y * (stride + 1) + 1 + i] + add;
    }
  }
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    for (let c = 0; c < 3; c++) data[i * 4 + c] = rows[i * channels + c];
    data[i * 4 + 3] = channels === 4 ? rows[i * 4 + 3] : 255;
  }
  return { width, height, data };
}
