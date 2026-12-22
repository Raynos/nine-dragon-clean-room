// What fits into the first mission's page (README.md beside this file says it in words). Types only: anybody may import them.
import type * as THREE from 'three/webgpu';
import type { SpringCamera } from '../../src/actors/camera';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import type { Anchor, Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import type { RideSpec, Rides } from '../../src/core/rides';
import type { Lamp } from '../../src/look/parts/shape';
import type { CatchGeo } from '../../src/move/catches';
import type { CarHook } from '../../src/move/cars';
import type { Carrier } from '../../src/kit/carry';
import type { FightControls } from '../../src/combat/fighter';
import type { Deck } from '../../src/move/deck';
import type { Place as Look } from '../parts/stage';
import type { Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import type { Beat as Listed, Place, Playing as Runs, Start } from '../../src/one/run';
import type { Part } from '../../src/play/first-hints';
import type { AudioEngine } from '../../src/audio/engine';
import type { Kit } from '../../src/combat/kit';
import type { Action, Input } from '../../src/core/input';

export interface Mark { at: Vec; facing: number }
/** how the gorge goes by his car: so many metres until now, and m/s. Whoever stops the line sets `to`, and it brakes to that */
export interface Drift { gone: number; speed: number; to: number; /** he comes to the line's end when `gone` is this: the last 379 m are the city's own. Not said yet: far off */ end?: number; /** degrees that somebody's landing dips the car, and to which side */ dip?(deg: number, side: number): void }
/** what a place's builder gives */
export interface PlaceParts {
  /** ready-made things in a material of their own, straight into the scene */ things?: THREE.Object3D[];
  look?: Pick<Look, 'shapes' | 'green' | 'cloth' | 'awnings' | 'rock' | 'goods' | 'movers' | 'wet'>;
  ground: { solids: Solid[]; anchors?: Anchor[]; catches?: CatchGeo; rides?: RideSpec[]; hooks?: Readonly<Record<string, CarHook[]>> };
  /** what blocks light, and what gives it */ solids: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }[]; lamps: Lamp[];
  /** how high the wet floor lies whose mirror the light draws */ wet?: number; /** more for the light, by name (src/look/light/one.ts, OneOpts). `{ place: 'car' }`: out in the evening, over the city. Unless that is said, a place has the market's light */ lights?: object; /** where the one bulb hangs */ bulb?: readonly [number, number, number];
  marks: Readonly<Record<string, Mark>>;
  /** the camera stays out of these too */ lens?: Solid[];
  /** where feet find their way (in the market: src/kit/ways.ts, felt again with `look`) */ box: { min: Vec; max: Vec };
  /** things that can look another way: a stall whole or broken */ states?: { show(name: string, how: string): boolean | void };
  tick?(dt: number): void; draw?(dt: number, between: number, game: Game): void;
  /** how the ground sways, for the lens (rad, m) */ sways?(dt: number): { roll: number; pitch: number; lift: number };
}
export type BuildPlace = (drift: Drift) => PlaceParts | Promise<PlaceParts>;

export interface Lens { eye: Vec; look: { yaw: number; pitch: number }; roll?: number; fov: number; near?: number; hero?: boolean }
/** the light of a place: src/look/light/one.ts */
export interface OneLight { dusk(k: number): void; blackout(): void; back(): void; reset(): void }
export interface Extra { tick?(dt: number): void; draw?(dt: number): void; stop(): void; /** from him to the nearest of these who may say something in passing (m) */ nearest?(): number | null }
/** the one game of a place. There is no other */
export interface Game extends Place {
  /** as its mission calls the place */ readonly id: string; readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera;
  readonly hero: Carrier; readonly fight: Fight; readonly cam: SpringCamera; readonly rides: Rides; readonly drift: Drift; readonly light: OneLight;
  /** his buttons, as the fight's tick had them: a beat's own tick runs right after it */ readonly hand: FightControls;
  /** the roof he fights on; null in the market */ readonly deck: Deck | null; readonly marks: Readonly<Record<string, Mark>>;
  /** his body as it is drawn; and hers, one for the film before the duel, the duel and the film after it */ readonly him: Hero; zhen?: Hero; /** the bare sword is in his hand */ armed: boolean; /** his hat whole, or with the gap that she cuts into it */ hat?(whole: boolean): void; /** the line of an open talk that is on the screen, by its id */ readonly line: string | null;
  /** him, put there, with the lens behind him */ put(mark: string | Mark): void;
  /** a talk of story/talks, 'm1/bucket', as a beat of its own */ talk(id: string): Playing;
  /** something happened that somebody has a word about: 'first-on-his-line', 'first-clean-block', 'third-clean-block', 'left-side' (src/talk/mission.ts) */ cue(name: string): void;
  sound(id: string, at?: Vec): void;
  /** a thing of the place in another state: show('stall 4', 'broken'). False: the place has no such thing */ show(name: string, how: string): boolean;
  /** what stays from beat to beat (people in the cabin, a cloth on his sword): called in every tick, and in every picture once his body stands. Whoever puts one in takes it out; the rest go with the place */ readonly extras: Set<Extra>;
  /** a body of one's own for a foe, in place of the plain one: called once, before he is first drawn */ wears(foe: Foe, body: { group: THREE.Object3D; draw(dt: number, him: Vec): void }): void;
}
export interface Playing extends Runs { draw?(dt: number, between: number): void; lens?(dt: number): Lens | null; /** how his body stands in this picture, for a deed the game's rules do not know. Null: as he is */ body?(dt: number): HeroState | null; readonly hands?: 'all' | 'walk' | 'none'; /** the picture is black, with this line on it, or without one */ readonly black?: string | true; /** a press that a film waits for: how far it is done, and how much of its time is left, 0 to 1 */ readonly asks?: { press: Action; done: number; lasts: number } | null; /** something here answers the use key: asked once a tick, the page shows the button */ use?(): { at: Vec; word: string; press(): void } | null; /** a duel: the lens stands beside the two of them */ readonly duel?: true; /** a button that would help now: the page shows it once he has not found it in six seconds, and never twice */ readonly offer?: { press: Action; text: string } | null }
export interface Cue extends Start<Game> { /** the same as `place` */ game: Game }
export type Beat = (c: Cue) => Playing | Promise<Playing>;

/** whom a place's game tells what happens: the page */
export interface Told { readonly line: string | null; talk(id: string): Playing; cue(name: string): void; sound(id: string, at?: Vec): void; level: number; phone: boolean; audio: AudioEngine }
/** what a place that brings its own game gets: the one screen (a scene may be the light's of this page: `screen.scene(id, parts, phone, drift)`, or one of its own), the one input, and whom to tell */
export interface Host { screen: { readonly renderer: THREE.WebGPURenderer; readonly camera: THREE.PerspectiveCamera; scene(id: string, parts: PlaceParts, phone: boolean, drift: Drift): Promise<{ readonly scene: THREE.Scene; readonly light: OneLight }> }; input: Input; told: Told; drift: Drift }
/** what the page itself uses of a place's game. `tick`: one step of the rules, `still` while he may do nothing; `draw`: one picture, `between` of the way from the last tick to the next */
export interface PlayedGame extends Game { readonly kit: Kit; /** he lies there and does not get up by himself */ readonly lost: boolean; tick(p: Playing | null, still: boolean): void; draw(dt: number, between: number, p: Playing | null): void; /** as if nobody had fought here yet */ clean(): void }
/** One mission. Its file is src/one/mN-play.ts or src/one/mN/index.ts and exports it as `mission`; the page finds it there, `?m=N` */
export interface Mission {
  id: string; beats: readonly Listed[]; starts: Readonly<Record<string, Beat>>;
  /** `mark`: where he stands as it opens ('start') */ places: Readonly<Record<string, { build: BuildPlace; mark?: string } | { open(host: Host): Promise<PlayedGame> }>>;
  /** by beat: the scene of story/lines/mN.json that begins there (null: nobody says anything), the street's lines, and which first button hints there are. A beat that is not named leaves the scene as it is, and ends the street */
  scenes?: Readonly<Record<string, string | null>>; streets?: Readonly<Record<string, string | null>>; parts?: Readonly<Record<string, Part>>;
  /** how far the evening is, 0 the last sun and 1 night, by beat. Only a place with the car's light has one */ dusk?: Readonly<Record<string, number>>;
  /** once for each place, before anybody sees it */ opened?(game: Game): Promise<void>;
  /** before a beat is started */ before?(beat: string, fresh: boolean, drift: Drift): void;
  /** what is said in the street when all is over, and where he stands if the page is opened after that */ after?: string; ends?: string;
  /** beats that are not the real ones yet */ plain?: readonly string[];
}
