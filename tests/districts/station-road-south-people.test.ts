// The people on the street south of Station Road and on its bridge (D24) have room, and nobody walks through a bench, a lamp or a find.
import { expect, test } from 'vitest';
import { people as bridges } from '../../src/districts/station-road-bridge/people';
import { bridge, LAMPS, STANDS, VIEW } from '../../src/districts/station-road-bridge/plan';
import { zone } from '../../src/districts/station-road-bridge/zone';
import { LAMPS as POSTS } from '../../src/districts/station-road-south/shapes';
import { people as streets } from '../../src/districts/station-road-south/people';
import { on } from '../../src/districts/station-road-south/plan';

interface Place { x: number; z: number }
const far = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.z - b.z), over = (along: number, across: number): Place => { const [x, , z] = bridge.on(along, across).at; return { x, z }; };
const THINGS: readonly Place[] = [over(VIEW.along, VIEW.across), ...LAMPS.map((a) => over(a, -3.62)), ...zone.finds!.hidden.map((h) => h.on!.at), ...STANDS.map((q) => over(q.along, q.across))];

test('nobody stands in somebody else', () => {
  for (const { stands } of [bridges, streets]) stands.forEach((a, i) => { for (const b of stands.slice(i + 1)) expect(far(a.at, b.at), a.id + ' and ' + b.id).toBeGreaterThan(.7); });
});
test('who walks the bridge goes past all that stands there, and who stands is not in a thing', () => {
  for (const r of bridges.rounds) for (const p of r.along) for (const q of [...THINGS, ...bridges.stands.map((s) => s.at)]) expect(far(p, q), r.id).toBeGreaterThan(.95);
  for (const s of bridges.stands.filter((q) => q.role !== 'sitter')) for (const q of THINGS) expect(far(s.at, q), s.id).toBeGreaterThan(.95);
});
test('nobody on the street stands in a lamp', () => {
  for (const s of streets.stands) for (const a of POSTS) { const [x, , z] = on(a, -3.62).at; expect(far(s.at, { x, z }), s.id).toBeGreaterThan(.6); }
});
