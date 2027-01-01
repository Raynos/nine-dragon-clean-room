// C3: the first defeat (missions/m01-m05.md). The blades lock on the roof of the car; one turn of her wrist takes a slice out of
// his hat; she offers him his place, and his answer is the attack button. Then her boot, thirty metres, and three signs.
//
// The scene's own frame: he stands with his back to the edge at +x, she in front of him, and the market's signs hang under that
// edge. It lies on the roof turned right round (ROUND): the market's light well is on the other side of the line than the far car is.
import type { SceneData } from '../../scene/data';
import { ROOF } from '../ground';
import '../clips';

/** along the roof: where the two of them are; and the hatch where Ho sits */
const Z = 2.4;
export const HATCH = -4.6, HO_X = .62;
/** how far the scene is turned on the roof (rad) */
export const ROUND = Math.PI;
/** the cuts (s): the hat, her point, her words, what she looks at, the question, his answer, her boot, the fall, the roof, black */
export const T3 = { hat: 4, point: 7.6, words: 9.5, down: 13.6, ask: 17, wait: 3, cut: 20, near: 20.72, boot: 21.05, off: 21.11, fall: 21.78, ho: 26.6, black: 29, end: 32.4 } as const;
const T = T3;
/** The caption and voice cue of each line start together. Each take
 * has its own pauses and can run past the end of the caption. */
export const OFFER = [
  { id: 'place', at: T.words + .35, voice: 'm1/defeat.place', text: 'I kept your place. Second post, next to mine.' },
  { id: 'come-back', at: T.down + .85, voice: 'm1/defeat.come-back', text: 'You can still come back.' },
] as const;
/** the wrist turns, and the slice comes off */
export const SLICE = T.hat + 0.42;
/** he goes: over the edge, down, and onto his line, which brakes him; then the sign comes down with him */
const OVER = 0.52, FALLS = 1.7, REEL = 1.25;
/** the slice settles there, before his knees */
export const STRAW = [1, 0, HATCH - .425] as const;
/** and is in Ho's hand from here on */
export const PICKS = T.ho + 1.2;
export const BITES = T.off + OVER + FALLS + REEL;
/** the three signs, in the roof's frame: they lean back, for whoever rides over them. How far each is lit is a number of the place: sign1 to sign3 */
export const SIGNS = [
  { x: 9.6, y: -11, z: 4.4, w: 1.5, h: 4.6, han: '茶', color: 0x37e0c8, dark: T.off + OVER + 1.15 },
  { x: 5, y: -16.5, z: -1.8, w: 1.6, h: 4.4, han: '藥', color: 0xff5aa8, dark: T.off + OVER + 1.62 },
  { x: 10, y: -27.6, z: 2, w: 8.4, h: 4.3, han: '夜市', color: 0xff2a18, dark: BITES + 0.34 },
] as const;
// (he hangs beside the great one, over the dark floor: before red letters nobody finds a red scarf)
const TO = [7.4, -17.8, 5] as const, HANGS = [10.2, -25.4, 8.6] as const;

/** `edge`: how far the roof reaches from its middle to the side he goes over (m); `up`: how high it lies over the floor of the car */
export const c03 = (edge: number = ROOF.hx, up = 0): SceneData => { const LIP = edge, HE = LIP - 1.05, SHE = HE - 1.78; return {
  id: 'c03', title: 'The first defeat', kind: 'framed', aboard: { ride: ROOF.id, car: 0 }, origin: { x: 0, y: up, z: 0, yaw: ROUND }, holds: {}, brave: true,
  marks: { edge: { x: LIP - 0.45, y: 0, z: Z - 0.2, yaw: Math.PI / 2 }, after: { x: 0.3, y: 0, z: -2, yaw: Math.PI / 2 }, turned: { x: SHE + 0.55, y: 0, z: Z - 0.28, yaw: Math.PI / 2 } },
  cast: {
    hero: { at: [HE, 0, Z], facing: -Math.PI / 2 },
    zhen: { at: [SHE, 0, Z], facing: Math.PI / 2, height: 1.72 },
    ho: { at: [HO_X, 0, HATCH], facing: 1.75, height: 1.68 },
  },
  length: T.end,

  lines: OFFER.map(({ id, at, text }) => ({ id, at, who: 'zhen', say: text })),
  blows: {
    hero: [{ t: 0, clip: 'c3 push', parts: [0.001, T.hat - 0.05, 0.1] }, { t: T.hat, clip: 'c3 hangs', parts: [0.001, T.cut - 0.16 - T.hat, 0.001] }, { t: T.cut - 0.2, clip: 'cut', parts: [0.36, 0.12, 0.6] }],
    zhen: [
      { t: 0, clip: 'c3 holds', parts: [0.001, SLICE - 0.3, 0.001] }, { t: SLICE - 0.28, clip: 'c3 wrist', parts: [0.28, 0.35, 0.6] },
      { t: SLICE + 0.96, clip: 'c3 point', parts: [0.001, T.words - 0.75 - SLICE - 0.96, 1] }, { t: T.words + 0.26, clip: 'c3 low', parts: [0.001, T.fall + 5 - T.words, 0.4] },
    ],
  },
  moves: {
    // half a step after him. (He stands where he is: whoever walks here turns to where he goes, and his back would be to the lens)
    hero: [{ t: T.cut - 0.1, to: [HE - 0.45, 0, Z], speed: 3.2 }],
    // (she is already past his blade as the picture cuts)
    zhen: [{ t: SLICE + 0.5, to: [SHE + 0.12, 0, Z], speed: 0.8 }, { t: T.off + 0.7, to: [LIP - 0.45, 0, Z - 0.2], speed: 1.3 }, { t: T.ho + 0.5, to: [LIP - 2.4, 0, Z + 2.2], speed: 1.1 }],
  },
  flights: {
    zhen: [{ t: T.cut, how: 'cut', to: 'turned' }, { t: T.ho, how: 'cut', to: 'edge' }],
    hero: [
      { t: T.off, how: 'leap', to: [LIP + 0.8, -0.1, Z + 0.35], for: OVER }, { t: T.off + OVER, how: 'leap', to: TO, for: FALLS }, { t: T.off + OVER + FALLS, how: 'reel', to: HANGS, for: REEL, hook: [SIGNS[2].x + 0.6, SIGNS[2].y + 0.9, SIGNS[2].z + 3.6] },
      { t: BITES, how: 'leap', to: [HANGS[0] + 1.2, HANGS[1] - 5.5, HANGS[2] - 1.5], for: 0.95 }, { t: T.black, how: 'cut', to: 'after' },
    ],
  },
  turns: {
    hero: [{ t: 0, to: 'zhen:feet', over: 0 }, { t: T.cut + 0.42, to: 'zhen:feet', over: 0.35 }],
    zhen: [{ t: 0, to: 'hero:feet', over: 0 }, { t: T.cut, to: 'hero:feet', over: 0 }, { t: T.cut + 0.6, to: 'hero:feet', over: 0.2 }, { t: T.off + 2.4, to: [LIP + 3, 0, Z], over: 0.4 }],
  },
  looks: {
    hero: [{ t: 0, at: 'zhen:eyes' }, { t: SLICE + 0.1, at: [HE - 0.5, 1.45, Z + 0.3] }, { t: SLICE + 1.5, at: 'zhen:eyes' }],
    zhen: [{ t: 0, at: 'hero:eyes' }, // Only look away from him on “second post”. Hold his eyes on “mine”.
      { t: T.words + 1.7, at: [LIP + 4, -.5, Z + 2.8] }, { t: T.words + 2.82, at: 'hero:eyes' }, { t: T.cut + 0.3, at: [LIP + 3, -12, Z] }, { t: T.boot - 0.2, at: 'hero:chest' }, { t: T.off + 0.4, at: [6, -26, 1.2] }, { t: T.ho + 0.3, at: null }],
    // The solver aims the head before the seated pose is applied.
    // Lead the hand with the chin, then bring the pupils to the chip.
    ho: [
      { t: 0, at: 'hero:chest' }, { t: T.ho, at: STRAW },
      { t: PICKS + .16, at: [1.48, 1.57, HATCH - .37], eyes: 'ho:handL' },
      { t: PICKS + .43, at: [1.48, 1.57, HATCH - .37], eyes: [1.045, 1.53, HATCH - .175] },
    ],
  },
  gestures: {},
  faces: {
    hero: [
      { t: 0, pose: { browDown: .45, squint: .24, press: .32 } },
      { t: T.hat, pose: { browUpR: .46, jaw: .21, wideEyes: .2 } },
      { t: SLICE - .06, pose: { shut: 1, squint: .45, browSad: .57, press: .52 } },
      { t: SLICE + .075, pose: { wideEyes: .42, browUp: .21, browSad: .32, jaw: .26 } },
      { t: SLICE + 1.4, pose: { browUpR: .25, browSad: .34, jaw: .09 } },
      { t: T.point, pose: { browSad: .26, press: .33 } },
      { t: T.down, pose: { browUpL: .15, browSad: .36, jaw: .08 } },
      { t: T.ask - .37, pose: { press: .46, browDown: .25, squint: .21 } },
      { t: T.cut, pose: { browDown: .64, upper: .22, jaw: .22 } },
      { t: T.boot, pose: { shut: .92, browSad: .49, jaw: .39, round: .17 } },
      { t: T.off + .35, pose: { wideEyes: .52, browUp: .39, jaw: .27 } },
    ],
    zhen: [
      { t: 0, pose: { browDown: .32, squint: .21, press: .35 } },
      { t: T.point, pose: { browUpR: .24, press: .18 } },
      { t: T.words, pose: { browSad: .34, browUpL: .1 } },
      { t: T.words + 1.76, pose: { browSad: .24, smileL: .15 } },
      { t: T.words + 3.04, pose: { browSad: .4, squint: .11 } },
      { t: T.down + .67, pose: { browUpR: .22, browSad: .34 } },
      { t: T.ask, pose: { press: .32, browSad: .29 } },
      { t: T.cut - .07, pose: { browDown: .46, press: .49, squint: .19 } },
      { t: T.off + .4, pose: { jaw: .12, browSad: .33 } },
    ],
    ho: [
      { t: T.boot, pose: { wideEyes: .48, browSad: .52, jaw: .25 } },
      { t: T.ho, pose: { browSad: .52, squint: .18, press: .24 } },
      { t: PICKS, pose: { browSad: .48, browUpR: .27, jaw: .16 } },
      { t: PICKS + .69, pose: { browSad: .51, press: .19, wideEyes: .18 } },
    ],
  },
  stances: {
    hero: [
      { t: 0, crouch: 0.05, bend: 0, over: 0 },
      // all his weight was on her blade, and it is gone: down and forward, and back up
      { t: T.hat, bend: 20, crouch: 0.1, over: 0 }, { t: SLICE + 0.1, bend: -5, crouch: 0.04, over: 0.4 }, { t: SLICE + 1.2, bend: 0, crouch: 0, over: 0.8 },
      // (the cut goes on through where she was, and takes him with it)
      { t: T.cut, bend: 6, over: 0.2 }, { t: T.cut + 0.55, bend: 0, over: 0.3 },
      // her boot
      { t: T.boot + 0.02, bend: 34, lean: [14, 90], crouch: 0.05, right: { by: [-0.55, 1.35, 0.5] }, left: { by: [0.55, 1.35, 0.5] }, over: 0.14, how: 'snap' },
      { t: T.off + OVER, bend: 12, lean: [58, 90], crouch: 0, right: { by: [-0.8, 1.7, 0.1] }, left: { by: [0.8, 1.7, 0.1] }, over: 0.7 },
      // the hook is out: one arm over his head, and he hangs on it
      { t: T.off + OVER + 1.5, bend: 4, lean: [64, 90], right: null, left: { by: [0.1, 2.15, 0.25] }, fistL: 1, over: 0.3 },
      { t: T.black, bend: 0, lean: [0, 0], left: null, right: null, fistL: 0, over: 0 },
    ],
    zhen: [
      { t: 0, over: 0 },
      // the knee comes up, the boot goes out, and it comes back as if nothing had been
      { t: T.boot - 0.4, footR: { by: [-0.08, 0.75, 0.32] }, bend: -4, over: 0.24 }, { t: T.boot - 0.14, footR: 'hero:heart', bend: -14, lean: [6, 270], over: 0.14, how: 'fall' }, { t: T.off + 0.3, footR: null, bend: 0, lean: [0, 0], over: 0.45 },
      { t: T.fall + 0.3, bend: 9, over: 1.2 }, { t: T.fall + 3.9, bend: 0, over: 0.7 },
    ],
    ho: [
      // down against the hatch, his arms round his knees
      { t: 0, crouch: 0.47, bend: 20, left: { by: [0.12, 0.62, 0.42] }, right: { by: [-0.12, 0.62, 0.42] }, over: 0 },
      { t: T.ho + .29, left: [STRAW[0], .09, STRAW[2]], bend: 76, crouch: .69, over: .62 },
      { t: PICKS - .17, fistL: .36, over: .155 },
      { t: PICKS + .035, left: [1.045, 1.005, HATCH - .20], bend: 14, crouch: .47, over: .57 },
    ],
  },

  slow: [{ t: SLICE - 0.02, for: 0.42, to: 0.22 }, { t: T.boot, for: 0.14, to: 0.25 }, { t: T.off + OVER + 0.08, for: 3.3, to: 0.72 }],
  sets: [
    { t: T.off + OVER + 1.15, set: 'sign1', to: 0, over: 0.05, stay: true }, { t: T.off + OVER + 1.62, set: 'sign2', to: 0, over: 0.05, stay: true }, { t: BITES + 0.34, set: 'sign3', to: 0, over: 0.08, stay: true },
  ],
  shakes: [{ t: SLICE, power: 0.25, for: 0.2 }, { t: T.boot + 0.01, power: 0.9, for: 0.35 }],
  presses: [{ t: T.ask, button: 'attack', wait: T.wait }],
  sounds: [
    // (her two lines, as they are recorded: whoever plays the voices knows them by these names)
    ...OFFER.map(({ at, voice }) => ({ t: at, sound: voice, at: 'zhen:head' as const })),
    { t: 0, sound: 'silence' }, { t: .5, sound: 'wind-back' },
    { t: .84, sound: 'c3-bind', at: 'hero:handR' }, { t: SLICE - .213, sound: 'c3-turn', at: 'zhen:handR' },
    { t: SLICE, sound: 'c3-cane', at: 'hero:eyes' }, { t: SLICE + .209, sound: 'c3-breath', at: 'hero:head' },
    { t: T.ask, sound: 'c3-hush' }, { t: T.cut, sound: 'wind-back' },
    { t: T.cut + .02, sound: 'jian_swing', at: 'hero:handR' }, { t: T.cut + .22, sound: 'step_metal', at: 'zhen:feet' },
    { t: T.boot, sound: 'c3-boot', at: 'hero:chest' },
    { t: T.fall, sound: 'wind-drops' }, { t: T.off + OVER + 1.55, sound: 'reel' },
    { t: BITES, sound: 'c3-cable', at: 'hero:handL' }, { t: BITES + .3, sound: 'c3-break' },
    { t: T.ho, sound: 'c3-return' },
    { t: T.ho + .5, sound: 'c3-settle', at: STRAW }, { t: PICKS, sound: 'c3-lift', at: 'ho:handL' },
    { t: T.black, sound: 'silence' },
  ],
  // (a second of nothing at all, and then the name of the game)
  titles: [{ t: T.black + 1, for: 2.3, han: '雙手', name: 'BOTH HANDS', middle: true }],
  // (it is still black as the scene ends: the next picture is the market's)
  blacks: [{ t: T.black, for: T.end - T.black + 1, in: 0.01 }],
  events: [{ t: SLICE, do: 'the hat is cut' }, { t: T.black, do: 'first defeat' }],

  shots: [
    // 1. side on, whole bodies: all his weight, and one straight arm
    { t: 0, name: 'the lock', frame: ['hero:top', 'hero:feet', 'zhen:top', 'zhen:feet'], az: 180, el: 3, fov: 26, fill: 0.86, push: 0.88, track: 0, tall: { frame: ['hero:head', 'zhen:head', 'zhen:hips'], fov: 40, fill: 0.86, push: 0.97 } },
    // 2. his face, and the slice past it
    { t: T.hat, name: 'the slice', frame: ['hero:eyes', 'hero:heart'], az: 312, el: -3, fov: 22, fill: 0.58, push: 0.92, lead: [-0.2, 0.12], track: 2, tall: { frame: ['hero:top', 'hero:heart'], fov: 34, fill: 0.42, lead: [0, 0], push: 1, track: 6 } },
    // 3. her point; her words; what she looks at
    { t: T.point, name: 'the point', frame: ['hero:top', 'hero:belt', 'zhen:top', 'zhen:belt'], az: 338, el: 3, fov: 26, fill: 0.84, push: 0.95, track: 2, tall: { frame: ['hero:head', 'zhen:head', 'zhen:hips'], fov: 40, fill: 0.92 } },
    { t: T.words, name: 'second post', frame: ['zhen:eyes', 'zhen:heart'], az: 58, el: 3, fov: 18, fill: .67, push: .94, lead: [-.11, .11], track: 2, tall: { fov: 28, fill: .43, lead: [0, .22] } },
    { t: T.down, name: 'you can still come back', frame: ['hero:top', 'hero:belt', 'zhen:top', 'zhen:heart'], az: 286, el: 16, fov: 34, fill: 0.8, push: 0.93, track: 2, tall: { fov: 50, fill: 0.8 } },
    // 4. she isn't where he cut
    { t: T.cut, name: 'the answer', frame: ['hero:top', 'hero:feet', 'zhen:top', 'zhen:feet', [LIP + 0.4, 0, Z]], az: 8, el: 5, fov: 32, fill: 0.84, track: 0, tall: { fov: 50, fill: 0.74 } },
    // and her boot, from beside her: there is nothing behind him
    { t: T.near, name: 'her boot', frame: ['zhen:top', 'zhen:belt', [HE + 0.7, 1.75, Z], [HE + 0.7, 0.9, Z]], az: 344, el: -2, fov: 34, fill: 0.7, push: 1.12, track: 0, tall: { fov: 50, fill: 0.7 } },
    // 5. it comes down after him, beside the car, so that he is a tenth of the picture's height to the last
    { t: T.fall, name: 'the fall', frame: ['hero:chest'], from: [LIP + 0.35, 2.1, Z - 1.5], to: [LIP + 2, -11, Z + 0.5], az: 0, el: 60, fov: 32, track: 7, tall: { fov: 42 } },
    // Inside the rail, first down on the wet roof and then up with him.
    { t: T.ho, name: 'the slice of straw', frame: [[1, .095, STRAW[2]]], from: [1.56, .23, -5.47], to: [1.48, .155, -5.53], az: 128, el: 9, fov: 27, track: 0, tall: { fov: 44 } },
    { t: PICKS + .19, name: 'Ho keeps it', frame: ['ho:head', 'ho:handL'], from: [1.80, .54, -5.44], to: [1.53, .866, -5.269], az: 125, el: 9, fov: 37, track: 11, tall: { fov: 55 } },
    { t: T.black, name: 'both hands', frame: ['ho:head'], az: 190, el: 7, fov: 26, fill: 0.5, track: 0 },
  ],
}; };
export const C03 = c03();
