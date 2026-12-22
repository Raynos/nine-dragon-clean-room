// A scene, as data: who stands where, who says what, and what the camera, the faces and the place do meanwhile.
// Nothing here is code, so a scene can be written, checked, jumped about in and saved without running it. The shape is the
// proof scene's own (tools/hero/scene-data.ts) with more allowed in it: that scene, spread into one of these, plays as it is.
import type { FacePose } from '../hero/anim/face';
import type { Ask } from '../play/ask';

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

/** A part of a body: how high it is, for one 1.75 m tall, as the rig has it standing; how far in front and to the left of the middle; and how much room it takes in a frame (m). */
export interface PartAt { up: number; r: number; fwd?: number; left?: number }
const BODY = {
  eyes: { up: 1.67, r: 0.03 }, head: { up: 1.67, r: 0.1 }, top: { up: 1.86, r: 0.02 }, chest: { up: 1.23, r: 0.1 }, hips: { up: 1, r: 0.1 }, feet: { up: 0, r: 0.06 },
  // where a hand takes hold of somebody, or rests on its own
  collar: { up: 1.47, r: 0.04, fwd: -0.09 }, throat: { up: 1.52, r: 0.04, fwd: 0.07 }, heart: { up: 1.3, r: 0.04, fwd: 0.13 }, belt: { up: 1.02, r: 0.06, fwd: 0.13 },
  back: { up: 1.08, r: 0.05, fwd: -0.17 }, brow: { up: 1.76, r: 0.05, fwd: 0.13 }, hilt: { up: 1.02, r: 0.05, fwd: 0.16, left: 0.2 },
  // where the hands themselves are now
  handR: { up: 0.84, r: 0.05, fwd: 0.04, left: -0.25 }, handL: { up: 0.84, r: 0.05, fwd: 0.04, left: 0.25 },
} satisfies Record<string, PartAt>;
export type Part = keyof typeof BODY;
export const PARTS: Readonly<Record<Part, PartAt>> = BODY;
/** Something to look at or to frame: part of an actor ('ling:eyes'), or a place. The player's character is whoever has the role 'courier', and always 'hero' too. */
export type Target = `${string}:${Part}` | readonly [number, number, number];

export interface LineCue {
  id: string; at: At; who: string;
  /** the words, when no script has them (script.ts): eight at most, in English. `sub`: what is written under words in Chinese */
  say?: string; sub?: string;
  /** this take, not the next in turn */
  take?: number;
  /** what other cues call it; needed when one line is said twice */
  cue?: string;
  /** subtitle pages made by hand: from, to (seconds into the clip) and the words. Left out, the words' own times make them. */
  subs?: readonly (readonly [number, number, string])[];
}

/** Where a hand is put: a part of somebody, a place, or [left, up, forward] of the one whose hand it is (m). */
export type Grip = Target | { by: readonly [number, number, number] };
/**
 * How a body holds itself, whatever its legs do. Each part of it stays as it was last told until it is told again, and gets
 * there over `over` seconds. ease: from rest to rest. fall: slow, then faster, as things tip over. snap: at once, then settling.
 */
export interface Stance {
  /** tipped over about its feet: degrees, and the way it goes (a bearing: 0 is the scene's +z, 90 its +x) */
  lean?: readonly [number, number];
  /** m the hips are lower */
  crouch?: number;
  /** degrees bent forward from the hips; and the chest turned to the left of them */
  bend?: number; twist?: number;
  /** the hands. null lets go */
  right?: Grip | null; left?: Grip | null;
  /** the feet, off their own stand. null puts them back */
  footR?: Grip | null; footL?: Grip | null;
  /** 0 an open hand, 1 a fist */
  fistR?: number; fistL?: number;
  over?: number; how?: 'ease' | 'fall' | 'snap';
}
/**
 * Off the ground. drop: falls from where they are to `to`, as fast as things fall. leap: thrown, there in `for` seconds.
 * haul: along a line to `hook`, in `for` seconds. reel: down on a line to `hook` that pays out and brakes, there in `for` seconds. hang: from a hand, a line or a lip, and stays there.
 * cut: there at once, on the ground: only as the picture cuts, so that nobody sees it.
 */
export interface Flight { to: Where; how: 'drop' | 'leap' | 'haul' | 'reel' | 'hang' | 'cut'; for?: number; hook?: Target }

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
  /** degrees the picture is tilted, and by its end */
  roll?: number; rollTo?: number;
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
/**
 * A press the scene waits for. It must end on a cut: the press is that cut. Nobody presses: the cut comes by itself when `wait`
 * is over, and the scene is the same from there. (One that Tao refuses cuts nothing: the button lights, is heard, and goes out.)
 */
export interface Press extends Ask {
  t: At;
  /** how long the button is lit (s). Longer than the press itself takes, with time to see it */
  wait: number;
  /** The game remembers whether he pressed: `choice` is '<quest>.<choice>', and one of the two is kept, once ever. A skip stops here and asks him. */
  keeps?: { choice: string; pressed: string; left: string };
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
  /** or on a floor that moves by itself, such as a section of a falling house (World.decks) */
  deck?: string;
  marks?: Readonly<Record<string, Mark>>;
  /** Who is in it and where they start. The player's character is in it when the scene moves them (framed only). `speed`: already walking. */
  cast: Readonly<Record<string, { role?: string; as?: string; at: Where; facing?: number; speed?: number; /** m */ height?: number }>>;
  lines?: readonly LineCue[];
  moves?: Keys<{ to: Where; speed?: number }>;
  /** (a flight and a walk of one body never overlap) */
  flights?: Keys<Flight>;
  stances?: Keys<Stance>;
  /** a sword clip (hero/anim/blows.ts), and how long its three parts take here (s) */
  blows?: Keys<{ clip: string; parts?: readonly [number, number, number] }>;
  turns?: Keys<{ to: Target | null; /** s */ over?: number }>;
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
  sounds?: readonly { t: At; sound: string; at?: Target }[];
  /** back to what played before when the scene ends */
  music?: readonly { t: At; mood: string; intensity?: number }[];
  /** from here on, for so many seconds of the scene, its time goes at `to` times its pace. No line may be spoken in it */
  slow?: readonly { t: At; for: number; to: number }[];
  /** the lens is shaken, 0 to 1 */
  shakes?: readonly { t: At; power: number; for: number }[];
  /** big, across the picture: a boss's name, the name of the game */
  titles?: readonly { t: At; for: number; han?: string; name: string; note?: string; /** large, in the middle of the picture: the name of the game */ middle?: boolean }[];
  /** no picture at all */
  blacks?: readonly { t: At; for: number; in?: number; out?: number }[];
  presses?: readonly Press[];
  /** from here on the hero is the player's again, though the lens is not yet (framed only) */
  live?: At;
  events?: readonly EventCue[];
  /** all but framed: this far (m) from everyone in it, it is left behind */
  leash?: number;
  /** Broken off by a foe, a ride or a walk away: 'again' plays it another time, 'seen' lets the rest of its events happen. Death is always 'again'. */
  broken?: 'again' | 'seen';
  /**
   * The scene has the hero's body outright and puts it where it says, in the air too. It may begin whatever he is doing: on
   * the hook, falling, on a wall. A mark called `here` is then wherever he is as it begins, if that is within `near` m of
   * where the scene has it. Without `holds` he must stand on the ground, and is walked by his own controller.
   */
  holds?: { near?: number };
  /** it goes on though foes are near; the hero cannot be hurt in it */
  brave?: boolean;
}
