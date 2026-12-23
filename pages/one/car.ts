// The first place: his cable car, and the one that hangs beside it. Both stand still as far as the rules know; the gorge goes by (README.md).
import type * as THREE from 'three/webgpu';
import type { RideSpec } from '../../src/core/rides';
import { CABLE_CAR, cableLine, HATCH, openingCar } from '../../src/move/cars';
import { CableLook } from '../../src/rides/cable-look';
import { CableGorge } from '../../src/rides/cable-gorge';
import { farCar, twoCars } from '../../src/move/gap';
import { farCar as farCarView } from '../../src/rides/cable-far';
import { cableFeel } from '../../src/rides/cable-feel';
import { hatchLight } from '../../src/rides/hatch-light';
import { cabinClear } from '../../src/one/cabin';
import type { BuildPlace, PlaceParts } from './types';

const { hx, hz, roof } = CABLE_CAR;

const line = (id: string, x: number, stops: number[], car: RideSpec['car']): RideSpec => ({ ...cableLine(id, [{ x, y: 0, z: -600 }, { x, y: 0, z: 600 }], stops.map((z, i) => ({ id: `${id}-${i}`, at: { x, y: 0, z } }))), car, sway: undefined, speed: 0 });

export const car: BuildPlace = (drift): PlaceParts => {
  const look = new CableLook(), his = look.car({ hatch: true }), far = farCarView(look), feel = cableFeel(), gorge = new CableGorge(look), falls = hatchLight(), t = 0.1;
  // (the one that the lens stands behind would fill half the picture)
  const { hangers } = his as { hangers?: THREE.Object3D[] };
  drift.dip = (deg, side) => feel.dip(deg, side as 1 | -1);
  his.add(...look.lamps(), falls.group); his.lights.visible = true;
  return {
    things: [his, far.group, gorge.group], wet: roof, lights: { place: 'car', gorge, roof: look.air },
    draw(dt, k, game) { /* (once he is out the lid is shut; and in the talk it is faint, for whoever stands in it turned blue) */ falls.draw(dt, game.hero.pos.y > roof - 0.3 ? 0 : cabinClear(game) ? 1 : 0.2); hangers?.forEach((h, i) => { h.visible = (i ? 1 : -1) * game.camera.position.z < hz - 1.2; }); gorge.update(dt, drift); far.update(game.rides.get('far'), twoCars(game), k); }, sways: (dt) => feel(dt, drift),
    ground: { solids: [], anchors: [], rides: [line('roof', 0, [0], openingCar()), farCar()] },
    solids: [{ x: 0, y: roof - 0.15, z: 0, hx, hy: 0.15, hz }, { x: 0, y: -0.15, z: 0, hx, hy: 0.15, hz }, { x: hx - t, y: roof / 2, z: 0, hx: t, hy: roof / 2, hz }, { x: t - hx, y: roof / 2, z: 0, hx: t, hy: roof / 2, hz }],
    lamps: [-1.2, 1.2].flatMap((x) => [-5.6, -1.9, 1.9, 5.6].map((z) => ({ at: [x, 2.05, z] as [number, number, number], colour: [1, 0.8, 0.56] as [number, number, number], power: 9, reach: 8, kind: 'lamp' as const }))),
    marks: {
      seat: { at: { x: 0, y: 0.05, z: 3.4 }, facing: Math.PI }, hatch: { at: { x: HATCH.x, y: 0.05, z: HATCH.z + 1.6 }, facing: Math.PI },
      roof: { at: { x: 0, y: roof + 0.05, z: -3 }, facing: 0 }, middle: { at: { x: 0, y: roof + 0.05, z: 0 }, facing: 0 },
      duel: { at: { x: 0.6, y: roof + 0.05, z: -0.3 }, facing: Math.PI }, zhen: { at: { x: 1.05, y: roof + 0.05, z: -4.1 }, facing: 0 },
    },
    box: { min: { x: -hx, y: -1, z: -hz }, max: { x: hx, y: roof + 3, z: hz } },
  };
};
