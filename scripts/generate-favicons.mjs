// Regenerate all raster icons from the V2 vector: node scripts/generate-favicons.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const svg = await readFile(path.join(publicDir, 'favicon.svg'), 'utf8');
const files = new Map([[16, 'favicon-16x16.png'], [32, 'favicon-32x32.png'], [180, 'apple-touch-icon.png'], [512, 'icon-512.png']]);
const frames = [];
for (const size of [16, 32, 48, 180, 512]) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  if (files.has(size)) await writeFile(path.join(publicDir, files.get(size)), png);
  if (size <= 48) frames.push({ size, png });
}
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
for (const [index, { size, png }] of frames.entries()) {
  const pos = 6 + index * 16;
  header.writeUInt8(size, pos);
  header.writeUInt8(size, pos + 1);
  header.writeUInt16LE(1, pos + 4);
  header.writeUInt16LE(32, pos + 6);
  header.writeUInt32LE(png.length, pos + 8);
  header.writeUInt32LE(offset, pos + 12);
  offset += png.length;
}
await writeFile(path.join(publicDir, 'favicon.ico'), Buffer.concat([header, ...frames.map(({ png }) => png)]));
