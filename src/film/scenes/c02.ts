// C2: Zhen lands, and pulls the last guard back from the edge (missions/m01-m05.md). No words. The mission's four shots, and
// one more inside the second: her hand on his collar, which is what the scene is about.
// In grey: who stands where, when each thing happens, and where the lens is. It is the real scene's data, waiting for the
// real roof and the real people.
//
// The roof's own frame: +z is the way it rides, +x the side he goes over. The edge is at x 2.5.
import type { SceneData } from '../../scene/data';
import { ROOF } from '../ground';

/** along the roof: where he goes over, and the hatch she sets him down by */
const Z = 2.5, HATCH = -4.6;
/** she drops this far from the pylon, which the roof is running towards: so she comes from in front, at the roof's own speed */
const HIGH = 5.2, FALLS = Math.sqrt((2 * HIGH) / 9.8), JUMPS = 0.62, LANDS = JUMPS + FALLS;
/** the cuts */
const LANDING = 1.12, FIST = LANDS + 0.05, GRAB = LANDS + 0.24, WEIGHT = LANDS + 0.66, HELMET = 4.65, TURN = 7.2;
export const STRAIGHT = HELMET + 1.55, TAKES = GRAB, AT_HATCH = HELMET, TURNS = TURN;

/** where the pylon stands over the roof at the scene's start, for whoever builds it: she steps off it at JUMPS */
export const PYLON = { z: Z - 0.3 + ROOF.speed * (FALLS + JUMPS), up: HIGH } as const;

/** `edge`: how far the roof reaches from its middle to the side he goes over (m); `up`: how high it lies over the floor of the car */
export const c02 = (edge: number = ROOF.hx, up = 0): SceneData => { const LIP = edge - 0.14; return {
  id: 'c02', title: 'Zhen lands', kind: 'framed', aboard: { ride: ROOF.id, car: 0 }, origin: { x: 0, y: up, z: 0, yaw: 0 }, holds: {}, brave: true,
  marks: {
    zhen: { x: LIP - 0.27, y: 0, z: Z - 0.3, yaw: Math.PI / 2 },
    // (she is the nearer to Tao, with her back to him; and she is still on the left of the picture, Ho on the right)
    hatchHo: { x: 0.62, y: 0, z: HATCH, yaw: 0.72 }, hatchZhen: { x: 1.05, y: 0, z: HATCH + 0.49, yaw: 0.72 + Math.PI },
    // half a step back from where he reached: nobody stands before her as she lands
    stood: { x: 0.95, y: 0, z: Z - 0.05, yaw: Math.PI / 2 },
  },
  cast: {
    hero: { at: [0.8, 0, Z + 0.45], facing: Math.PI / 2, speed: 3 },
    zhen: { at: [LIP - 0.27, HIGH, Z - 0.3 + ROOF.speed * FALLS], facing: Math.PI, height: 1.72 },
    ho: { at: [LIP, 0, Z], facing: Math.PI / 2, height: 1.68 },
    bucket: { role: 'prop', at: [0.7, 0, Z - .85], height: 0.34 },
  },
  length: 10.75,

  moves: {
    hero: [{ t: 0, to: [1.62, 0, Z + 0.42], speed: 3 }],
    // it lies where he dropped it, until the roof tips
    bucket: [{ t: WEIGHT - 0.36, to: [LIP - .353, 0, Z - .85], speed: 1.5 }],
  },
  flights: {
    hero: [{ t: LANDING, how: 'cut', to: 'stood' }],
    zhen: [{ t: JUMPS, how: 'drop', to: 'zhen' }, { t: HELMET, how: 'cut', to: 'hatchZhen' }],
    ho: [{ t: HELMET, how: 'cut', to: 'hatchHo' }],
    bucket: [{ t: HELMET, how: 'cut', to: [1.5, 0, HATCH - 1.5] }],
  },
  turns: {
    zhen: [{ t: JUMPS, to: [8, 0, Z - 0.3], over: 0.7 }, { t: TURN + 0.72, to: 'hero:feet', over: 0.75 }],
    hero: [{ t: TURN + 0.1, to: 'zhen:feet', over: 1.1 }],
  },
  looks: {
    hero: [{ t: 0, at: 'ho:belt' }, { t: LANDS - 0.25, at: 'zhen:head' }, { t: LANDS + 0.5, at: 'ho:head' }, { t: TURN, at: 'zhen:head' }],
    zhen: [{ t: 0, at: 'ho:head' }, { t: WEIGHT + 0.3, at: 'bucket:top' }, { t: HELMET, at: 'ho:eyes' }, { t: TURN + 0.05, at: 'hero:eyes' }],
    ho: [{ t: 0, at: [6, -8, Z] }, { t: WEIGHT + 0.5, at: 'zhen:head' },
      // by the hatch he looks back at what he nearly went into, then at her, then at his boots
      { t: HELMET, at: 'zhen:belt' }, { t: HELMET + 0.4, at: [7, -5, HATCH + 2.5] }, { t: HELMET + 1.12, at: 'zhen:eyes' }, { t: HELMET + 2.15, at: 'zhen:belt' }],
  },
  // Nobody speaks. The guard catches his breath twice. She lets
  // him see the beginnings of a smile before she turns back to Tao.
  faces: {
    hero: [
      { t: 0, pose: { browDown: .32, jaw: .09 } },
      { t: .69, pose: { browUp: .36, wideEyes: .34, jaw: .2 } },
      { t: LANDS, pose: { browSad: .33, press: .44 } },
      { t: HELMET, pose: { browSad: .24, browUpR: .3, jaw: .075 } },
      { t: TURN + .74, pose: { browDown: .24, press: .47, squint: .15 } },
    ],
    ho: [
      { t: 0, pose: { browSad: .59, browUpR: .26, wideEyes: .24, jaw: .14 } },
      { t: .43, pose: { browSad: .76, wideEyes: .55, jaw: .29, round: .12 } },
      { t: GRAB - .02, pose: { shut: .91, browSad: .69, press: .51 } },
      { t: GRAB + .2, pose: { browSad: .71, squint: .44, jaw: .17, wide: .09 } },
      { t: WEIGHT + .27, pose: { browUp: .28, browSad: .55, jaw: .14, wideEyes: .19 } },
      { t: HELMET, pose: { browSad: .54, press: .58, squint: .32 } },
      { t: HELMET + .3, pose: { browUpL: .26, browSad: .62, jaw: .25, round: .32 } },
      { t: HELMET + .78, pose: { wideEyes: .33, jaw: .11, browSad: .57 } },
      { t: HELMET + 1.26, pose: { browSad: .39, browUpL: .17, press: .16 } },
      { t: STRAIGHT - .074, pose: { shut: .8, browSad: .33, press: .36 } },
      { t: STRAIGHT + .06, pose: { browSad: .33, press: .27 } },
      { t: STRAIGHT + .4, pose: { squint: .13, jaw: .086, round: .22, smileL: .12 } },
      { t: TURN, pose: { press: .16, browSad: .31 } },
    ],
    zhen: [
      { t: 0, pose: { browDown: .32, squint: .27, press: .38 } },
      { t: GRAB, pose: { browDown: .57, squint: .43, jaw: .12, upper: .15 } },
      { t: WEIGHT + .63, pose: { browDown: .41, squint: .27, press: .46 } },
      { t: HELMET, pose: { browSad: .29, press: .15, browUpL: .13 } },
      { t: HELMET + 1.1, pose: { browSad: .19, smileL: .2, smile: .11, squint: .12 } },
      { t: TURN - .12, pose: { press: .29, browDown: .17 } },
      { t: TURN + .82, pose: { browDown: .36, press: .37, squint: .22 } },
      { t: TURN + 2, pose: { browUpR: .085, browDown: .23, squint: .12, jaw: .037 } },
    ],
  },
  stances: {
    hero: [
      { t: 0, left: { by: [0.1, 1.2, 0.4] }, bend: 12, crouch: 0.08, over: 0 },
      // the hand goes out for the belt, and shuts on air
      { t: 0.12, left: { by: [0.16, 1.5, 0.86] }, bend: 30, crouch: 0.14, over: 0.5, how: 'snap' },
      { t: 0.74, fistL: 1, over: 0.12, how: 'snap' },
      { t: LANDS - 0.1, bend: 12, crouch: 0.06, fistL: 0.35, left: { by: [0.36, 1.3, 0.62] }, over: 0.7 },
      // (still out, and out where the lens behind him sees it)
      { t: TURN + 0.1, bend: 2, crouch: 0, left: { by: [0.6, 1.16, 0.44] }, over: 0.9 },
      // and once she looks at him he lets it sink
      { t: TURN + 0.85, left: null, fistL: 0, over: 1.35 },
    ],
    ho: [
      { t: 0, lean: [7, 90], right: { by: [-0.62, 1.55, 0.1] }, left: { by: [0.55, 1.6, 0.25] }, bend: 4, over: 0 },
      { t: 0, lean: [31, 90], bend: 14, over: 1.15, how: 'fall' },
      { t: 0.25, right: { by: [-0.5, 1.85, 0.35] }, left: { by: [0.62, 1.2, 0.3] }, over: 0.5 },
      { t: 0.75, right: { by: [-0.6, 1.3, 0.35] }, left: { by: [0.45, 1.85, 0.4] }, over: 0.5 },
      // the lens has moved: a hand's width less far gone than the last we saw
      { t: LANDING, lean: [25, 90], over: 0 },
      { t: LANDING, lean: [32, 90], over: GRAB + 0.03 - LANDING, how: 'fall' },
      // the shirt goes tight: he stops, and the rest of him goes on
      { t: GRAB + 0.03, lean: [27, 90], bend: 30, over: 0.14, how: 'snap' },
      { t: GRAB + 0.08, right: { by: [-0.3, 0.95, 0.25] }, left: { by: [0.34, 1, 0.3] }, over: 0.35 },
      { t: WEIGHT, lean: [16, 90], bend: 10, over: 1.4 },
      // by the hatch: his heels come down
      { t: HELMET, lean: [9, 0], bend: 6, crouch: -0.07, right: { by: [-0.34, 1.05, 0.22] }, left: { by: [0.34, 1.05, 0.2] }, over: 0 },
      // his knees go, and she holds him up by the collar; then he sways, and gets his breath
      { t: HELMET, lean: [0, 0], bend: 10, crouch: 0.17, over: 0.36 }, { t: HELMET + 0.4, lean: [4, 100], crouch: 0.05, bend: 3, over: 0.5 },
      { t: HELMET + 0.95, lean: [3, 280], bend: 8, over: 0.42 }, { t: HELMET + 1.4, lean: [0, 0], bend: 2, over: 0.4 },
      { t: HELMET + 0.7, right: null, left: null, over: 0.8 },
      { t: HELMET + 1.9, bend: 11, over: 0.45 }, { t: HELMET + 2.35, bend: 6, over: 0.6 },
    ],
    zhen: [
      // one hand is tied behind her, from first to last
      { t: 0, left: 'zhen:back', fistL: 1, right: { by: [-0.55, 1.5, 0.1] }, over: 0 },
      { t: LANDS - 0.32, right: { by: [-0.12, 1.25, 0.66] }, over: 0.3 },
      { t: LANDS, crouch: .29, bend: 38, twist: 24, lean: [15, 90], over: 0.1, how: 'snap' },
      { t: LANDS + 0.02, right: { by: [-0.1, 1.32, 0.5] }, over: 0.1 },
      { t: GRAB - 0.08, right: 'ho:collar', over: 0.08, how: 'fall' }, { t: GRAB, fistR: 1, over: 0.06, how: 'snap' },
      // she takes his weight: up, and back from the edge, on one straight arm
      { t: WEIGHT - 0.1, crouch: 0.16, bend: 10, lean: [2, 270], twist: 26, over: 1.3 },
      // the bucket rolls for the edge, and her foot is there
      { t: WEIGHT + 0.42, footL: [LIP - .17, 0, Z - .77], over: 0.32 },
      { t: HELMET, footL: null, crouch: 0.02, bend: 3, twist: 0, lean: [0, 0], right: 'ho:collar', over: 0 },
      { t: HELMET + 1.1, fistR: 0, right: 'ho:brow', over: 0.4 },
      { t: HELMET + 2.2, right: null, over: 0.55 },
      { t: HELMET + 2.2, bend: 0, crouch: 0, over: 0.5 },
      // her head goes round to him first, and a moment later the rest of her
      { t: TURN + 0.12, twist: 16, over: 0.35 }, { t: TURN + 0.75, twist: 0, over: 0.7 },
    ],
  },

  slow: [{ t: 0.28, for: 0.7, to: 0.3 }, { t: LANDING, for: LANDS - 0.06 - LANDING, to: 0.55 }, { t: FIST + 0.06, for: 0.42, to: 0.36 }],
  sets: [
    { t: LANDS, set: 'dip', to: 2, over: 0.14 }, { t: LANDS + 0.5, set: 'dip', to: 0.7, over: 1.2 },
    // his helmet: over one ear, until she puts it straight
    { t: 0, set: 'helmet', to: 1, over: 0.5 }, { t: STRAIGHT, set: 'helmet', to: 0, over: 0.3, stay: true },
    { t: 0, set: 'drums', to: 0, over: 0.2, stay: true },
  ],
  shakes: [{ t: LANDS, power: 0.7, for: 0.5 }],
  sounds: [
    { t: 0, sound: 'c2-slip', at: 'ho:feet' }, { t: 0.3, sound: 'c2-air' }, { t: 0.74, sound: 'c2-reach', at: 'hero:handL' },
    { t: LANDING + 0.02, sound: 'c2-robe', at: 'zhen:chest' }, { t: LANDS, sound: 'land', at: 'zhen:feet' }, { t: LANDS, sound: 'c2-deck', at: 'zhen:feet' },
    { t: GRAB, sound: 'c2-grab', at: 'ho:collar' }, { t: GRAB + 0.06, sound: 'c2-pull', at: 'zhen:feet' },
    { t: GRAB + .12, sound: 'c2-catch-breath', at: 'ho:head' },
    { t: WEIGHT - 0.3, sound: 'c2-roll', at: 'bucket:feet' }, { t: WEIGHT + 0.74, sound: 'c2-stop', at: 'bucket:feet' },
    { t: HELMET + 0.3, sound: 'c2-heels', at: 'ho:feet' }, { t: HELMET + .375, sound: 'c2-let-go', at: 'ho:head' },
    { t: STRAIGHT + .07, sound: 'c2-brim', at: 'ho:top' },
    { t: TURN + 0.85, sound: 'step_metal', at: 'zhen:feet' }, { t: TURN + 1.25, sound: 'step_metal', at: 'zhen:feet' },
  ],
  events: [{ t: LANDS, do: 'zhen lands' }, { t: HELMET, do: 'ho is safe' }, { t: 10.7, do: 'talk', with: 'm01-both-hands' }],

  shots: [
    // 1. an empty ring, and a hand that shuts on air: both of them whole from hat to belt, to the last
    { t: 0, name: 'the empty ring', frame: ['ho:top', 'ho:belt', 'hero:handL', 'hero:chest'], az: 14, el: 5, fov: 30, fill: 0.8, track: 5, tall: { frame: ['ho:top', 'ho:belt', 'hero:handL', 'hero:head'], fov: 58, fill: 0.76 } },
    // 2. she comes down out of the top of the picture; the edge and the drop are at its foot. From over the roof and close: the beams of the pylon she steps off
    // go by between the edge and a lens further out, and hid her as she fell
    { t: LANDING, name: 'the landing', frame: [[LIP, 2.3, Z], [LIP + 0.2, -0.5, Z], [0.9, 0.9, Z], [LIP + 1.1, 0.9, Z]], az: -8, el: -4, fov: 50, fill: 0.84, push: 0.88, track: 0, tall: { frame: [[LIP, 2.4, Z], [LIP, -0.6, Z], [LIP - 1.15, 0.9, Z], [LIP + 0.95, 0.9, Z]], az: -22, el: 5, fov: 54, fill: 0.84 } },
    // 2b. her hand takes his shirt: her face, her arm, and him at the end of it
    { t: FIST, name: 'the collar', frame: ['ho:collar', 'ho:top', 'zhen:top', 'zhen:chest'], az: -2, el: 12, fov: 24, fill: 0.8, push: 0.95, track: 9, tall: { fov: 36, fill: 0.86 } },
    // Across the deck. Keep the rolling pail clear of Tao's coat and her stopping heel above the lower edge even in portrait.
    { t: WEIGHT, name: 'his weight', frame: [[LIP + .22, 1.95, Z], [LIP - .24, -.18, Z - .96], [1.45, 1.32, Z + .7], [LIP + .67, 1.4, Z - .01]], az: -121, el: 16, fov: 32, fill: .81, push: .94, track: 0, tall: { fov: 40, fill: .8 } },
    // 3. she sets him on his feet. Past the two of them, far off, he still stands with his hand out
    { t: HELMET, name: 'the helmet', frame: ['zhen:top', 'zhen:hips', 'ho:top', 'ho:hips'], az: 150, el: 3, fov: 28, fill: 0.7, push: 0.93, track: 3, tall: { fov: 36, fill: 0.7 } },
    // 4. behind him. She turns round, and the two of them stand there: the one shot that takes its time (3.5 s), and it is her face that it is for: from far off, so that he is not so much larger than she is
    { t: TURN, name: 'she turns', frame: ['hero:top', 'hero:chest', 'zhen:top', 'zhen:hips'], az: 9, el: 3, fov: 12, fill: 0.86, push: 0.92, track: 4, follow: { who: 'hero', into: [2.7, 3.55] }, tall: { fov: 20, fill: 0.76 } },
  ],
}; };
export const C02 = c02();
