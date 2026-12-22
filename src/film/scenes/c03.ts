// C3: the first defeat (missions/m01-m05.md). The blades lock on the roof of the car; one turn of her wrist takes a slice out of
// his hat; she offers him his place, and his answer is the attack button. Then her boot, thirty metres, and three signs.
//
// The roof's own frame: +z is the way it rides. He stands with his back to the edge at +x, she in front of him. The market's
// signs hang under that edge.
import type { SceneData } from '../../scene/data';
import { ROOF } from '../ground';
import '../clips';

/** along the roof: where the two of them are; and the hatch where Ho sits */
const Z = 2.4, HATCH = -4.6;
/** the cuts (s): the hat, her point, her words, what she looks at, the question, his answer, the fall, the roof, black */
export const T3 = { hat: 4, point: 7.6, words: 9.5, down: 13.4, ask: 17, wait: 3, cut: 20, boot: 21.05, off: 21.2, fall: 21.7, ho: 26.6, black: 28.6, end: 31.6 } as const;
const T = T3;
/** the wrist turns, and the slice comes off */
export const SLICE = T.hat + 0.42;
/** he goes: over the edge, down, and onto his line, which brakes him; then the sign comes down with him */
const OVER = 0.42, FALLS = 1.7, REEL = 1.25;
/** the slice settles there, before his knees */
export const STRAW = [0.94, 0, HATCH - 0.12] as const;
export const BITES = T.off + OVER + FALLS + REEL;
/** the three signs, in the roof's frame: they lean back, for whoever rides over them. How far each is lit is a number of the place: sign1 to sign3 */
export const SIGNS = [
  { x: 8.3, y: -11, z: 5, w: 1.5, h: 4.6, han: '茶', color: 0x37e0c8, dark: T.off + OVER + 1.15 },
  { x: 3.9, y: -17, z: -1.6, w: 1.6, h: 4.4, han: '藥', color: 0xff5aa8, dark: T.off + OVER + 1.62 },
  { x: 7.4, y: -28.2, z: 2.8, w: 7.6, h: 3.9, han: '夜市', color: 0xff2a18, dark: BITES + 0.34 },
] as const;
const TO = [5.6, -18.2, 3.1] as const, HANGS = [6.3, -26.2, 2.9] as const;

/** `edge`: how far the roof reaches from its middle to the side he goes over (m); `up`: how high it lies over the floor of the car */
export const c03 = (edge: number = ROOF.hx, up = 0): SceneData => { const LIP = edge, HE = LIP - 1.05, SHE = HE - 1.78; return {
  id: 'c03', title: 'The first defeat', kind: 'framed', aboard: { ride: ROOF.id, car: 0 }, origin: { x: 0, y: up, z: 0, yaw: 0 }, holds: {}, brave: true,
  marks: { edge: { x: LIP - 0.45, y: 0, z: Z - 0.2, yaw: Math.PI / 2 }, after: { x: 0.3, y: 0, z: -2, yaw: Math.PI / 2 }, turned: { x: SHE + 0.55, y: 0, z: Z - 0.5, yaw: Math.PI / 2 } },
  cast: {
    hero: { at: [HE, 0, Z], facing: -Math.PI / 2 },
    zhen: { at: [SHE, 0, Z], facing: Math.PI / 2, height: 1.72 },
    ho: { at: [0.62, 0, HATCH], facing: 1.75, height: 1.68 },
  },
  length: T.end,

  lines: [
    { id: 'place', at: T.words + 0.5, who: 'zhen', say: 'I kept your place. Second post, next to mine.' },
    { id: 'come-back', at: T.down + 0.9, who: 'zhen', say: 'You can still come back.' },
  ],
  blows: {
    hero: [{ t: 0, clip: 'c3 push', parts: [0.001, T.hat - 0.05, 0.1] }, { t: T.hat - 0.04, clip: 'c3 thrown', parts: [0.4, T.point - T.hat - 0.7, 0.3] }, { t: T.point, clip: 'c3 hangs', parts: [0.001, T.cut - 0.16 - T.point, 0.001] }, { t: T.cut - 0.2, clip: 'cut', parts: [0.36, 0.12, 0.6] }],
    zhen: [
      { t: 0, clip: 'c3 holds', parts: [0.001, SLICE - 0.3, 0.001] }, { t: SLICE - 0.28, clip: 'c3 wrist', parts: [0.28, 0.35, 0.6] },
      { t: SLICE + 0.96, clip: 'c3 point', parts: [0.001, T.words - 0.75 - SLICE - 0.96, 1] }, { t: T.words + 0.26, clip: 'c3 low', parts: [0.001, T.fall + 5 - T.words, 0.4] },
    ],
  },
  moves: {
    // half a step back from it, and half a step after him
    hero: [{ t: SLICE + 0.16, to: [HE + 0.3, 0, Z], speed: 1.2 }, { t: T.cut - 0.1, to: [HE - 0.35, 0, Z], speed: 3.2 }],
    // (she is already past his blade as the picture cuts)
    zhen: [{ t: SLICE + 0.5, to: [SHE + 0.42, 0, Z], speed: 0.8 }, { t: T.off + 0.7, to: [LIP - 0.45, 0, Z - 0.2], speed: 1.3 }, { t: T.ho + 0.5, to: [LIP - 2.4, 0, Z + 2.2], speed: 1.1 }],
  },
  flights: {
    zhen: [{ t: T.cut, how: 'cut', to: 'turned' }, { t: T.ho, how: 'cut', to: 'edge' }],
    hero: [
      { t: T.off, how: 'leap', to: [LIP + 0.8, -0.1, Z + 0.35], for: OVER }, { t: T.off + OVER, how: 'leap', to: TO, for: FALLS }, { t: T.off + OVER + FALLS, how: 'reel', to: HANGS, for: REEL, hook: [SIGNS[2].x - 1.6, SIGNS[2].y + 1.7, SIGNS[2].z - 0.9] },
      { t: BITES, how: 'leap', to: [HANGS[0] + 1.2, HANGS[1] - 5.5, HANGS[2] - 1.5], for: 0.95 }, { t: T.black, how: 'cut', to: 'after' },
    ],
  },
  turns: {
    hero: [{ t: 0, to: 'zhen:feet', over: 0 }, { t: T.cut + 0.42, to: 'zhen:feet', over: 0.35 }],
    zhen: [{ t: 0, to: 'hero:feet', over: 0 }, { t: T.cut, to: 'hero:feet', over: 0 }, { t: T.cut + 0.6, to: 'hero:feet', over: 0.2 }, { t: T.off + 2.4, to: [LIP + 3, 0, Z], over: 0.4 }],
  },
  looks: {
    hero: [{ t: 0, at: 'zhen:eyes' }, { t: SLICE + 0.1, at: [HE - 0.5, 1.45, Z + 0.3] }, { t: SLICE + 1.5, at: 'zhen:eyes' }],
    zhen: [{ t: 0, at: 'hero:eyes' }, { t: T.words + 0.3, at: [LIP + 5, -9, Z + 2] }, { t: T.words + 2, at: 'hero:eyes' }, { t: T.words + 3.1, at: [LIP + 5, -9, Z + 2] }, { t: T.down + 0.7, at: 'hero:eyes' }, { t: T.cut + 0.3, at: [LIP + 3, -12, Z] }, { t: T.boot - 0.2, at: 'hero:chest' }, { t: T.off + 0.4, at: [6, -26, 1.2] }, { t: T.ho + 0.3, at: null }],
    ho: [{ t: 0, at: 'hero:chest' }, { t: T.ho, at: STRAW }],
  },
  gestures: {},
  stances: {
    hero: [
      { t: 0, crouch: 0.05, bend: 0, over: 0 },
      // (the cut goes on through where she was, and takes him with it)
      { t: T.cut, bend: 6, over: 0.2 }, { t: T.cut + 0.55, bend: 0, over: 0.3 },
      // her boot
      { t: T.boot + 0.12, bend: 34, lean: [14, 90], crouch: 0.05, right: { by: [-0.55, 1.35, 0.5] }, left: { by: [0.55, 1.35, 0.5] }, over: 0.14, how: 'snap' },
      { t: T.off + OVER, bend: 12, lean: [58, 90], crouch: 0, right: { by: [-0.8, 1.7, 0.1] }, left: { by: [0.8, 1.7, 0.1] }, over: 0.7 },
      // the hook is out: one arm over his head, and he hangs on it
      { t: T.off + OVER + 1.5, bend: 4, lean: [20, 90], right: null, left: { by: [0.1, 2.15, 0.25] }, fistL: 1, over: 0.3 },
      { t: T.black, bend: 0, lean: [0, 0], left: null, right: null, fistL: 0, over: 0 },
    ],
    zhen: [
      { t: 0, over: 0 },
      // the knee comes up, the boot goes out, and it comes back as if nothing had been
      { t: T.boot - 0.3, footR: { by: [-0.08, 0.75, 0.32] }, bend: -4, over: 0.24 }, { t: T.boot, footR: 'hero:heart', bend: -14, lean: [6, 270], over: 0.13, how: 'fall' }, { t: T.off + 0.12, footR: null, bend: 0, lean: [0, 0], over: 0.45 },
      { t: T.fall + 0.3, bend: 9, over: 1.2 }, { t: T.fall + 3.9, bend: 0, over: 0.7 },
    ],
    ho: [
      // down against the hatch, his arms round his knees
      { t: 0, crouch: 0.47, bend: 20, left: { by: [0.12, 0.62, 0.42] }, right: { by: [-0.12, 0.62, 0.42] }, over: 0 },
      { t: T.ho + 0.75, right: [STRAW[0], 0.1, STRAW[2]], bend: 52, crouch: 0.54, over: 0.6 }, { t: T.ho + 1.4, fistR: 0.6, over: 0.15 }, { t: T.ho + 1.45, right: { by: [-0.08, 0.95, 0.44] }, bend: 22, crouch: 0.47, over: 0.5 },
    ],
  },

  slow: [{ t: SLICE - 0.02, for: 0.42, to: 0.22 }, { t: T.boot + 0.02, for: 0.12, to: 0.35 }, { t: T.off + OVER + 0.08, for: 3.3, to: 0.72 }],
  sets: [
    { t: T.off + OVER + 1.15, set: 'sign1', to: 0, over: 0.05, stay: true }, { t: T.off + OVER + 1.62, set: 'sign2', to: 0, over: 0.05, stay: true }, { t: BITES + 0.34, set: 'sign3', to: 0, over: 0.08, stay: true },
  ],
  shakes: [{ t: SLICE, power: 0.25, for: 0.2 }, { t: T.boot + 0.12, power: 0.7, for: 0.35 }],
  presses: [{ t: T.ask, button: 'attack', wait: T.wait }],
  sounds: [
    // (her two lines, as they are recorded: whoever plays the voices knows them by these names)
    { t: T.words + 0.5, sound: 'm1/defeat.place', at: 'zhen:head' }, { t: T.down + 0.9, sound: 'm1/defeat.come-back', at: 'zhen:head' },
    { t: 0, sound: 'silence' }, { t: 0.5, sound: 'wind-back' }, { t: SLICE, sound: 'swing', at: 'zhen:handR' }, { t: T.ask, sound: 'hush' }, { t: T.cut + 0.02, sound: 'swing', at: 'hero:handR' }, { t: T.boot + 0.12, sound: 'land', at: 'hero:chest' },
    { t: T.fall, sound: 'wind-drops' }, { t: T.off + OVER + 1.55, sound: 'reel' }, { t: BITES + 0.3, sound: 'sign-fall' }, { t: T.black, sound: 'silence' },
  ],
  titles: [{ t: T.black + 0.5, for: 2.2, han: '雙手', name: 'BOTH HANDS' }],
  // (it is still black as the scene ends: the next picture is the market's)
  blacks: [{ t: T.black, for: T.end - T.black + 1, in: 0.01 }],
  events: [{ t: SLICE, do: 'the hat is cut' }, { t: T.black, do: 'first defeat' }],

  shots: [
    // 1. side on, whole bodies: all his weight, and one straight arm
    { t: 0, name: 'the lock', frame: ['hero:top', 'hero:feet', 'zhen:top', 'zhen:feet'], az: 180, el: 3, fov: 26, fill: 0.86, push: 0.88, track: 0, tall: { frame: ['hero:head', 'zhen:head', 'zhen:hips'], fov: 40, fill: 0.86, push: 0.97 } },
    // 2. his face, and the slice past it
    { t: T.hat, name: 'the slice', frame: ['hero:top', 'hero:collar'], az: 312, el: -3, fov: 22, fill: 0.7, push: 0.9, track: 2, tall: { fov: 30, fill: 0.58, push: 0.98 } },
    // 3. her point; her words; what she looks at
    { t: T.point, name: 'the point', frame: ['hero:top', 'hero:belt', 'zhen:top', 'zhen:belt'], az: 338, el: 3, fov: 26, fill: 0.84, push: 0.95, track: 2, tall: { frame: ['hero:head', 'zhen:head', 'zhen:hips'], fov: 40, fill: 0.92 } },
    { t: T.words, name: 'second post', frame: ['zhen:top', 'zhen:heart'], az: 62, el: 2, fov: 20, fill: 0.8, push: 0.86, lead: [0.16, 0.12], track: 2, tall: { fov: 28, fill: 0.7, lead: [0, 0.1] } },
    { t: T.down, name: 'you can still come back', frame: ['hero:top', 'hero:belt', 'zhen:top', 'zhen:heart'], az: 286, el: 16, fov: 34, fill: 0.8, push: 0.93, track: 2, tall: { fov: 50, fill: 0.8 } },
    // 4. she isn't where he cut
    { t: T.cut, name: 'the answer', frame: ['hero:top', 'hero:feet', 'zhen:top', 'zhen:feet', [LIP + 0.4, 0, Z]], az: 8, el: 5, fov: 32, fill: 0.84, track: 0, tall: { fov: 50, fill: 0.74 } },
    // 5. it stays up there with her
    { t: T.fall, name: 'the fall', frame: ['hero:chest'], from: [LIP + 0.35, 2.1, Z - 1.5], to: [LIP + 0.45, 2.3, Z - 1.35], az: 0, el: 60, fov: 44, track: 5, tall: { fov: 58 } },
    { t: T.ho, name: 'the slice of straw', frame: ['ho:head', 'ho:feet', STRAW], az: 174, el: 9, fov: 26, fill: 0.78, push: 0.86, track: 0, tall: { fov: 40, fill: 0.6, push: 0.98 } },
    { t: T.black, name: 'both hands', frame: ['ho:head'], az: 190, el: 7, fov: 26, fill: 0.5, track: 0 },
  ],
}; };
export const C03 = c03();
