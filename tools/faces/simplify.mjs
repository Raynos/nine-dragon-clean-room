// Fewer triangles, with the face's own kept longest. Called by pack.py.
//   node tools/faces/simplify.mjs FOLDER name=file:triangles[,file:triangles] ...
// FOLDER holds p.f32 (places), n.f32 (normals) and each file's triangles as u32. Writes FOLDER/name.out
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';

await MeshoptSimplifier.ready;
const [folder, ...wanted] = process.argv.slice(2);
// edges stay where they are, or the neck would leave the collar; but a tooth seen from afar may lose its shape
const free = (name, file) => name === 'far' && (file === 'front' || file === 'back');
const read = (file, Kind) => { const b = readFileSync(join(folder, file)); return new Kind(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const places = read('p.f32', Float32Array), normals = read('n.f32', Float32Array);
for (const job of wanted) {
  const [name, parts] = job.split('=');
  const kept = parts.split(',').flatMap((part) => {
    const [file, most] = part.split(':'), all = read(file, Uint32Array);
    if (most * 3 >= all.length) return [...all];
    return [...MeshoptSimplifier.simplifyWithAttributes(all, places, 3, normals, 3, [.35, .35, .35], null, most * 3, 1, free(name, file) ? ['Prune'] : ['LockBorder'])[0]];
  });
  writeFileSync(join(folder, `${name}.out`), Uint32Array.from(kept));
  console.log(name, kept.length / 3, 'triangles');
}
