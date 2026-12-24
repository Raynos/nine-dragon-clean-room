// The lamp bridge (src/districts/tower-bridge): free from end to end, nobody stands in a thing, and both its neighbours know it.
import { expect, test } from 'vitest';
import { card as wall } from '../../src/districts/coffin-wall/card';
import { card as spiral } from '../../src/districts/ring-foot/card';
import { AT, on } from '../../src/districts/ring-foot/where';
import { card } from '../../src/districts/tower-bridge/card';
import { people } from '../../src/districts/tower-bridge/people';
import { shapes, solids } from '../../src/districts/tower-bridge/shapes';
import { BAY, FAR, TOP, TRUSS } from '../../src/districts/tower-bridge/where';
import { zone } from '../../src/districts/tower-bridge/zone';

const O = on(BAY, 0, 0, 0), a = (BAY * 15 + 7.5) * Math.PI / 180;
/** in the bay's own metres: x along it, z towards the tower */
const local = (x: number, z: number): readonly [number, number] => { const dx = x - AT.x, dz = z - AT.z; return [-Math.sin(a) * dx + Math.cos(a) * dz, 20.9 - Math.cos(a) * dx - Math.sin(a) * dz]; };
const WALLS = solids().filter((b) => b.tone === 'wall' && b.y - b.hy - O[1] < 1.5 && b.y + b.hy - O[1] > .5).map((b) => { const [x, z] = local(b.x + AT.x, b.z + AT.z); return { x, z, hx: b.hx, hz: b.hz }; }), hit = (x: number, z: number, more: number): boolean => WALLS.some((b) => Math.abs(x - b.x) < b.hx + more && Math.abs(z - b.z) < b.hz + more);
test('3 m free all the way', () => { for (let z = TRUSS; z > FAR; z -= .5) for (const x of [-2.2, -1.2, -.2, .7]) expect(hit(x, z, .05), `${x}, ${z}`).toBe(false); });
test('nobody and nothing stands in a thing', () => { for (const [id, m] of [...people.stands.map((p) => [p.id, p] as const), ...Object.entries(card.spots), ...zone.finds!.hidden.map((f) => [f.id, f.on] as const)]) { const { at } = m!, [x, z] = local(at.x, at.z); expect(hit(x, z, .16), id).toBe(false); expect(at.y - AT.y - O[1], id).toBeLessThan(TOP + .1); } for (const { id, along } of people.rounds) for (const p of along) { const [x, z] = local(p.x, p.z); expect(hit(x, z, .3), id).toBe(false); } });
test('its neighbours open to it at the same places', () => { for (const [other, id] of [[spiral, 'ring-foot'], [wall, 'coffin-wall']] as const) { const here = card.ways!.find((w) => w.to === id)!, there = other.ways!.find((w) => w.to === card.id)!; expect(Math.hypot(here.at.x - there.at.x, here.at.y - there.at.y, here.at.z - there.at.z), id).toBeLessThan(1); } });
test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); console.log(look.shapes!['lamp-bridge']!.triangles, lamps.length); expect(look.shapes!['lamp-bridge']!.triangles).toBeLessThan(90_000); });
