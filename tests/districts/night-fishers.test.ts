// The night fishers before the river's bank (D10): where their rafts go, what their birds do, and that nothing of them jumps.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { card } from '../../src/districts/river-bank/card';
import { KERB } from '../../src/districts/river-bank/plan';
import { DIVE, Rafts, dives, does } from '../../src/districts/river-bank/rafts';
import { near } from '../../src/districts/river-bank/rafts-sound';
import { FIRES, RAFTS, SPEED, WATER, raft, roundOf } from '../../src/districts/riverside/fishers';
import { HIGH, LOW } from '../../src/districts/riverside/tide';
import { river } from '../../src/districts/riverside/where';
import { lampsIn } from '../../src/look/water';

const corners = (i: number, s: number): { x: number; z: number }[] => { const r = raft(i, s), c = Math.cos(r.yaw), n = Math.sin(r.yaw); return [[.5, 2.6], [-.5, 2.6], [.5, -2.4], [-.5, -2.4]].map(([x, z]) => ({ x: r.x + x! * c + z! * n, z: r.z - x! * n + z! * c })); };
test('a raft keeps to the free water: off both banks, before or behind the lift tower\'s foot, and never near the edge of the fall', () => {
  for (let i = 0; i < RAFTS.length; i++) for (let s = 0; s < roundOf(i); s += .5) for (const p of corners(i, s)) {
    const m = river(p.z), out = (p.x - m.x) * m.wx + (p.z - m.z) * m.wz; expect(Math.abs(out), `raft ${i} at ${s}`).toBeLessThan(5.2); if (i) { expect(p.z).toBeGreaterThan(-29); expect(p.z).toBeLessThan(3); } else { expect(p.z).toBeGreaterThan(-71); expect(p.z).toBeLessThan(-44); }
    for (const [x, z] of KERB) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(2.5);
  }
});
test('it goes evenly and turns slowly, and the two in one water never come near each other', () => {
  for (let i = 0; i < RAFTS.length; i++) for (let s = 0; s < roundOf(i); s += .25) { const a = raft(i, s), b = raft(i, s + .25), turn = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))), goes = Math.hypot(a.x - b.x, a.z - b.z); expect(goes).toBeLessThan(.36); expect(goes).toBeGreaterThan(.1); expect(turn, `raft ${i} at ${s}`).toBeLessThan(.14); }
  for (let t = 0; t < 200; t++) { const [a, b] = [1, 2].map((i) => raft(i, RAFTS[i]!.from * roundOf(i) + t * SPEED)); expect(Math.hypot(a!.x - b!.x, a!.z - b!.z)).toBeGreaterThan(5.5); }
});
test('its bird dives and comes home: in, under, up, back on the raft, and only under water does it get from one place to another unseen', () => {
  const seen = new Set<string>(); let [x, y, z] = dives(0), was = does(0);
  for (let t = .02; t <= DIVE.all * 2; t += .02) { const p = dives(t), now = does(t); seen.add(now); if (now !== 'under' && was !== 'under') expect(Math.hypot(p[0] - x, p[1] - y, p[2] - z), `${now} at ${t.toFixed(2)}`).toBeLessThan(.2); [x, y, z] = p; was = now; }
  expect([...seen].sort()).toEqual(['climbs', 'leaps', 'sits', 'swims', 'under']);
});
test('they swim on the river\'s own water at any tide, with their men on them, and their fires lie in it while somebody is there', () => {
  const rafts = new Rafts(), m = new THREE.Matrix4(); let cost = 0; for (const { shape } of rafts.movers) cost += shape.build().index!.count / 3; expect(cost).toBeLessThan(40_000);
  for (const y of [LOW, HIGH]) {
    WATER.y = y; rafts.puts(1 / 60); rafts.movers[0]!.at(0, m); expect(m.elements[13]).toBeCloseTo(y, 1);
    for (const [i, a] of rafts.all.entries()) { rafts.movers[i * 5]!.at(0, m); expect(Math.hypot(a.pos.x - m.elements[12]!, a.pos.z - m.elements[14]!)).toBeLessThan(1.5); expect(a.pos.y - y).toBeCloseTo(.13, 1); expect(FIRES[i]!.at[1] - y).toBeGreaterThan(1); expect(FIRES[i]!.at[1] - y).toBeLessThan(2.2); }
  }
  // (every id once in the whole street, and none of the bank's own)
  expect(new Set(rafts.all.map((a) => a.who.id)).size).toBe(3); expect(card.id).toBe('river-bank'); WATER.y = null; rafts.gone(); for (const f of FIRES) expect(f.at[1]).toBe(-999);
});
test('a lamp that swims lies in the water where it is now, and one that stays is untouched by it', () => {
  const stays = { at: [3, 5, 0] as const, colour: [1, 1, 1] as const, power: 10, reach: 5, kind: 'lamp' as const }, swims = { ...stays, at: [0, 2, 0] as [number, number, number] }, camera = new THREE.PerspectiveCamera(); camera.updateMatrixWorld();
  const set = THREE.Vector4.prototype.set; const log: number[][] = []; THREE.Vector4.prototype.set = function (x: number, y: number, z: number, w: number) { log.push([x, y, z]); return set.call(this, x, y, z, w) as THREE.Vector4; };
  try { const lying = lampsIn([stays], { phone: false, moving: [swims] }), draw = (): void => { (lying.follow as unknown as (r: null, s: null, c: THREE.Camera) => void)(null, null, camera); }; draw(); expect(log).toContainEqual([3, 5, 0]); log.length = 0; swims.at[0] = 1; draw(); expect(log).toEqual([[1, 2, 0]]);
    // (and one that comes from far off, while he stands still, is picked anew)
    log.length = 0; swims.at[0] = 9; draw(); expect(log).toContainEqual([3, 5, 0]); expect(log.at(-1)).not.toEqual([1, 2, 0]); } finally { THREE.Vector4.prototype.set = set; }
});
test('one hears them only at the water', () => { expect(near(0)).toBe(1); expect(near(12)).toBeLessThan(.3); expect(near(24)).toBe(0); });
