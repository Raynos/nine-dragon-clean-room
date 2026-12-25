// Which lamps draw streaks in wet ground (src/look/light/wet-shine.ts).
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { chosen, shines, shows, type Seen } from '../../../src/look/light/wet-shine';

const lamp = (x: number, power: number, rgb = [1, .5, .2]): number[] => [x, 3, 0, 8, ...rgb.map((c) => c * power), 0], list = (...all: number[][]): Float32Array => Float32Array.from(all.flat()), EYE = { x: 0, y: 1.6, z: 0 };
it('takes no more than it is told, and those that show most', () => { const all = list(...Array.from({ length: 30 }, (_, i) => lamp(i + 1, 26))), got = chosen(all, EYE, 6); expect(got).toHaveLength(6); expect(got.every((l) => l.at[0] <= 7)).toBe(true); });
it('leaves out what is too far off and what is out', () => { expect(chosen(list(lamp(60, 50), lamp(3, 0)), EYE, 16)).toHaveLength(0); });
it('never draws one brighter than full, and keeps its colour', () => { const [l] = chosen(list(lamp(4, 400)), EYE, 16); expect(l!.colour[0]).toBeCloseTo(1); expect(l!.colour[1] / l!.colour[0]).toBeCloseTo(.5); });
it('lets the last one fade, so that none pops as another comes near', () => { const got = chosen(list(lamp(4, 26), lamp(10, 26), lamp(10.05, 26)), EYE, 2); expect(got[1]!.colour[0]).toBeLessThan(.1); expect(got[0]!.colour[0]).toBeGreaterThan(.9); });

// He stands at 0 on ground at 0 with the lens 2.6 m up behind him, and looks along x, a little down.
const HIGH = { x: 0, y: 2.6, z: 0 }, SEEN: Seen = { way: { x: Math.cos(.18), y: -Math.sin(.18), z: 0 }, cos: .74, ground: 0 };
it('gives no seat to a lamp whose streak lies outside the picture', () => {
  expect(shows(-4, 3, 0, HIGH, SEEN)).toBe(0); expect(shows(0, 3, 6, HIGH, SEEN)).toBe(0); /* (behind him, and straight beside him) */ expect(shows(12, -3, 0, HIGH, SEEN)).toBe(0); expect(shows(12, 17, 0, HIGH, SEEN)).toBe(0); /* (under the ground, and on the next floor up) */ expect(shows(17, 3, 3, HIGH, SEEN)).toBe(1);
  const near = [-3, -4, -5].map((x) => lamp(x, 60)), all = list(...near, lamp(17, 26)); expect(chosen(all, HIGH, 3).some((l) => l.at[0] === 17)).toBe(false); expect(chosen(all, HIGH, 3, SEEN).map((l) => l.at[0])).toEqual([17]);
});
it('lets a streak fade at the edge of the picture as he turns', () => {
  const at = (deg: number): number => shows(12, 3, 0, HIGH, { ...SEEN, way: { x: Math.cos(deg * Math.PI / 180) * .98, y: -.18, z: Math.sin(deg * Math.PI / 180) * .98 } }); let was = at(0); expect(was).toBe(1);
  for (let d = 1; d <= 90; d++) { const now = at(d); expect(Math.abs(now - was)).toBeLessThan(.2); was = now; } expect(was).toBe(0);
});

it('lets no streak jump when he turns round quickly on the spot: they go out and come up within .3 s', () => {
  const ring = list(...Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, l = lamp(0, 40 + i % 5 * 20); l[0] = Math.cos(a) * (6 + i % 4 * 3); l[2] = Math.sin(a) * (6 + i % 4 * 3); return l; })), lens = new THREE.PerspectiveCamera(48, 16 / 9), eye = new THREE.Vector3(0, 2.6, 0);
  const turn = (deg: number): void => { const a = deg * Math.PI / 180; lens.position.copy(eye); lens.lookAt(Math.cos(a) * 5, 1.7, Math.sin(a) * 5); lens.updateMatrixWorld(); };
  /** how bright each place in the city shines now */ const seen = (): Map<string, number> => new Map(Array.from({ length: shines.count.value as number }, (_, i) => { const p = shines.where.array[i] as THREE.Vector4, c = shines.what.array[i] as THREE.Vector4; return [`${p.x.toFixed(2)} ${p.z.toFixed(2)}`, Math.max(c.x, c.y, c.z)] as const; }));
  { const n = 3; turn(0); shines.follow(new THREE.Vector3(500, 0, 0), ring, lens, 0); shines.follow(eye, ring, lens, 0, 1 / 60); let was = seen(), most1 = 0, changed = 0; expect(was.size).toBeGreaterThan(0);
    for (let i = 1; i <= 80; i++) { turn(Math.min(180, i * 12)); shines.follow(eye, ring, lens, 0, 1 / 60); const now = seen(); expect(now.size).toBeLessThanOrEqual(n); for (const k of new Set([...was.keys(), ...now.keys()])) { const by = Math.abs((now.get(k) ?? 0) - (was.get(k) ?? 0)); most1 = Math.max(most1, by); if (by > 0) changed++; } was = now; }
    expect(changed).toBeGreaterThan(10); expect(most1).toBeLessThan(1 / 60 / .3 + 1e-3); expect(Math.max(...was.values())).toBeGreaterThan(.9);
  }
});
