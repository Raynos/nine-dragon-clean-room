// Offline only. Input repeats [vertex count, triangle count, material ID],
// positions, normals/UVs/tints and indices per material. No vertex is moved or merged
// across material boundaries. Preserve attachment points at all six extremes.
import { readFileSync } from 'node:fs';
import { MeshoptSimplifier as reduce } from 'meshoptimizer';

const fraction = Number(process.argv[2]);
// Only reviewed surfaces on hard-edged models may simplify across
// duplicated normals. Printed faces and labels keep strict seams.
const faceted = new Set(process.argv.slice(3).map(Number));
if (!(fraction > 0 && fraction < 1)) throw Error('Expected a fraction of faces to retain');
await reduce.ready;
const src = readFileSync(0);
let offset = 0;
function take(Type, count) {
  const view = new Type(src.buffer, src.byteOffset + offset, count);
  offset += view.byteLength;
  if (offset > src.length) throw Error('Truncated prop');
  return view;
}
while (offset < src.length) {
  const [n, triangles, material] = take(Uint32Array,3);
  const xyz = take(Float32Array,3*n), attrs = take(Float32Array,8*n), faces = take(Uint32Array,3*triangles);
  const lock = new Uint8Array(n);
  for (let c=0; c<3; c++) {
    let lo = 0, hi = 0;
    for (let i=1; i<n; i++) {
      if (xyz[3*i+c] < xyz[3*lo+c]) lo = i;
      if (xyz[3*i+c] > xyz[3*hi+c]) hi = i;
    }
    lock[lo] = lock[hi] = 1;
  }
  const [indices] = triangles < 40 ? [faces] : reduce.simplifyWithAttributes(
    faces, xyz, 3, attrs, 8, [.022,.022,.022, .13,.13, .1,.1,.1], lock,
    Math.max(12,Math.floor(triangles*fraction))*3, .006,
    faceted.has(material) ? ['Permissive'] : []);
  process.stdout.write(Buffer.from(Uint32Array.of(indices.length).buffer));
  process.stdout.write(Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength));
}
