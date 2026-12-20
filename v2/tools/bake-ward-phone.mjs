// Convert Foundry's measured LOD1 handoff to one native metalwork mesh and one
// sheet of lettering. No GLTF loader, texture fetches or Blender in the game.
// Run with node v2/tools/bake-ward-phone.mjs /path/to/ND_Payphone_LOD1.glb
// art 2d49f27b5717c4b1a3eeeca0a8cd20205e43fde3, art/nine-dragon-catalogue/
// integration-ready/props. The mount is the rear centre, positive Z faces out.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const glb = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(glb).digest('hex'),
  '963302b68083a74e5311990d278b9f35a96b1ebc909776ebd2b5da2aae1707b0');
const size = glb.readUInt32LE(12), bin = 28 + size;
const doc = JSON.parse(glb.toString('utf8', 20, 20 + size));
function data(id, type) {
  const a = doc.accessors[id], v = doc.bufferViews[a.bufferView];
  assert.equal(a.type, type);
  assert.equal(a.componentType, type === 'SCALAR' ? 5123 : 5126);
  assert.ok(!v.byteStride);
  const start = bin + v.byteOffset + (a.byteOffset ?? 0);
  return { count: a.count, start };
}

// Per part: palette entry and two counts. Positions are in 1/32000 m.
// The wall, handset, flags and cord keep their normals. Three printed
// surfaces keep the actual UVs of each key and instruction plate instead.
const blocks = [];
let triangles = 0;
for (const node of doc.nodes) {
  if (node.mesh === undefined) continue;
  assert.ok(!node.matrix && !node.scale && !node.rotation);
  const [p] = doc.meshes[node.mesh].primitives;
  const print = [3, 7, 10].includes(p.material);
  const pos = data(p.attributes.POSITION, 'VEC3'), idx = data(p.indices, 'SCALAR');
  const detail = print ? data(p.attributes.TEXCOORD_0, 'VEC2') : data(p.attributes.NORMAL, 'VEC3');
  const block = Buffer.alloc(5 + pos.count * (print ? 8 : 9) + idx.count * 2);
  block.writeUInt8(p.material);
  block.writeUInt16LE(pos.count, 1);
  block.writeUInt16LE(idx.count, 3);
  let cursor = 5;
  for (let i = 0; i < pos.count; i++) {
    for (let j = 0; j < 3; j++) {
      const x = glb.readFloatLE(pos.start + (3*i+j)*4) + node.translation[j];
      cursor = block.writeInt16LE(Math.round(x * 32000), cursor);
    }
    for (let j = 0; j < (print ? 2 : 3); j++) {
      const v = glb.readFloatLE(detail.start + ((print ? 2 : 3)*i+j)*4);
      cursor = print ? block.writeUInt8(Math.round(v * 255), cursor)
        : block.writeInt8(Math.round(v * 127), cursor);
    }
  }
  glb.copy(block, cursor, idx.start, idx.start + idx.count*2);
  blocks.push(block);
  triangles += idx.count/3;
}
assert.equal(triangles, 3241);
const result = Buffer.concat(blocks);
writeFileSync(new URL('../src/cityscape/ward-phone.bin', import.meta.url), result);
console.log(triangles, 'triangles,', result.length, 'bytes');
