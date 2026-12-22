// What fits into the first mission's page (README.md beside this file says it in words). Types only: anybody may import them.
import type * as THREE from 'three/webgpu';
import type { SpringCamera } from '../../src/actors/camera';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import type { Action } from '../../src/core/input';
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
import type { Place, Playing as Runs, Start } from '../../src/one/run';

export interface Mark { at: Vec; facing: number }
/** how the gorge goes by his car: so many metres until now, and m/s. Whoever stops the line sets `to`, and it brakes to that */
export interface Drift { gone: number; speed: number; to: number; /** where the far car is drawn now, along the line (m); the page says it */ far?: number }
/** what a place's builder gives */
export interface PlaceParts {
  /** ready-made things in a material of their own, straight into the scene */ things?: THREE.Object3D[];
  look?: Pick<Look, 'shapes' | 'green' | 'cloth' | 'awnings' | 'rock' | 'goods' | 'movers' | 'wet'>;
  ground: { solids: Solid[]; anchors?: Anchor[]; catches?: CatchGeo; rides?: RideSpec[]; hooks?: Readonly<Record<string, CarHook[]>> };
  /** what blocks light, and what gives it */ solids: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }[]; lamps: Lamp[];
  /** how high the wet floor lies whose mirror the light draws */ wet?: number; /** where the one bulb hangs */ bulb?: readonly [number, number, number];
  marks: Readonly<Record<string, Mark>>;
  /** the camera stays out of these too */ lens?: Solid[];
  /** where feet find their way (in the market: src/kit/ways.ts, felt again with `look`) */ box: { min: Vec; max: Vec };
  tick?(dt: number): void; draw?(dt: number, light: OneLight): void;
}
export type BuildPlace = (drift: Drift) => PlaceParts | Promise<PlaceParts>;

export interface Lens { eye: Vec; look: { yaw: number; pitch: number }; roll?: number; fov: number; near?: number; hero?: boolean }
/** the light of a place: src/look/light/one.ts */
export interface OneLight { dusk(k: number): void; blackout(): void; back(): void; reset(): void }
/** the one game of a place. There is no other */
export interface Game extends Place {
  readonly id: 'car' | 'market'; readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera;
  readonly hero: Carrier; readonly fight: Fight; readonly cam: SpringCamera; readonly rides: Rides; readonly drift: Drift; readonly light: OneLight;
  /** his buttons, as the fight's tick had them: a beat's own tick runs right after it */ readonly hand: FightControls;
  /** the roof he fights on; null in the market */ readonly deck: Deck | null; readonly marks: Readonly<Record<string, Mark>>;
  /** his body as it is drawn; and hers, one for the film before the duel, the duel and the film after it */ readonly him: Hero; zhen?: Hero;
  /** him, put there, with the lens behind him */ put(mark: string | Mark): void;
  /** a talk of story/talks, 'm1/bucket', as a beat of its own */ talk(id: string): Playing;
  /** something happened that somebody has a word about: 'first-on-his-line', 'first-clean-block', 'third-clean-block', 'left-side' (src/talk/mission.ts) */ cue(name: string): void;
  sound(id: string, at?: Vec): void;
  /** a body of one's own for a foe, in place of the plain one: called once, before he is first drawn */ wears(foe: Foe, body: { group: THREE.Object3D; draw(dt: number, him: Vec): void }): void;
}
export interface Playing extends Runs { draw?(dt: number, between: number): void; lens?(dt: number): Lens | null; readonly hands?: 'all' | 'walk' | 'none'; /** a press that a film waits for: how far it is done, and how much of its time is left, 0 to 1 */ readonly asks?: { press: Action; done: number; lasts: number } | null; /** something here answers the use key: asked once a tick, the page shows the button */ use?(): { at: Vec; word: string; press(): void } | null; /** a duel: the lens stands beside the two of them */ readonly duel?: true; /** a button that would help now: the page shows it once he has not found it in six seconds, and never twice */ readonly offer?: { press: Action; text: string } | null }
export interface Cue extends Start<Game> { /** the same as `place` */ game: Game }
export type Beat = (c: Cue) => Playing | Promise<Playing>;
