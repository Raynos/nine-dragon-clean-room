// Which districts stay away: behind the walls of a closed hall, and what is too much for a phone (src/zone/city/held-back.ts).
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { empties } from '../../src/draw/uploaded';
import { away, CARDS, FIRST, NEAR } from '../../src/zone/city/district';
import { hallAt, ROOM, tooMuch, weighs } from '../../src/zone/city/held-back';

const MB = 1e6, near = (id: string, d: number, mb?: number, here = false): Parameters<typeof tooMuch>[0][number] => ({ id, d, in: here, ...(mb !== undefined && { bytes: mb * MB }) });

test('the farthest go first, and what is right beside him never does', () => {
  expect([...tooMuch([near('far', 80, 50), near('own', 0, 150), near('next', 40, 100), near('beside', 10, 90)], 300 * MB)]).toEqual(['next', 'far']);
  expect([...tooMuch([near('own', 0, 900), near('beside', FIRST - 1, 900)], 300 * MB)]).toEqual([]); expect(tooMuch([near('own', 0, 100), near('next', 50, 100)], 300 * MB).size).toBe(0);
});
test('a phone holds the two nearest, whoever is right beside him, and nobody far off', () => {
  expect([...tooMuch([near('own', 0, 40), near('a', 5, 40), near('b', 9, 40), near('c', 30, 40), near('d', 45, 40)], 900 * MB)]).toEqual(['c', 'd']);
  expect([...tooMuch([near('own', 0, 40), near('gone', 61, 40)], 900 * MB)]).toEqual(['gone']); expect([...tooMuch([near('own', 0, 40), near('leaves', 70, 40, true)], 900 * MB)]).toEqual([]);
});
test('two that are equally far do not take turns: the one that is in stays', () => {
  const at = (here: string): string[] => [...tooMuch([near('own', 0, 200), near('a', 60, 90, here === 'a'), near('b', 58, 90, here === 'b')], 300 * MB)]; expect(at('a')).toEqual(['b']); expect(at('b')).toEqual(['a']);
});
test('what a district weighs is the same after the page has given its corners up', () => {
  const g = new THREE.BoxGeometry(), top = new THREE.Group().add(new THREE.Mesh(g), new THREE.Mesh(g)), was = weighs(top); expect(was).toBeGreaterThan(0); empties(g); expect(weighs(top)).toBe(was);
});
test('a closed hall ends before its doors: within a district that one can walk into from there nothing is held back', () => {
  const halls = CARDS.filter((c) => c.closed); expect(halls.map((c) => c.id)).toContain('night-market');
  for (const c of halls) {
    for (const id of c.closed!.hides) { const o = CARDS.find((x) => x.id === id); expect(o, id).toBeDefined(); /* none of them lies where he stands when it is held back */ for (const b of c.closed!.in) for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) expect(away({ x, y: b.min.y + 1, z }, o!.box), `${id} from ${x} ${z}`).toBeGreaterThan(2); }
    for (const j of [...(c.ways ?? []), ...(c.joins ?? [])]) expect(c.closed!.hides, `${j.to} is the way out`).not.toContain(j.to);
  }
});
test('he is in the hall until he is well out of it', () => {
  const c = CARDS.find((x) => x.id === 'night-market')!, { min, max } = c.closed!.in[0]!, mid = { x: (min.x + max.x) / 2, y: min.y + 1.7, z: (min.z + max.z) / 2 }, edge = { ...mid, x: min.x - .5 };
  expect(hallAt(CARDS, mid, null)?.id).toBe('night-market'); expect(hallAt(CARDS, edge, null)).toBeNull(); expect(hallAt(CARDS, edge, 'night-market')?.id).toBe('night-market'); expect(hallAt(CARDS, { ...edge, x: min.x - 3 }, 'night-market')).toBeNull(); expect(NEAR).toBeGreaterThan(FIRST); expect(ROOM).toBeGreaterThan(200 * MB);
});
