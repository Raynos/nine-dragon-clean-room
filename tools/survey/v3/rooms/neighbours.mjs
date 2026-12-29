// Check a short list against the live neighbouring district geometry before
// cutting any wall. This includes guards, static props and registered signs.
// The cut judge, room walk and streaming front tests remain separate.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport } from 'vite';
import { surfaces } from '../scene.mjs';
import { footprint, offset } from './fit.mjs';
import { indexSites } from './surfaces.mjs';

const root = resolve(import.meta.dirname, '../../../..');
const load = async name => (await runnerImport(join(root, 'src', name + '.ts'), {
  root, configFile: false, logLevel: 'error',
})).module;
const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Usage: node tools/survey/v3/rooms/neighbours.mjs <sites.json> <output.json>');
const { SHAPES } = await load('zone/city/bake');
const { EVERY, withRooms } = await load('zone/city/district');
const { ROOMS } = await load('zone/city/cuts-now');
const { overlap } = await load('zone/city/cut');

function measure(q) {
  const a = q.turn * Math.PI / 180;
  const rear = q.rear && offset(q.foot, { c: Math.cos(a), s: Math.sin(a) }, 0, 0, -q.deep - .42);
  const { room, approach } = footprint(q.foot, a, q);
  const back = rear ? footprint(rear, a + Math.PI, q).approach : null;
  const boxes = [room, approach, back].filter(Boolean);
  return { id: q.id, room, approach, back, affected: [], boxes, issues: [] };
}
const inputRows = JSON.parse(readFileSync(input)), sites = inputRows.map(measure);
const ignore = new Set(inputRows.map(q => q.child).filter(Boolean));
const near = ({ min, max }, { x, y, z, hx, hy, hz }) => {
  const pad = hx + hz + 6;
  return x > min.x - pad && x < max.x + pad && y > min.y - hy - 3 &&
    y < max.y + hy + 3 && z > min.z - pad && z < max.z + pad;
};
const neighbours = EVERY.filter(c => c.open && !ignore.has(c.id) && sites.some(q => near(c.box, q.room)));
for (const [i, q] of sites.entries()) {
  const wider = b => ({ ...b, hx: b.hx + .12, hz: b.hz + .12 });
  for (const other of sites.slice(i + 1)) if (q.boxes.some((a, j) => other.boxes.some((b, k) =>
    (!j || !k) && overlap(wider(a), wider(b))))) {
    q.issues.push({ conflicts: other.id });
    other.issues.push({ conflicts: q.id });
  }
}
for (const phone of [false, true]) {
  const tier = phone ? 'phone' : 'desktop';
  const { test, probes } = indexSites(sites);
  let triangles = 0;
  const draw = { triangle(a, b, c, _mask, tag) {
    test([...a, ...b, ...c], 0, tag, triangles++, tier);
  } };
  const index = { group: tag => tag };
  for (const card of neighbours) {
    const make = SHAPES['../../districts/' + card.id + '/shapes.ts'];
    if (!make) continue;
    const built = withRooms(make({ phone }), ROOMS.filter(r => r.group === card.id));
    const { x, y, z } = built.at ?? { x: 0, y: 0, z: 0 };
    surfaces(draw, index, card.id, built.look, [x, y, z]);
    for (const q of sites) {
      if (!near(card.box, q.room)) continue;
      for (const b of built.ground.solids) {
        const at = { ...b, x: b.x + x, y: b.y + y, z: b.z + z };
        if (Math.abs(at.x - q.room.x) > at.hx + at.hz + 12 ||
            Math.abs(at.z - q.room.z) > at.hx + at.hz + 12) continue;
        const i = q.boxes.findIndex(r => overlap(r, at));
        if (i < 0) continue;
        q.issues.push({ tier, body: card.id, part: ['room', 'front', 'exit'][i], at });
        break;
      }
    }
  }
  for (const { q, fault } of probes) if (fault) q.issues.push(fault);
  console.log(tier, neighbours.length, 'neighbours', triangles, 'triangles tested');
}
const report = sites.map(({ id, issues }) => ({ id, issues }));
writeFileSync(output, JSON.stringify(report, null, 1) + '\n', { flag: 'wx' });
console.log(report.filter(q => !q.issues.length).length, 'clear of', report.length);
