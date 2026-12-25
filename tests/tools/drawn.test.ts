// How a walk finds a thing that is drawn elsewhere than it stands: tools/chain/drawn.mjs
import * as THREE from 'three';
import { expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { compares, DRAWN } from '../../tools/chain/drawn.mjs';

interface Said { all: number; moved: number; wrong: { who: string; off: number }[] }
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
