// A scene, as data: who stands where, who says what, and what the camera, the faces and the place do meanwhile.
// Nothing here is code, so a scene can be written, checked, jumped about in and saved without running it. The shape is the
// proof scene's own (tools/hero/scene-data.ts) with more allowed in it: that scene, spread into one of these, plays as it is.
import type { LineId, SpeakerId } from '../audio/voices/lines';
import type { MusicMood, SfxId } from '../audio/types';
import type { FacePose } from '../hero/anim/face';

export interface P3 { x: number; y: number; z: number }
/** somewhere to stand. `yaw`: the way they face there, forward is (sin, 0, cos) */
export interface Mark extends P3 { yaw?: number }
/** a mark by name, or [x, z] on the scene's floor, or [x, y, z] */
export type Where = string | readonly [number, number] | readonly [number, number, number];

/**
 * A moment: seconds from the start of the scene, or hung on a line. Takes differ in length, so hang what belongs to a line on
 * that line: 'warn' is its start, 'warn+1.2' later in it, 'warn$' its end, 'warn$+0.4' after it, 'warn#3' its third word. (The line's id, or its `cue` name when it has one.)
 */
export type At = number | string;

/** How high each part of a body is, for one 1.75 m tall, as the rig has it standing; and how much room it takes in a frame (m). */
export const PARTS = {
  eyes: { up: 1.67, r: 0.03 }, head: { up: 1.67, r: 0.1 }, top: { up: 1.86, r: 0.02 }, chest: { up: 1.23, r: 0.1 }, hips: { up: 1, r: 0.1 }, feet: { up: 0, r: 0.06 },
} as const;
export type Part = keyof typeof PARTS;
/** Something to look at or to frame: part of an actor ('ling:eyes'), or a place. The player's character is whoever has the role 'courier', and always 'hero' too. */
export type Target = `${string}:${Part}` | readonly [number, number, number];

export interface LineCue {
  id: LineId; at: At; who: string;
  /** this take, not the next in turn */
  take?: number;
  /** what other cues call it; needed when one line is said twice */
  cue?: string;
  /** subtitle pages made by hand: from, to (seconds into the clip) and the words. Left out, the words' own times make them. */
  subs?: readonly (readonly [number, number, string])[];
}
export interface Follow {
  who: string;
  /** seconds into the shot between which the player's own camera gives way to it, or takes over from it */
  from?: readonly [number, number]; into?: readonly [number, number];
}
export interface Shot {
  t: At; name: string;
  /** all of this is in frame, on every screen: the lens backs off until it is */
  frame: readonly Target[];
  /** The lens stands here instead and turns to follow, and has gone to `to` by the end. Nothing backs off then: what must be in frame is up to these and `fov`. */
  from?: readonly [number, number, number]; to?: readonly [number, number, number];
  /** where the lens stands, as a bearing from the subject (degrees; 0 is the scene's +z, 90 its +x), and a height angle */
  az: number; el: number;
  /** vertical field of view, degrees */
  fov: number;
  /** how much of the screen the subject may fill, 0 to 1 */
  fill?: number;
  /** over the shot: the distance's scale at its end, and degrees round the subject */
  push?: number; orbit?: number;
  /** look room: the subject off centre, in half-screens, right and up */
  lead?: readonly [number, number];
  /** how fast the lens follows a moving subject (1/s); 0 locks it off */
  track?: number;
  follow?: Follow;
  /** where the key light stands, in degrees round from the lens (for whoever lights it) */
  key?: number;
  /** what changes on a tall screen */
  tall?: Partial<Omit<Shot, 't' | 'name' | 'tall'>>;
}
/** What the scene changes in the game: a flag, a gate, a quest step. Each happens once ever, whether the scene is watched, skipped, or broken off and seen again. */
export interface EventCue { t: At; do: string; /** one per scene */ id?: string; with?: string | number | boolean }

/**
 * around: people talk near you; you walk and look, and may walk off.   talk: short; look, and leave when you like.
 * framed: the camera and the hero are the scene's; hold to skip.       bark: a line or two over the play.
 */
export type SceneKind = 'around' | 'talk' | 'framed' | 'bark';
type Keys<T> = Readonly<Record<string, readonly ({ t: At } & T)[]>>;

export interface SceneData {
  id: string; title?: string;
  kind: SceneKind;
  /** seconds; left out, half a second after the last thing in it */
  length?: At;
  /** where the scene's own [0, 0, 0] is in the world, and how far it is turned */
  origin?: P3 & { yaw?: number };
  /** m its people may climb from the written height, on whatever stairs the place has */
  climbs?: number;
  /** aboard a ride: the origin is in this car, and goes with it */
  aboard?: { ride: string; car: number };
  marks?: Readonly<Record<string, Mark>>;
  /** Who is in it and where they start. The player's character is in it when the scene moves them (framed only). `speed`: already walking. */
  cast: Readonly<Record<string, { role?: string; as?: SpeakerId; at: Where; facing?: number; speed?: number; /** m */ height?: number }>>;
  lines?: readonly LineCue[];
  moves?: Keys<{ to: Where; speed?: number }>;
  turns?: Keys<{ to: Target | null }>;
  /** the head, and the eyes where they go elsewhere */
  looks?: Keys<{ at: Target | null; eyes?: Target | null }>;
  gestures?: Keys<{ name: string; for?: number }>;
  /** a feeling, held until the next; the mouth's channels are the lines' own */
  faces?: Keys<{ pose: FacePose }>;
  /** framed only */
  shots?: readonly Shot[];
  /** The player keeps the camera and it leans this way, unless they turn it themselves. `pull` 0 to 1, `zoom` degrees narrower. */
  leans?: readonly { t: At; for: number; to: Target; pull?: number; zoom?: number }[];
  /** a number the place knows by name (a light, the rain): goes there over `over` seconds, and back when the scene ends unless `stay` */
  sets?: readonly { t: At; set: string; to: number; over?: number; stay?: boolean }[];
  sounds?: readonly { t: At; sound: SfxId; at?: Target }[];
  /** back to what played before when the scene ends */
  music?: readonly { t: At; mood: MusicMood; intensity?: number }[];
  events?: readonly EventCue[];
  /** all but framed: this far (m) from everyone in it, it is left behind */
  leash?: number;
  /** Broken off by a foe, a ride or a walk away: 'again' plays it another time, 'seen' lets the rest of its events happen. Death is always 'again'. */
  broken?: 'again' | 'seen';
  /** it goes on though foes are near; the hero cannot be hurt in it */
  brave?: boolean;
}
