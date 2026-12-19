// What a place built by hand hands over (places/<district>/layout.ts exports one as `place`). The game, the look, the
// street's people and the way-finder all read this and nothing else about it.
import type { Build, P3 } from './build';
import type { Under } from './light';

/** A road by its centre line. Where two roads come within 4 m of each other, or a road's end within 8 m, they join. */
export interface Road { readonly id: string; readonly name: string; readonly path: readonly P3[]; readonly wide: number }
/** Open ground by its outline (x, z), at one height: roads that touch it join through it. */
export interface Court { readonly id: string; readonly name: string; readonly y: number; readonly poly: readonly (readonly [x: number, z: number])[] }

export interface PlaceDef {
  /** the District's id, as docs/v2/city-plan.json has it */
  readonly id: string;
  readonly name: string;
  readonly zh: string;
  /** its corners: whoever stands in it is in this District */
  readonly box: { readonly min: P3; readonly max: P3 };
  readonly build: () => Build;
  /** where a test or a picture starts */
  readonly spawn: { readonly at: P3; /** degrees, 0 north, 90 east */ readonly yaw: number };
  /** where each part of the story stands, by the role names of quests/places.ts: on the floor, with room to stand */
  readonly spots: Readonly<Record<string, P3>>;
  /** roofs and decks over a fight, by the role of its ground: where a shooter stands, 3 to 8 m up, in plain sight */
  readonly perches?: Readonly<Record<string, readonly P3[]>>;
  /** where a cutscene is played, by the scene: the foot of its stairs, and the bearing they go up on (degrees, 0 north, 90 east) */
  readonly stages?: Readonly<Record<string, { readonly foot: P3; readonly up: number }>>;
  /** a place in the dark: how far its daylight is down, and its lamps up (places/light.ts) */
  readonly under?: Under;
  readonly roads: readonly Road[];
  readonly courts: readonly Court[];
}
