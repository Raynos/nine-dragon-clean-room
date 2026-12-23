// The lane of the burying, a place of its own till Temple Street (D9) has it: up steps, round a corner, under a low beam and up to the wall where the dead
// lie. Its measures are the grey room's (kit/rooms/coffin.ts), where the coffin was tried; here are its doors, its windows and its lamps.
//
// Metres, y up. He comes from +z, turns to +x at the corner, and the wall is at the far end.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { fronts } from './fronts';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
/** how high the lane lies after the steps, and before the wall */
export const UP = 1.02, TOP = UP + 0.85;
/** where a foot goes, where they have to lift it together, and where it is over; all along x. And the beam */
export const LANE = { slip: 24, lift: 26.6, end: 33.4, beam: 9.2, /* (so far on that the beam's roof is behind the lens when the officer shouts, upright too) */ guards: 23.9 } as const;
/** The lamps in the order he comes to them. They are drawn by whoever plays it, for they go out before the coffin and come on behind it */
export const LAMPS: readonly Vec[] = [V(-1.45, 3, 11.5), V(1.45, 3, 6.5), V(-1.45, 3, 1.5), V(1.45, 4, -4.5), V(-1.2, 4, -12.7), V(6.5, 4, -9.75), V(14, 4, -12.85), V(19.5, 4, -9.75), V(25, 4, -12.85), V(31, 4.9, -9.75)];

/** what throws the light of the four nearest: in the place from its first picture on, dark, and only turned up and down (src/look/light/same-lamps.ts) */
export const THROWS = ['a lamp of the lane 1', 'a lamp of the lane 2', 'a lamp of the lane 3', 'a lamp of the lane 4'] as const;
const thrown = (name: string): THREE.PointLight => { const l = new THREE.PointLight(0xffa858, 0, 9, 1.7); l.name = name; l.castShadow = false; return l; };

export const lane: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(808);
  // the ground: paving, six steps, paving, five steps, and the place before the wall
  s.floor(-4, 4, 0, -1, 16, P.wetPaving, 1, { wet: true }); s.stair(-1.75, 1.75, 0, -1, -1, 6, 0.17, 0.42, P.stone); s.floor(-4, 40, UP, -18, -3.5, P.wetPaving, 1.6, { wet: true });
  for (let i = 0; i < 5; i++) s.box(27 + i * 0.45, 40, UP - 0.4, UP + 0.17 * (i + 1), -13.4, -9.2, P.stone, { tone: 'floor' });
  const { row } = fronts(s, r);
  row('z', -13.2, 16, -1.7, 1, (z) => (z < -3 ? UP : 0)); row('z', -9.4, 16, 1.7, -1, (z) => (z < -3 ? UP : 0)); row('x', -3.3, 35, -13.2, 1, (x) => (x > 28.8 ? TOP : UP)); row('x', 1.7, 35, -9.4, -1, (x) => (x > 28.8 ? TOP : UP));
  s.box(-4, 4, 0, 6, 16, 16.6, P.cast);
  // the beam: 1.72 m over the lane, and the lid goes at 1.92. A roof hangs on it, so that one sees why it is there
  s.box(LANE.beam - 0.2, LANE.beam + 0.2, UP + 1.72, UP + 2.1, -13.4, -9.2, P.wood); shape.box([LANE.beam - 0.55, UP + 2.1, -13.3], [LANE.beam + 0.55, UP + 2.2, -9.3], P.tiles); for (const z of [-13.05, -9.55]) shape.tube([[LANE.beam, UP, z], [LANE.beam, UP + 1.8, z]], 0.07, P.wood, 8, true);
  // the wall: small stone doors, row over row, each with its two characters worn off and a cup for a stick
  s.box(35, 36, 0, 9, -14, -8.4, P.stone); for (let y = 0; y < 6; y++) for (let i = 0; i < 6; i++) { const z = -12.95 + i * 0.66, v = TOP + 0.25 + y * 0.78; shape.box([34.95, v, z], [35.02, v + 0.64, z + 0.54], { ...P.stone, tint: r() < 0.2 ? [0.3, 0.29, 0.28] : [0.52, 0.52, 0.5] }, { bevel: 0.015 }); shape.box([34.9, v + 0.04, z + 0.22], [34.96, v + 0.1, z + 0.32], P.iron); }
  // white cloth over the lane: nobody has washing out today
  for (const [x0, y0, z0, x1, y1, z1] of [[-1.7, 4.6, 9, 1.7, 4.8, 8.7], [-1.7, 4.9, 3.5, 1.7, 4.7, 3.8], [8.5, 5.4, -13.2, 8.8, 5.6, -9.4], /* (these two over the lens, that passes here as they stop for nobody) */ [17, 7.2, -13.2, 16.7, 7, -9.4], [23, 7.1, -13.2, 23.2, 7.4, -9.4]] as const) {
    shape.tube([[x0, y0, z0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.22, (z0 + z1) / 2], [x1, y1, z1]], 0.012, P.iron, 4); for (let i = 1; i < 6; i++) { const k = i / 6, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, y = y0 + (y1 - y0) * k - 0.88 * k * (1 - k), wide = Math.abs(x1 - x0) > 1 ? [0.17, 0.008] : [0.008, 0.2]; shape.box([x - wide[0], y - 0.75 - 0.25 * r(), z - wide[1]], [x + wide[0], y, z + wide[1]], { scan: 'plain', tint: [0.72, 0.7, 0.65], wet: 0 }); }
  }
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: THROWS.map(thrown), wet: 0.25, lights: { clock: 6.4, open: 0.8, bearing: 205 },
    marks: { start: mark(0.4, 0, 11.2) }, box: { min: V(-4, -0.5, -18), max: V(36, 4, 16) },
  };
};
