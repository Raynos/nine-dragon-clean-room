// The raft of the floating market comes to whoever stands on the quay. Whoever had got into the water meanwhile was in the corner at its landing when it came in over him, and stood 83 s with his head between
// raft and wall (the strict run, 24 December, -9.2 62.5 -79.4; by keys 0 of 32 ways out). With the real raft, the real body and all that is solid there.
import { expect, it } from 'vitest';
import type { Mover } from '../../src/actors/mover';
import type { Ride } from '../../src/core/rides';
import { before, make, wet, yields } from '../../src/districts/floating-market/ferry';
import { ground } from '../../src/districts/floating-market/shapes';
import { BASIN, BED, CANAL, DECK, FERRY } from '../../src/districts/floating-market/where';
import { banked } from '../../src/play/bath';
import { box, Hands, yard } from '../move/hands';

/** He stands in the water and the raft comes from the other landing. `heeds`: 'always', 'late' (only once it has come up against him) or 'never'. Then he tries every way by himself */
async function out(x: number, z: number, heeds: 'always' | 'late' | 'never'): Promise<{ high: number; short: number; there: boolean }> {
  const end = x > (FERRY.west + FERRY.east) / 2 ? 1 : 0, place = await yard([...ground(), box(-15, BED - .5, -90, 40, .5, 40)]), h = new Hands(place, { x, y: BED + .03, z }); h.hero.umbrella = false; h.hero.roams = true;
  let sees = heeds === 'always', stood = 0; const ride: Ride = make(place.phys, 1 - end, () => ride.aboard !== null, () => sees && before(ride, h.hero.pos)); ride.send(end ? 'east' : 'west');
  const run = (secs: number, stop?: () => boolean): boolean => { for (let t = 0; t < secs; t += 1 / 60) { h.tick(); if (sees) stood = yields(ride, h.hero.pos, stood, 1 / 60); ride.tick(h.hero as unknown as Mover); if (stop?.()) return true; } return false; };
  run(12); const short = Math.abs(h.hero.pos.x - ride.cars[0]!.pose.x) - FERRY.long / 2; if (heeds === 'late') { sees = true; run(4); }
  let high = h.hero.pos.y; for (let k = 0; k < 16 && high < DECK - .1; k++) { const a = k * Math.PI / 4; h.stick(Math.sin(a), Math.cos(a)); run(.3); h.pad.press('jump'); run(.12); h.pad.release('jump'); run(1.1, () => { if (h.hero.grounded) high = Math.max(high, h.hero.pos.y); return high >= DECK - .1; }); }
  h.stick(0, 0); run(14, () => ride.at === end); return { high, short, there: ride.at === end };
}
const BERTHS = [[-9.25, -79.4], [-9.2, -79.7], [-9.25, -81], [-10.5, -79.4], [-12, -80.2], [-14, -79.4], [-28.4, -79.45], [-31.5, -79.45], [-33, -80.2]] as const;
it('it lies at the wall: nobody fits in between', () => { for (const wall of [BASIN.z1, CANAL.z1]) { const gap = wall - (FERRY.z + FERRY.wide / 2); expect(gap).toBeGreaterThan(.05); expect(gap).toBeLessThan(.2); } });
it('it stands two metres short of whoever is in the water at its landing, he gets out by himself, and it goes on', async () => {
  for (const [x, z] of BERTHS) { const r = await out(x, z, 'always'), at = `${x}, ${z}`; expect(r.short, `how far it stands from ${at}`).toBeGreaterThan(1.7); expect(r.short, `how far it stands from ${at}`).toBeLessThan(2.6); expect(r.high, `out of the water from ${at}`).toBeGreaterThan(DECK - .1); expect(r.there, `it goes on, ${at}`).toBe(true); }
}, 90_000);
it('it goes back from whoever it has come up against', async () => { for (const [x, z] of BERTHS) expect((await out(x, z, 'late')).high, `${x}, ${z}`).toBeGreaterThan(DECK - .1); }, 90_000);
it('and even from one that heeds nobody he gets out', async () => { const held: string[] = []; for (const [x, z] of BERTHS) if ((await out(x, z, 'never')).high < DECK - .1) held.push(`${x}, ${z}`); expect(held).toEqual([]); }, 90_000);
it('whoever stands in the water has the bank before him at its wall, and none in the middle or on the quay', async () => {
  const place = await yard([...ground(), box(-15, BED - .5, -90, 40, .5, 40)]), at = (x: number, y: number, z: number): [boolean, boolean] => { const p = { x, y, z }; return [wet(p), banked(place.phys, p)]; };
  for (const [x, z] of BERTHS) expect(at(x, BED + .03, z > -79.9 ? z : -79.45), `${x}, ${z}`).toEqual([true, true]); expect(at(-11, BED + .03, -88)).toEqual([true, false]); expect(at(-12, DECK + .03, -77)[0]).toBe(false);
});
