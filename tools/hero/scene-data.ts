// The proof scene, "Don't go up there", as plain data: who stands where, who
// says what and when, what the faces and hands do, and the shot list. Nothing
// here runs; scene.ts plays it, and the game's scene player can take it over.
// Times are seconds from the start. Places are [x, z] in the scene's own frame:
// the stairs climb toward +z from z = -2, about x = -7.5. The game stands that
// frame at the foot of the rim stairs (src/look/city.ts STAIRS).
import type { FacePose } from '../../src/hero/anim/face';
import type { HeroActionName } from '../../src/hero/state';
import type { LineId } from '../../src/audio/voices/lines';

/** A point to look at or to frame: a part of an actor ('girl:eyes') or a place [x, y, z]. */
export type Target = `${string}:${'eyes' | 'head' | 'top' | 'chest' | 'hips' | 'feet'}` | [number, number, number];

export interface Line {
  /** The line's id and take in src/audio/voices/lines.ts; its baked mouth track is found by them. */
  id: LineId; take: number;
  who: string; file: string; at: number; text: string; note: string;
  /** The subtitle pages: from, to (seconds into the clip) and the words. */
  subs: [number, number, string][];
}
export interface Shot {
  t: number; name: string;
  /** What must be in frame. The solver backs off until all of it fits. */
  frame: Target[];
  /** A camera that stands in one place and turns to follow. Leave out to let the solver place it. */
  from?: [number, number, number];
  /** Where that camera has travelled to by the end of the shot. */
  to?: [number, number, number];
  /** Where the camera stands, as a compass bearing from the subject (degrees; 0 is +z, 90 is +x) and a height angle. */
  az: number; el: number;
  /** Lens: vertical field of view on a wide screen. */
  fov: number;
  /** How much of the screen the subject may fill, 0..1. */
  fill?: number;
  /** Slow moves over the shot: distance scale at the end, and degrees of drift round the subject. */
  push?: number; orbit?: number;
  /** Look room: shifts the subject off centre, in half-screens. */
  lead?: [number, number];
  /** How fast the camera follows a moving subject. 0 locks it off. */
  track?: number;
  /** Blend with the game's own follow camera behind `who`: from it at the start, or into it at the end. */
  follow?: { who: string; from?: [number, number]; into?: [number, number] };
  /** Where the key light stands, in degrees round from the camera. */
  key?: number;
  /** Lift the soft light by the lens: 1 is the stage's own. */
  soft?: number;
  /** What changes on a tall phone screen. */
  tall?: Partial<Omit<Shot, 't' | 'name' | 'tall'>>;
}
export interface SceneData {
  id: string; title: string; length: number;
  cast: Record<string, { role: string; at: [number, number]; facing: number; speed?: number }>;
  lines: Line[];
  /** Walks: at `t`, set off for a place at a speed (m/s). */
  moves: Record<string, { t: number; to: [number, number]; speed: number }[]>;
  /** Standing, the body turns to face this. */
  turns: Record<string, { t: number; to: Target | null }[]>;
  /** Head, and eyes where they differ. */
  looks: Record<string, { t: number; at: Target | null; eyes?: Target | null }[]>;
  gestures: Record<string, { t: number; name: HeroActionName }[]>;
  /** Feeling: held from `t` until the next key. Mouth shapes come from the voice, not from here. */
  faces: Record<string, { t: number; pose: FacePose }[]>;
  shots: Shot[];
}

// Heights are the real rim stairs' (Dragon Gate Square: 5 m wide, 4 m up over 20), where the game plays this.
const STAIR_TOP: Target = [-7.4, 3.4, 9], STEPS: Target = [-7.3, 0.3, -1.2];

export const DONT_GO: SceneData = {
  id: 'dont-go-up-there', title: "Don't go up there", length: 26,
  cast: {
    courier: { role: 'courier', at: [-7.2, -8.7], facing: -0.05, speed: 2.3 },
    grandpa: { role: 'grandpa', at: [-6.25, -3.35], facing: -2.5 },
    girl: { role: 'girl', at: [-1.2, -9.4], facing: -0.8 },
  },
  lines: [
    { id: 'yeung.up-there', take: 1, who: 'grandpa', file: 'en_grandpa_acted__t1.wav', at: 1.0, text: "Young one. Up there... don't go up there.", note: 'coughs first; low and serious', subs: [[3.1, 4.2, 'Young one.'], [4.45, 5.9, "Up there... don't go up there."]] },
    { id: 'ling.new-here', take: 1, who: 'girl', file: 'en_girl_acted__t1.wav', at: 9.0, text: "Grandpa, they're new here. It's fine. I've got them. Come on, keep up!", note: 'cheerful, sure of herself, playful', subs: [[0, 1.55, "Grandpa, they're new here."], [1.6, 3.15, "It's fine. I've got them."], [3.3, 4.6, 'Come on, keep up!']] },
    { id: 'ling.tease', take: 2, who: 'girl', file: 'en_girl_tease__t2.wav', at: 14.4, text: 'He says that to everyone!', note: 'laughing, over her shoulder', subs: [[1.3, 3.2, 'He says that to everyone!']] },
    { id: 'yeung.stairs', take: 1, who: 'grandpa', file: 'en_grandpa_stairs__t1.wav', at: 18.1, text: 'Mind the stairs, child. They moved again last night.', note: 'quiet, to himself, worried', subs: [[0, 1.6, 'Mind the stairs, child.'], [2.1, 3.9, 'They moved again last night.']] },
  ],
  moves: {
    courier: [{ t: 0, to: [-7.4, -4.95], speed: 2.3 }, { t: 13.7, to: [-7.45, 2.5], speed: 1.8 }, { t: 24.0, to: [-7.3, 6.4], speed: 2.3 }],
    grandpa: [{ t: 2.5, to: [-6.6, -3.75], speed: 0.7 }],
    girl: [{ t: 7.7, to: [-6.05, -4.3], speed: 5.2 }, { t: 13.0, to: [-7.0, 2.7], speed: 4.0 }, { t: 17.4, to: [-7.15, 7.6], speed: 4.2 }],
  },
  turns: {
    courier: [{ t: 2.3, to: 'grandpa:feet' }, { t: 13.6, to: null }, { t: 22.0, to: [-4.6, 2.1, 1.2] }, { t: 23.8, to: null }],
    grandpa: [{ t: 0, to: 'courier:feet' }, { t: 9.0, to: 'girl:feet' }, { t: 13.4, to: STEPS }],
    girl: [{ t: 9.0, to: 'grandpa:feet' }, { t: 15.0, to: 'courier:feet' }, { t: 19, to: 'courier:feet' }],
  },
  looks: {
    courier: [{ t: 0, at: null }, { t: 1.5, at: 'grandpa:eyes' }, { t: 5.0, at: STAIR_TOP }, { t: 6.1, at: 'grandpa:eyes' }, { t: 7.0, at: STAIR_TOP }, { t: 8.5, at: 'girl:eyes' }, { t: 9.9, at: 'grandpa:eyes' }, { t: 11.1, at: 'girl:eyes' },
      { t: 13.7, at: null, eyes: 'girl:eyes' }, { t: 22.2, at: 'grandpa:eyes' }, { t: 23.7, at: 'girl:eyes' }, { t: 24.6, at: null }],
    grandpa: [{ t: 0, at: 'courier:eyes' }, { t: 1.1, at: [-6.9, 0.9, -4.3] }, { t: 2.7, at: 'courier:eyes' }, { t: 5.25, at: STAIR_TOP, eyes: STAIR_TOP }, { t: 6.2, at: 'courier:eyes' },
      { t: 8.6, at: 'girl:eyes' }, { t: 11.3, at: 'courier:eyes' }, { t: 12.2, at: 'girl:eyes' }, { t: 18.0, at: 'courier:head' }, { t: 19.5, at: STEPS }, { t: 21.6, at: 'courier:head' }],
    girl: [{ t: 7.7, at: 'grandpa:eyes' }, { t: 11.1, at: 'grandpa:eyes', eyes: 'courier:eyes' }, { t: 12.0, at: 'grandpa:eyes' }, { t: 13.0, at: null }, { t: 15.0, at: 'courier:eyes' }, { t: 17.4, at: null }, { t: 19, at: 'courier:eyes' }],
  },
  gestures: {
    // Whoever is not speaking is still in the scene: the Courier hears the warning with a tilt of the head and a shift of the
    // weight, the old man worries at his hands, the girl cannot keep still.
    courier: [{ t: 3.3, name: 'tilt' }, { t: 9.3, name: 'hilt' }, { t: 23.3, name: 'nod' }],
    grandpa: [{ t: 0.85, name: 'cough' }, { t: 3.4, name: 'halt' }, { t: 5.0, name: 'pointUp' }, { t: 7.7, name: 'sigh' }, { t: 12.6, name: 'nod' }, { t: 14.2, name: 'lean' }, { t: 18.0, name: 'wring' }, { t: 21.3, name: 'sigh' }],
    girl: [{ t: 9.25, name: 'bounce' }, { t: 10.35, name: 'pat' }, { t: 11.35, name: 'shrug' }, { t: 12.4, name: 'beckon' }, { t: 15.9, name: 'shrug' }, { t: 22.9, name: 'beckon' }],
  },
  faces: {
    courier: [{ t: 0, pose: {} }, { t: 1.4, pose: { browUp: 0.25 } }, { t: 3.2, pose: { browDown: 0.15 } }, { t: 7.0, pose: { browUp: 0.2 } }, { t: 11.3, pose: { smile: 0.12 } }, { t: 22.3, pose: { browSad: 0.25 } }, { t: 23.4, pose: { smile: 0.2 } }],
    grandpa: [{ t: 0, pose: { browSad: 0.3 } }, { t: 0.95, pose: { shut: 0.85, squint: 0.7, frown: 0.4 } }, { t: 2.3, pose: { browSad: 0.5, frown: 0.25 } }, { t: 5.2, pose: { browSad: 0.8, browUp: 0.3, frown: 0.35 } },
      { t: 6.6, pose: { browSad: 0.6, frown: 0.3 } }, { t: 9.2, pose: { browUp: 0.35, browSad: 0.2 } }, { t: 10.8, pose: { smile: 0.4, squint: 0.3 } }, { t: 13.6, pose: { browSad: 0.5, smile: 0.1 } },
      { t: 17.5, pose: { browSad: 0.75, frown: 0.3 } }, { t: 19.6, pose: { browSad: 0.9, frown: 0.4, squint: 0.2 } }, { t: 21.7, pose: { browSad: 0.6, frown: 0.2 } }],
    girl: [{ t: 0, pose: { smile: 0.35 } }, { t: 9.0, pose: { smile: 0.6, browUp: 0.4 } }, { t: 10.6, pose: { smile: 0.45, browUp: 0.15 } }, { t: 11.3, pose: { smile: 0.55, browUpL: 0.4 } }, { t: 12.2, pose: { smile: 0.85, browUp: 0.3 } },
      { t: 14.4, pose: { smile: 1, squint: 0.4, browUp: 0.2 } }, { t: 17.5, pose: { smile: 0.5 } }],
  },
  shots: [
    { t: 0, name: 'arrive', frame: ['courier:top', 'courier:chest', 'grandpa:top', 'grandpa:hips'], az: -168, el: 7, fov: 36, fill: 0.7, track: 3, follow: { who: 'courier', from: [0.3, 2.2] }, key: -60,
      tall: { fov: 52, fill: 0.8 } },
    { t: 2.7, name: 'the warning', frame: ['grandpa:top', 'grandpa:chest'], az: 166, el: 2, fov: 21, fill: 0.74, push: 0.9, lead: [-0.12, 0.06], key: 60, soft: 1.8,
      tall: { az: 172, fov: 27, fill: 0.5, lead: [0, 0.14] } },
    // the Courier hears it: from the old man's side, low enough to see under the brim, with the square behind
    { t: 7.1, name: 'the look up', frame: ['courier:top', 'courier:chest'], az: 52, el: -9, fov: 26, fill: 0.7, orbit: -5, lead: [-0.1, 0.02], key: -35, soft: 1.6,
      tall: { fov: 34, fill: 0.6, lead: [0, 0.08] } },
    { t: 8.9, name: 'she drops in', frame: ['girl:top', 'girl:chest'], from: [-6.2, 1.85, -1.7], to: [-6.25, 1.8, -1.95], az: 0, el: 0, fov: 17, track: 4, lead: [0.2, 0.04], key: 55, soft: 3,
      tall: { from: [-6.5, 1.75, -1.6], to: [-6.5, 1.7, -1.8], fov: 30, lead: [0, 0.14] } },
    { t: 13.1, name: 'up the stairs', frame: ['girl:top', 'courier:top', 'courier:hips'], az: 164, el: -4, fov: 34, fill: 0.78, track: 2.4, lead: [0, -0.04], key: 70,
      tall: { az: 172, fov: 48, fill: 0.8, frame: ['girl:top', 'courier:top', 'courier:feet'] } },
    { t: 14.8, name: 'the tease', frame: ['girl:top', 'girl:chest'], az: 163, el: -17, fov: 27, fill: 0.7, track: 3, lead: [-0.12, 0.05], key: 60,
      tall: { frame: ['girl:top', 'girl:hips'], fov: 34, fill: 0.7, lead: [0, 0.12] } },
    { t: 17.6, name: 'left behind', frame: ['grandpa:top', 'grandpa:chest'], az: -20, el: 9, fov: 19, fill: 0.74, push: 0.86, orbit: 7, lead: [-0.18, 0.06], key: -75,
      tall: { fov: 28, fill: 0.62, lead: [0, 0.12] } },
    { t: 22.4, name: 'hand back', frame: ['courier:top', 'courier:hips'], az: 168, el: 8, fov: 34, fill: 0.62, track: 3, lead: [-0.2, 0], follow: { who: 'courier', into: [1.2, 3.2] }, key: 60,
      tall: { fov: 50, fill: 0.6, el: -2, lead: [0, 0] } },
  ],
};
