// What fits into the first mission's page (README.md beside this file says it in words). Types only: anybody may import them.
import type { Wear } from './stage';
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
import type { Offer } from '../../src/kit/room';
import type { Ways } from '../../src/kit/ways';
import type { Updraft } from '../../src/core/place';
import type { FightControls } from '../../src/combat/fighter';
import type { Deck } from '../../src/move/deck';
import type { Place as Look } from '../parts/stage';
import type { Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import type { Beat as Listed, Place, Playing as Runs, Start } from '../../src/one/run';
import type { Part } from '../../src/play/first-hints';
import type { AudioEngine } from '../../src/audio/engine';
import type { Kit } from '../../src/combat/kit';
import type { Ground } from '../../src/zone/grounds';
import type { Action, Input } from '../../src/core/input';

export interface Mark {
  at: Vec; facing: number;
  /** Where a dish sits on a counter. Only the parent mark is walkable. */
  shelf?: { at: Vec; facing: number };
}
/** how the gorge goes by his car: so many metres until now, and m/s. Whoever stops the line sets `to`, and it brakes to that */
export interface Drift { gone: number; speed: number; to: number; /** he comes to the line's end when `gone` is this: the last 379 m are the city's own. Not said yet: far off */ end?: number; /** degrees that somebody's landing dips the car, and to which side */ dip?(deg: number, side: number): void }
/** what a place's builder gives */
export interface PlaceParts {
  /** ready-made things in a material of their own, straight into the scene */ things?: THREE.Object3D[];
  look?: Pick<Look, 'shapes' | 'green' | 'cloth' | 'awnings' | 'rock' | 'goods' | 'movers' | 'wet'>;
  ground: { solids: Solid[]; anchors?: Anchor[]; catches?: CatchGeo; /** air that carries him up */ updrafts?: Updraft[]; rides?: RideSpec[]; hooks?: Readonly<Record<string, CarHook[]>> };
  /** what blocks light, and what gives it */ solids: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }[]; lamps: Lamp[];
  /** how high the wet floor lies whose mirror the light draws */ wet?: number; /** more for the light, by name (src/look/light/one.ts, OneOpts). `{ place: 'car' }`: out in the evening, over the city. Unless that is said, a place has the market's light */ lights?: object; /** where the one bulb hangs */ bulb?: readonly [number, number, number];
  marks: Readonly<Record<string, Mark>>;
  /** the camera stays out of these too */ lens?: Solid[];
  /** under this height he has fallen, even on to a floor: for a pit with no way up. (Where there is no floor the page sees that by itself) */ gone?: number;
  /** where feet find their way (in the market: src/kit/ways.ts, felt again with `look`) */ box: { min: Vec; max: Vec };
  /** things that can look another way: a stall whole or broken */ states?: { show(name: string, how: string): boolean | void };
  tick?(dt: number): void; draw?(dt: number, between: number, game: Game): void;
  /** how the ground sways, for the lens (rad, m) */ sways?(dt: number): { roll: number; pitch: number; lift: number };
}
export type BuildPlace = (drift: Drift) => PlaceParts | Promise<PlaceParts>;

export interface Lens { eye: Vec; look: { yaw: number; pitch: number }; roll?: number; fov: number; near?: number; hero?: boolean }
/** the light of a place: src/look/light/one.ts */
export interface OneLight { dusk(k: number): void; blackout(): void; back(): void; reset(): void; /** a thin cold edge round a body, so that it stands out from the dark. It changes the body's shaders: ask for it when the body is made, never in a fight. Twice does no harm */ readonly edge?: { on(body: THREE.Object3D): void }; /** a film's lens looks: a weak warm light on the faces, from its side */ film?: boolean }
export interface Extra { tick?(dt: number): void; draw?(dt: number): void; stop(): void; /** nobody sees them for a while: they are not drawn, and neither ticked */ sleeps?(yes: boolean): void; /** from him to the nearest of these who may say something in passing (m) */ nearest?(): number | null }
/** what a mission keeps in his save, and says, by its own names. A place with a game of its own gets it as `told.story` */
export interface Story {
  /** he has heard that line of this mission's scene to its end: said('station', 'soup'). Without a line: the whole scene */ said(scene: string, line?: string): boolean;
  /** a choice that no talk makes: one of the `marks` of story/quests/mN.json. The first counts; false: there is one already, or no such mark */ mark(name: string, option: string): boolean;
  /** what he chose in this mission, in a talk or by a mark; null: nothing yet, as after ?at= */ chose(name: string): string | null;
  /** the counter he is given: what it says on that line, and a click on it */ count(line: string): number | null; click(line: string, by?: number): number;
  /** the scene of story/lines/mN.json whose lines may be said now; null: nobody says anything. Mission.scenes says it for whole beats */ enter(scene: string | null): void;
  /** in the free street: people say these as he passes, 'the-odds/street-before', one by one, each once; null: what the place itself has for them to say */ street?(scene: string | null): void;
}
/** the one game of a place. There is no other */
export interface Game extends Place, Story {
  /** True when looking out from the player's own eyes. */
  readonly eyeLevel?: boolean;
  /** One line of a voice at once, with its caption, whoever has the screen: says('m6/kang.late'). It stays as long as the voice takes; what it gives back ends it early, in a beat's `stop` */ says(id: string): () => void;
  /** the caption that is up, by the name of its voice ('m2/station.forty'); null: none */ readonly saying?: string | null;
  /** ground that a beat moves: called once a tick before the world's step, and whether he is on it now. Whoever sets them clears them */ moves: (() => void) | null; aboard: (() => boolean) | null;
  /** The roof that carries his foot spray, released when the ride ends. */
  movingDeck?(deck: Deck | null): void;
  /** where feet find their way; null on a roof that rides. Ground has changed: ways.look(box) */ readonly ways: Ways | null;
  /** as its mission calls the place */ readonly id: string; readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera;
  /** a place that counts in metres of its own: where in the city a point of it lies, for whatever is the city's, like its lamps. Left out: they are the city's metres already */ cityOf?(p: Vec): Vec;
  readonly hero: Carrier; readonly fight: Fight; readonly cam: SpringCamera; readonly rides: Rides; readonly drift: Drift; readonly light: OneLight;
  /** his buttons, as the fight's tick had them: a beat's own tick runs right after it */ readonly hand: FightControls;
  /** the roof he fights on; null in the market */ readonly deck: Deck | null; readonly marks: Readonly<Record<string, Mark>>;
  /** his body as it is drawn; and hers, one for the film before the duel, the duel and the film after it */ readonly him: Hero; zhen?: Hero; /** the bare sword is in his hand */ armed: boolean; /** his hat whole, or with the gap that she cuts into it */ hat?(whole: boolean): void; /** the line of an open talk that is on the screen, by its id */ readonly line: string | null;
  /** him, put there, with the lens behind him */ put(mark: string | Mark): void;
  /** a talk of story/talks, 'm1/bucket', as a beat of its own */ talk(id: string): Playing;
  /** Optional direction over the player's speech, in city metres. The talk releases it on stop. */
  talkPose?: (progress: number) => Pick<HeroState, 'lookAt' | 'gaze' | 'face'> | null;
  /** something happened that somebody has a word about: 'first-on-his-line', 'first-clean-block', 'third-clean-block', 'left-side' (src/talk/mission.ts) */ cue(name: string): void;
  sound(id: string, at?: Vec): void;
  /** a thing of the place in another state: show('stall 4', 'broken'). False: the place has no such thing */ show(name: string, how: string): boolean;
  /** what stays from beat to beat (people in the cabin, a cloth on his sword): called in every tick, and in every picture once his body stands. Whoever puts one in takes it out; the rest go with the place */ readonly extras: Set<Extra>;
  /** bodies for men who come later, made now, between the pictures: readies({ docker: 2 }), by foe.kind.id. Call it in a talk before the fight; enough there already: nothing is done */ readies?(kinds: Readonly<Record<string, number>>): Promise<void>; /** those bodies, out of the scene until their turn */ waiting?(): THREE.Object3D[];
  /** a body of one's own for a foe, in place of the plain one: called once, before he is first drawn */ wears(foe: Foe, body: { group: THREE.Object3D; draw(dt: number, him: Vec): void }): void;
}
export interface Playing extends Runs {
  /** nothing is played: he walks about the open city as he likes (src/zone/open.ts) */ readonly roams?: true;
  /** it is a film (film.ts sets it): nobody dies or loses in it, whatever he does there */ readonly film?: true;
  /** it has the lens, and people go on speaking all the same: a small game, no film */ readonly speaks?: true;
  /** a number that stands in the corner, as it is to be read: 'Kang 212'. Read once a picture, as the next two are */ readonly count?: string | null;
  /** a button, shown at once: `hold` (s) if it is to be held, and `far`, how far that is */ readonly prompt?: (Omit<Offer, 'press'> & { /** 'walk': the keys he walks with */ readonly press: Offer['press'] | 'walk' }) | null;
  /** a deadly fall loses it, on purpose: it has stops of its own, or somebody is on his back. Anywhere else he comes back and goes on */ readonly fallLoses?: true;
  /** the open city takes every death in what is played for losing it. Here a deadly fall is none: he is back where he left the ground, with the same men (zone/stories/beats.ts) */ readonly comesBack?: boolean;
  /** which beat of a mission it is: whoever has lost in one finds it a little kinder the next time (zone/open.ts) */ readonly beat?: string;
  /** whoever loses it in the open city gets up here, and not at the nearest place of any district: from there the one he lost to would not know him again */ readonly rises?: Mark;
  /** his own lens a little otherwise while this is played: so many times as far off, tilted (rad) and raised (m) by so much more */ readonly shot?: { /** keep the controls but clear distant markers while the street is out of reach */ readonly vista?: boolean; /** pitch from under the umbrella, null gives control to the player */ readonly gaze?: number | null; /** glance up towards the hand on the shaft, 0..1 */ readonly grip?: number; readonly boom?: number; readonly tilt?: number; readonly rise?: number; /** and never more than this, whatever the fight asks for: under a low beam */ readonly most?: { readonly boom?: number; readonly tilt?: number; readonly rise?: number } };
  draw?(dt: number, between: number): void; lens?(dt: number): Lens | null; /** how his body stands in this picture, for a deed the game's rules do not know. Null: as he is */ body?(dt: number): HeroState | null; readonly hands?: 'all' | 'walk' | 'none'; /** the picture is black, with this line on it, or without one */ readonly black?: string | true; /** there is nothing after this black: the page offers its two buttons on it */ readonly stays?: true; /** a press that a film waits for: how far it is done, and how much of its time is left, 0 to 1 */ readonly asks?: { press: Action; done: number; lasts: number } | null; /** something here answers the use key: asked once a tick, the page shows the button */ use?(): { at: Vec; word: string; press(): void; /** only says why nothing can be done here: no key before it */ mute?: true } | null; /** a duel: the lens stands beside the two of them */ readonly duel?: true; /** a button that would help now: the page shows it once he has not found it in six seconds, and never twice */ readonly offer?: { press: Action; text: string } | null }
export interface Cue extends Start<Game> { /** the same as `place` */ game: Game }
export type Beat = (c: Cue) => Playing | Promise<Playing>;

/** whom a place's game tells what happens: the page */
export interface Told { readonly story: Story; /** hour of this hero, including any held hour */ hour?(): number; /** days since the first midnight on the shared clock */ cityDate?(): number; /** as Game.says */ says?(id: string): () => void; readonly line: string | null; /** as Game.saying */ readonly saying?: string | null; talk(id: string): Playing; cue(name: string): void; sound(id: string, at?: Vec): void; level: number; phone: boolean; audio: AudioEngine; /** has he finished that mission? */ done?(mission: string): boolean; /** where he stood in the city when he was last saved there: it opens there first (src/zone/city/open.ts) */ stood?(): Vec | null; /** the name of the spot he travels to, '<district>/<name>': it opens there and nowhere else */ comes?(): string | null }
/** what a place that brings its own game gets: the one screen (a scene may be the light's of this page: `screen.scene(id, parts, phone, drift)`, or one of its own), the one input, and whom to tell */
export interface Host { screen: { readonly renderer: THREE.WebGPURenderer; readonly camera: THREE.PerspectiveCamera; /** the scanned surfaces, the dirt and the rooms behind the panes: loaded already */ readonly wear: Wear; scene(id: string, parts: PlaceParts, phone: boolean, drift: Drift): Promise<{ readonly scene: THREE.Scene; readonly light: OneLight }> }; input: Input; told: Told; drift: Drift }
/** what the page itself uses of a place's game. `tick`: one step of the rules, `still` while he may do nothing; `draw`: one picture, `between` of the way from the last tick to the next */
/** what the page puts into a place's own game if it has none: his choices and the counter, no moving ground, nowhere for feet to find a way */
type Given = keyof Story | 'says' | 'moves' | 'aboard' | 'ways';
export interface PlayedGame extends Omit<Game, Given>, Partial<Pick<Game, Given>> { readonly kit: Kit; /** he lies there and does not get up by himself */ readonly lost: boolean; /** the last picture was a film's, and not his own lens's. Left out: it was if the beat has a lens */ readonly filmed?: boolean; /** may he take to the air now? */ mayFly?(p: Playing | null, still: boolean): boolean; tick(p: Playing | null, still: boolean): void; draw(dt: number, between: number, p: Playing | null): void; /** as if nobody had fought here yet */ clean(): void }
export interface Free {
  /** one of the mission's places; with `open` only its name */ place: string; /** where he comes in, and gets up again after a defeat */ mark: Mark; ground: Ground;
  /** src/zone/places/city.ts exports it as `free` */ open?(host: Host): Promise<PlayedGame>;
  /** once, before he sees it */ opens?(game: Game): Promise<void>; /** what its people say in passing: a scene of the script, `m1/street-after` */ street?: string; /** whose sounds and music it has (src/one/sound.ts), if not those of the mission it comes with. Then that mission's street lines are not said there either */ sounds?: { mission: string; place: string };
  /** beaten there: where he gets up, if not at `mark` */ rise?(at: Vec): Mark; /** where he stands when he has travelled to that spot of it (Base.goes) */ spot?(name: string): Mark | null;
  /** the big city: the ground of the district he is in, which then plays as a place of its own (Open.enters). Null: none. Asked once a tick */ where?(at: Vec): Ground | null;
  /** and the grounds of those that have something near him, whichever he is in */ beside?(at: Vec): readonly Ground[];
}
/** Where a mission begins and ends in the open city. It stands in a file of its own beside the mission, `zone.ts` or `mN-zone.ts`, so that the street knows its door without loading it (missions.ts, ZONES) */
export interface ZoneOf { /** a named spot of that place, and the word on the button */ begins: { place: string; at: string; word: string }; /** where he stands when it is over: no end screen then */ ends?: { place: string; spot: string } }
/** One mission. Its file is src/one/mN-play.ts or src/one/mN/index.ts and exports it as `mission`; the page finds it there, `?m=N` */
export interface Mission {
  id: string; beats: readonly Listed[]; starts: Readonly<Record<string, Beat>>;
  /** `mark`: where he stands as it opens ('start') */ places: Readonly<Record<string, { build: BuildPlace; mark?: string } | { open(host: Host): Promise<PlayedGame> }>>;
  /** by beat: the scene of story/lines/mN.json that begins there (null: nobody says anything), the street's lines, and which first button hints there are. A beat that is not named leaves the scene as it is, and ends the street */
  scenes?: Readonly<Record<string, string | null>>; streets?: Readonly<Record<string, string | null>>; parts?: Readonly<Record<string, Part>>;
  /** how far the evening is, 0 the last sun and 1 night, by beat. Only a place with the car's light has one */ dusk?: Readonly<Record<string, number>>;
  /** once for each place, before anybody sees it */ opened?(game: Game): Promise<void>;
  /** before a beat is started. What it gives back is waited for behind the loading picture, if there is one: bodies for a fight that he comes into straight away */ before?(beat: string, fresh: boolean, drift: Drift): Promise<void> | undefined | void;
  /** what is said in the street when all is over, and where he stands if the page is opened after that */ after?: string; ends?: string; /** and what is otherwise there then than when the place was built: a door that he opened */ ended?(game: Game): void;
  /** by beat: the scene whose `retry` line is said each time it begins again */ retry?: Readonly<Record<string, string>>;
  /** the beats in which he has his sword in his hand; in all others it is on his back. Left out: as the beats say */ armed?: readonly string[];
  /** beats that are not the real ones yet */ plain?: readonly string[];
}
