// How a walk finds a thing that is drawn elsewhere than it stands: tools/chain/drawn.mjs
import * as THREE from 'three';
import { expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { compares, DRAWN, spells } from '../../tools/chain/drawn.mjs';

interface Said { all: number; moved: number; again: boolean; wrong: { who: string; off: number }[] }
/** a scene with a door in a house, looked at in every picture */
function house(works?: (s: THREE.Scene) => void) {
  const scene = new THREE.Scene(), hall = new THREE.Group(), door = new THREE.Group(), knob = new THREE.Group(), said: Said[] = []; hall.name = 'hall'; door.name = 'door'; knob.name = 'knob'; hall.position.set(5, 0, 2); knob.position.x = 1; scene.add(hall); hall.add(door); door.add(knob);
  scene.updateMatrixWorld(true); works?.(scene); compares(scene, (s: Said) => said.push(s), { ...DRAWN, every: 1 }); return { scene, hall, door, knob, said };
}
it('finds nothing where all is worked out as three does it, and counts what has moved', () => {
  const h = house(); h.scene.updateMatrixWorld(); h.door.rotation.y = 1; h.hall.position.x = 7; h.scene.updateMatrixWorld(); expect(h.said.map((s) => s.wrong)).toEqual([[], []]); expect(h.said[1]).toMatchObject({ all: 4, moved: 3 });
});
it('names a door that turns and is drawn shut, once and not its knob as well', () => {
  const h = house((s) => { s.updateMatrixWorld = () => undefined; }); h.scene.updateMatrixWorld(); expect(h.said[0]!.wrong).toEqual([]); h.door.rotation.y = 1.2; h.scene.updateMatrixWorld(); expect(h.said[1]!.wrong.map((w) => w.who)).toEqual(['door < hall']);
});
it('leaves out what nobody sees, and takes the matrix of a thing that sets its own', () => {
  const h = house((s) => { s.updateMatrixWorld = () => undefined; }); h.door.visible = false; h.door.rotation.y = 1.2; h.scene.updateMatrixWorld(); expect(h.said[0]!.wrong).toEqual([]);
  h.door.visible = true; h.door.matrixAutoUpdate = false; h.scene.updateMatrixWorld(); expect(h.said[1]!.wrong).toEqual([]);
});
it('looks again in every picture while something is wrong, but not for ever', () => {
  const scene = new THREE.Scene(), door = new THREE.Group(), said: Said[] = []; scene.add(door); scene.updateMatrixWorld(true); let right = true; scene.updateMatrixWorld = () => { if (right) door.matrixWorld.compose(door.position, door.quaternion, door.scale); };
  compares(scene, (s: Said) => said.push(s), { ...DRAWN, every: 10, close: 4 }); const pictures = (n: number): number => { const was = said.length; for (let i = 0; i < n; i++) scene.updateMatrixWorld(); return said.length - was; };
  expect(pictures(10)).toBe(1); right = false; door.position.x = 1; expect(pictures(10)).toBe(1); expect(pictures(9)).toBe(4); expect(said.slice(-4).every((s) => s.again)).toBe(true); expect(pictures(21)).toBe(3);
  right = true; expect(pictures(10)).toBe(1); right = false; door.position.x = 2; expect(pictures(10)).toBe(1); right = true; expect(pictures(9)).toBe(1); expect(said.at(-1)!.wrong).toEqual([]);
});
it('tells one wrong picture from ten seconds of them', () => {
  const s = spells(), one = { who: 'thumb', id: 1, off: 1, by: 0.1 }, two = { who: 'door', id: 2, off: 1, by: 2 };
  s.sees([], 1); s.sees([one, two], 1.5); s.sees([two], 1.52); s.sees([two], 11.5); s.sees([], 12); s.sees([one], 20); s.sees([], 20.02);
  const [thumb, door] = s.all(); expect(thumb).toMatchObject({ who: 'thumb', first: 1.5, last: 20, looks: 2, times: 2, least: 0, by: 0.1 }); expect(thumb.most).toBeCloseTo(8.02); expect(door).toMatchObject({ looks: 3, times: 1, least: 10, most: 11, by: 2 });
});
