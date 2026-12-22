// C2: Zhen lands, and pulls the last guard back from the edge (missions/m01-m05.md). Twelve seconds, four shots, no words.
// In grey: who stands where, when each thing happens, and where the lens is. It is the real scene's data, waiting for the
// real roof and the real people.
//
// The roof's own frame: +z is the way it rides, +x the side he goes over. The edge is at x 2.5.
import type { SceneData } from '../../scene/data';
import { ROOF } from '../ground';

/** the lip he goes over, and the hatch she sets him down by */
const LIP = 2.36, Z = 2.5, HATCH = -4.6;
/** she drops this far from the pylon, which the roof is running towards: so she comes from in front, at the roof's own speed */
const HIGH = 5.2, FALLS = Math.sqrt((2 * HIGH) / 9.8), JUMPS = 0.62, LANDS = JUMPS + FALLS;
/** the cuts */
const LANDING = 1.12, HELMET = 4.45, TURN = 7.25;

/** where the pylon stands over the roof at the scene's start, for whoever builds it: she steps off it at JUMPS */
export const PYLON = { z: Z - 0.42 + ROOF.speed * (FALLS + JUMPS), up: HIGH } as const;

export const C02: SceneData = {
  id: 'c02', title: 'Zhen lands', kind: 'framed', aboard: { ride: ROOF.id, car: 0 }, holds: {}, brave: true,
  marks: {
    zhen: { x: LIP - 0.2, y: 0, z: Z - 0.42, yaw: Math.PI / 2 },
    hatchHo: { x: 0.9, y: 0, z: HATCH, yaw: Math.PI }, hatchZhen: { x: 1.0, y: 0, z: HATCH - 0.64, yaw: 0 },
  },
  cast: {
    hero: { at: [0.8, 0, Z + 0.45], facing: Math.PI / 2, speed: 3 },
    zhen: { at: [LIP - 0.2, HIGH, Z - 0.42 + ROOF.speed * FALLS], facing: Math.PI, height: 1.72 },
    ho: { at: [LIP, 0, Z], facing: Math.PI / 2, height: 1.68 },
    bucket: { role: 'prop', at: [0.7, 0, Z - 1.25], height: 0.34 },
  },
  length: 9.6,

  moves: {
    hero: [{ t: 0, to: [1.62, 0, Z + 0.42], speed: 3 }],
    // it lies where he dropped it, until the roof tips
    bucket: [{ t: LANDS + 0.18, to: [LIP - 0.42, 0, Z - 1.25], speed: 1.5 }],
  },
  flights: {
    zhen: [{ t: JUMPS, how: 'drop', to: 'zhen' }, { t: HELMET, how: 'cut', to: 'hatchZhen' }],
    ho: [{ t: HELMET, how: 'cut', to: 'hatchHo' }],
    bucket: [{ t: HELMET, how: 'cut', to: [1.5, 0, HATCH - 1.5] }],
  },
  turns: {
    zhen: [{ t: JUMPS, to: [8, 0, Z - 0.42], over: 0.7 }, { t: TURN + 0.2, to: 'hero:feet', over: 0.75 }],
    hero: [{ t: TURN + 0.1, to: 'zhen:feet', over: 1.1 }],
  },
  looks: {
    hero: [{ t: 0, at: 'ho:belt' }, { t: LANDS - 0.25, at: 'zhen:head' }, { t: LANDS + 0.5, at: 'ho:head' }, { t: TURN, at: 'zhen:head' }],
    zhen: [{ t: 0, at: 'ho:head' }, { t: LANDS + 1.15, at: 'bucket:top' }, { t: HELMET, at: 'ho:eyes' }, { t: TURN + 0.15, at: 'hero:eyes' }],
    ho: [{ t: 0, at: [6, -8, Z] }, { t: LANDS + 0.9, at: 'zhen:head' }, { t: HELMET, at: 'zhen:eyes' }, { t: HELMET + 1.8, at: 'zhen:feet' }],
  },
  stances: {
    hero: [
      { t: 0, left: { by: [0.1, 1.2, 0.4] }, bend: 12, crouch: 0.08, over: 0 },
      // the hand goes out for the belt, and shuts on air
      { t: 0.12, left: { by: [0.2, 1.12, 0.98] }, bend: 34, crouch: 0.2, over: 0.5, how: 'snap' },
      { t: 0.74, fistL: 1, over: 0.12, how: 'snap' },
      { t: LANDS - 0.1, bend: 12, crouch: 0.06, fistL: 0.35, left: { by: [0.22, 1.24, 0.72] }, over: 0.7 },
      { t: TURN + 0.1, bend: 2, crouch: 0, over: 0.9 },
    ],
    ho: [
      { t: 0, lean: [7, 90], right: { by: [-0.62, 1.55, 0.1] }, left: { by: [0.55, 1.6, 0.25] }, bend: 4, over: 0 },
      { t: 0, lean: [31, 90], bend: 14, over: 1.15, how: 'fall' },
      { t: 0.25, right: { by: [-0.5, 1.85, 0.35] }, left: { by: [0.62, 1.2, 0.3] }, over: 0.5 },
      { t: 0.75, right: { by: [-0.6, 1.3, 0.35] }, left: { by: [0.45, 1.85, 0.4] }, over: 0.5 },
      // the lens has moved: a hand's width less far gone than the last we saw
      { t: LANDING, lean: [25, 90], over: 0 },
      { t: LANDING, lean: [37, 90], over: LANDS + 0.04 - LANDING, how: 'fall' },
      { t: LANDS + 0.04, lean: [33, 90], bend: 24, over: 0.16, how: 'snap' },
      { t: LANDS + 0.1, right: { by: [-0.3, 0.95, 0.25] }, left: { by: [0.34, 1, 0.3] }, over: 0.35 },
      { t: LANDS + 0.45, lean: [21, 90], bend: 10, over: 1.5 },
      // by the hatch: his heels come down
      { t: HELMET, lean: [9, 0], bend: 6, crouch: -0.07, right: { by: [-0.34, 1.05, 0.22] }, left: { by: [0.34, 1.05, 0.2] }, over: 0 },
      { t: HELMET, lean: [0, 0], bend: 4, crouch: 0.05, over: 0.55 },
      { t: HELMET + 0.7, right: null, left: null, crouch: 0, over: 0.8 },
      { t: HELMET + 1.9, bend: 9, over: 0.6 },
    ],
    zhen: [
      // one hand is tied behind her, from first to last
      { t: 0, left: 'zhen:back', fistL: 1, right: { by: [-0.55, 1.5, 0.1] }, over: 0 },
      { t: LANDS - 0.32, right: { by: [-0.12, 1.25, 0.66] }, over: 0.3 },
      { t: LANDS, crouch: 0.42, bend: 38, twist: 24, lean: [11, 90], over: 0.1, how: 'snap' },
      { t: LANDS - 0.04, right: 'ho:collar', fistR: 1, over: 0.08, how: 'snap' },
      // she takes his weight: up, and back from the edge, on one straight arm
      { t: LANDS + 0.4, crouch: 0.16, bend: 10, lean: [2, 270], twist: 26, over: 1.3 },
      // the bucket rolls for the edge, and her foot is there
      { t: LANDS + 0.95, footL: [LIP - 0.1, 0, Z - 1.2], over: 0.32 },
      { t: HELMET, footL: null, crouch: 0.02, bend: 3, twist: 0, lean: [0, 0], right: 'ho:collar', over: 0 },
      { t: HELMET + 0.62, fistR: 0, right: 'ho:brow', over: 0.55 },
      { t: HELMET + 2.05, right: null, over: 0.55 },
      { t: HELMET + 2.1, bend: 0, crouch: 0, over: 0.5 },
    ],
  },

  slow: [{ t: 0.28, for: 0.7, to: 0.3 }, { t: LANDING, for: LANDS - 0.06 - LANDING, to: 0.55 }],
  sets: [
    { t: LANDS, set: 'dip', to: 2, over: 0.14 }, { t: LANDS + 0.5, set: 'dip', to: 0.7, over: 1.2 },
    // his helmet: over one ear, until she puts it straight
    { t: 0, set: 'helmet', to: 1, over: 0.5 }, { t: HELMET + 1.2, set: 'helmet', to: 0, over: 0.3, stay: true },
    { t: 0, set: 'drums', to: 0, over: 0.2, stay: true },
  ],
  shakes: [{ t: LANDS, power: 0.7, for: 0.5 }],
  sounds: [
    { t: 0, sound: 'slip', at: 'ho:feet' }, { t: 0.3, sound: 'hush' }, { t: 0.74, sound: 'snatch', at: 'hero:handL' },
    { t: LANDING + 0.02, sound: 'robe', at: 'zhen:chest' }, { t: LANDS, sound: 'land', at: 'zhen:feet' }, { t: LANDS + 0.04, sound: 'grab', at: 'ho:collar' }, { t: LANDS + 0.12, sound: 'creak', at: 'zhen:feet' },
    { t: LANDS + 0.2, sound: 'roll', at: 'bucket:feet' }, { t: LANDS + 1.27, sound: 'stop', at: 'bucket:feet' },
    { t: HELMET + 0.42, sound: 'heels', at: 'ho:feet' }, { t: HELMET + 1.45, sound: 'helmet', at: 'ho:top' },
    { t: TURN + 0.3, sound: 'step', at: 'zhen:feet' }, { t: TURN + 0.7, sound: 'step', at: 'zhen:feet' },
  ],
  events: [{ t: LANDS, do: 'zhen lands' }, { t: HELMET, do: 'ho is safe' }, { t: 9.4, do: 'talk', with: 'm01-both-hands' }],

  shots: [
    // 1. an empty ring, and a hand that shuts on air
    { t: 0, name: 'the empty ring', frame: ['ho:belt', 'hero:handL', 'ho:chest', 'hero:chest'], az: 14, el: 5, fov: 30, fill: 0.66, track: 5, push: 0.94, tall: { frame: ['ho:belt', 'hero:handL'], fov: 34, fill: 0.62 } },
    // 2. she comes down out of the top of the picture; the edge and the drop are at its foot
    { t: LANDING, name: 'the landing', frame: [[LIP + 0.75, 3.35, Z], [LIP + 0.5, -0.75, Z], [0.9, 0.9, Z - 1.2]], az: 36, el: -5, fov: 38, fill: 0.84, push: 0.88, track: 0, tall: { frame: [[LIP + 0.3, 3.4, Z], [LIP + 0.3, -0.9, Z], [LIP - 0.9, 0.9, Z - 0.8]], fov: 48, fill: 0.84 } },
    // 3. she sets him on his feet
    { t: HELMET, name: 'the helmet', frame: ['zhen:top', 'zhen:hips', 'ho:top', 'ho:hips'], az: 82, el: 3, fov: 28, fill: 0.72, push: 0.93, track: 2, tall: { fov: 36, fill: 0.8 } },
    // 4. behind him. She turns round
    { t: TURN, name: 'she turns', frame: ['hero:top', 'hero:chest', 'zhen:top', 'zhen:feet'], az: 11, el: 5, fov: 24, fill: 0.74, track: 4, follow: { who: 'hero', into: [1.45, 2.35] }, tall: { fov: 40, fill: 0.8 } },
  ],
};
