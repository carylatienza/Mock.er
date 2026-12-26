// Removes textures, materials, and UVs from public/jersey.glb. The loader replaces
// all three, so visitors would download them for nothing. Run once per new model.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../public/jersey.glb', import.meta.url);
const glb = readFileSync(file);
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
const bin = glb.subarray(28 + jsonLength);

for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
  delete p.material;
  for (const name of Object.keys(p.attributes)) if (!['POSITION', 'NORMAL'].includes(name)) delete p.attributes[name];
}
for (const key of ['images', 'textures', 'samplers', 'materials', 'extensionsUsed', 'extensionsRequired']) delete gltf[key];

const accessors = [], views = [], chunks = [];
let offset = 0;
const keep = (index) => {
  const accessor = { ...gltf.accessors[index] };
  const view = { ...gltf.bufferViews[accessor.bufferView] };
  const start = view.byteOffset ?? 0;
  const bytes = bin.subarray(start, start + view.byteLength);
  const padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
  views.push({ ...view, buffer: 0, byteOffset: offset });
  accessor.bufferView = views.length - 1;
  accessors.push(accessor);
  chunks.push(padded);
  offset += padded.length;
  return accessors.length - 1;
};
for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
  for (const name of Object.keys(p.attributes)) p.attributes[name] = keep(p.attributes[name]);
  if (p.indices !== undefined) p.indices = keep(p.indices);
}
Object.assign(gltf, { accessors, bufferViews: views, buffers: [{ byteLength: offset }] });

const chunk = (type, data) => {
  const head = Buffer.alloc(8);
  head.writeUInt32LE(data.length, 0);
  head.write(type, 4, 'latin1');
  return Buffer.concat([head, data]);
};
const text = Buffer.from(JSON.stringify(gltf));
const body = Buffer.concat([
  chunk('JSON', Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, ' ')])),
  chunk('BIN\0', Buffer.concat(chunks)),
]);
const header = Buffer.alloc(12);
header.write('glTF', 0, 'latin1');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + body.length, 8);
writeFileSync(file, Buffer.concat([header, body]));
console.log(`${glb.length} -> ${12 + body.length} bytes`);
