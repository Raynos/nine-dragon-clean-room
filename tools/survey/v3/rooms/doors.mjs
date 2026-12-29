// Materialize full boxes from the actual furniture plans, with their own
// doors and normals. This output goes to tools/zone/cuts.mjs --only.
// A court, rooftop or inset against a wall has nothing to cut out.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport } from 'vite';

const root = resolve(import.meta.dirname, '../../../..');
const load = async file => (await runnerImport(join(root, file), { configFile: false, root, logLevel: 'error' })).module;
const [output, ...names] = process.argv.slice(2);
if (!output || !names.length || names.some(s => !/^[a-z][a-z0-9-]+$/.test(s)) || new Set(names).size !== names.length)
  throw new Error('Usage: node tools/survey/v3/rooms/doors.mjs <new scratch JSON> <child-id> [<child-id> ...]');
const { boresWall, opening } = await load('src/zone/rooms/street/plan.ts');
const { rowOf } = await load('src/zone/city/cuts.ts');
const seen = new Set(), groups = new Set(), cuts = [];
for (const id of names) {
  const { rooms } = await load('src/districts/' + id + '/site.ts');
  const { houses } = await load('src/districts/' + id + '/shapes.ts');
  const { zone } = await load('src/districts/' + id + '/zone.ts');
  const built = houses();
  if (built.length !== rooms.length || zone.id !== id) throw new Error('Build does not match ' + id);
  for (const q of rooms) {
    const b = built.find(r => r.site.id === q.id);
    if (!b || b.site.area !== id || seen.has(q.id)) throw new Error('Missing, repeated or misplaced door ' + q.id);
    seen.add(q.id);
    if (!boresWall(q)) continue;
    const room = opening(q), raw = b.cut;
    if (room.group !== id || raw.group !== id || room.id !== raw.id) throw new Error('Mismatched groups at ' + q.id);
    const check = { ...raw.box, hy: raw.box.hy - .01, y: raw.box.y + .01 };
    if (rowOf(room).some((v, i) => v !== rowOf({ ...raw, box: check })[i])) throw new Error('Trim mismatch at ' + q.id);
    cuts.push({ ...raw, cell: id, door: q.foot, turn: q.turn, hole: { x: 0, ...q.hole } });
    groups.add(id);
  }
}
writeFileSync(resolve(output), JSON.stringify(cuts, null, 1) + '\n', { flag: 'wx' });
console.log(seen.size + ' rooms, ' + cuts.length + ' full apertures' + (groups.size ? ' --only ' + [...groups].join(',') : ''));
