// The city's things are chosen anew every metre he goes (src/zone/city/painters/things.ts). Where everything stands far off nothing can change for many metres, and it is not gone through: but the choice has to be the very same.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { ringThings } from '../../src/things/ring';
import type { Part } from '../../src/zone/city/painted';
import { Things } from '../../src/zone/city/painters/things';

const plain = (): THREE.Material => new THREE.MeshBasicMaterial();
interface Inside { choosing(eye: THREE.Vector3): Generator; laying(): Generator; lay(): Promise<void>; cloth: { picks: number[]; forms: number[] }; solid: { picks: number[]; forms: number[] }; wants: unknown[]; drawing(): Promise<void>; quiet: Map<object, unknown>; by: Map<number, { is: number }> }
const all = (g: Generator): void => { while (!g.next().done) { /* on */ } };
const things = (): Inside & { stands(id: string, parts: readonly Part[]): void } => { const t = new Things({ scene: new THREE.Scene(), phone: false }, { cloth: plain(), solid: plain(), nearCloth: plain(), nearSolid: plain(), papers: plain() }) as unknown as ReturnType<typeof things>; t.drawing = async () => { /* no near forms */ }; t.lay = async () => { /* by hand */ }; return t; };
// (the rings' own things, three times over, so that some are always beyond the end)
const rings = ringThings().filter((p) => p.kind !== 'sign'), parts = [-190, 0, 190].flatMap((x, k) => rings.map((p) => ({ ...p, no: p.no + k * 1e6, x: p.x + x }))) as unknown as Part[];

it('the choice is the same as when every thing is asked each time, and most squares are not gone through', () => {
  const one = things(), other = things(); Object.defineProperty(other, 'quiet', { value: { get() { /* never */ }, set() { /* forgets */ }, delete() { /* forgets */ }, clear() { /* forgets */ } } });
  for (const t of [one, other]) { t.stands('a', parts.slice(0, 900)); t.stands('b', parts.slice(900)); all(t.laying()); }
  let had = 0, asked = 0; const { quiet } = one, get = quiet.get.bind(quiet), eye = new THREE.Vector3(); quiet.get = (k) => { asked++; const q = get(k) as { eye: THREE.Vector3; room: number } | undefined; if (q && eye.distanceTo(q.eye) < q.room) had++; return q; };
  for (let i = 0; i < 260; i++) {
    eye.set(Math.sin(i / 40) * 130, 198 + Math.sin(i / 9) * 6, Math.cos(i / 23) * 70);
    // (in the midst of it a district takes some of them away, and brings them back)
    if (i === 90 || i === 180) for (const t of [one, other]) { t.stands('b', i === 90 ? parts.slice(1200) : parts.slice(900)); all(t.laying()); }
    for (const t of [one, other]) all(t.choosing(eye.clone())); for (const k of ['cloth', 'solid'] as const) { expect(one[k].picks, `step ${i}`).toEqual(other[k].picks); expect(one[k].forms).toEqual(other[k].forms); } expect(one.wants.length).toBe(other.wants.length);
  }
  expect(one.cloth.picks.length + one.solid.picks.length).toBeGreaterThan(200); expect(had / asked).toBeGreaterThan(.5);
});
it('something taken away while a square is being gone through is not remembered as standing there', () => {
  const t = things(), eye = new THREE.Vector3(0, 198, 0); t.stands('a', parts); all(t.laying()); const go = t.choosing(eye); go.next(); t.stands('a', []); all(go); all(t.choosing(eye)); expect(t.cloth.picks.length + t.solid.picks.length).toBe(0);
});
