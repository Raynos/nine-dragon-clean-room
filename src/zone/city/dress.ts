// Puts the districts' looks into the city when he comes near them and takes them out behind him (district.ts). They are lit as in the
// missions, by the kits' own light (src/look/light/air.ts): each of their materials carries it, so the plain city beyond keeps its own
// (pages/city/day.ts). Sky, haze and the picture's film are the city's for both.
//
// Cost: the draws of a mission's place for each district that is in. One comes in at a time, the nearest before the lens first, a shape in each frame. The painted sheets
// (awnings, cloth, leaves, goods, rock, papers) and their materials are made once, for all districts.
//
// It holds the districts that stand, and what the worker has drawn of the next ones and of the one he was in before. All else is given back (`tends`), and of those that stand the page's own copy: 500 MB.
//
// Each district stands there whole at first. A worker then puts its tiles in order, and one after the other they get thinner with the distance
// (src/look/far/cells.ts): a square of 827,000 triangles is 239,000 from 60 m off. `over.on.value = 0` shows it without.
import * as THREE from 'three/webgpu';
import type { Source } from '../../look/light/light';
import { shines } from '../../look/light/wet-shine';
import { lights } from 'three/tsl';
import type { Wear } from '../../../pages/one/stage';
import type { Mover } from '../../../pages/parts/stage';
import type { Vec } from '../../core/hook';
import type { BoxCol, Veil } from '../../core/physics';
import { roomOf } from './cut';
import type { Solid } from '../../core/place';
import { did } from '../../core/works';
import { SharedMeshes } from '../../draw/shared';
import { Uploaded, empties } from '../../draw/uploaded';
import { tilesOf } from '../../draw/tiles';
import { goodsMaterial, goodsSheets } from '../../look/green/goods';
import { rockMaterial, rockSheets } from '../../look/green/cliff';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../../look/green/leaf-material';
import { CanvasLoad } from '../../look/green/canvas-load';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../look/parts/boards';
import { paneMaterial, paneMesh } from '../../look/parts/panes';
import { wearsLight, type Forms } from '../../look/catalogue/forms';
import { placed } from './placed';
import { atOnce, between, seen as plays, Slowly, turn as share } from '../../core/breath';
import { bounded } from '../../draw/bounds';
import { dearest, ordered, rest, whole, wholeCopy } from '../../look/far/cells';
import { HandOver, range, thinning, type Many, type Ordered } from '../../look/far/hand-over';
import { MANY } from '../../look/kit/blocks';
import { NEAR as SMALL } from '../rooms/open/near';
import { once } from '../../look/one-text';
import { CityAir } from '../../look/light/air';
import type { Turned } from '../../look/light/boxes';
import { scanMaterial, weather, type Weather } from '../../look/scans/material';
import { fitsRain, rainCopy } from '../../look/scans/runs';
import type { District } from '../../look/light/power';
import { circuitAt, connect } from './streets';
import { candleLamps, candles, type Candles } from '../../look/things/candles';
import { Beside } from './beside';
import { SKYLINE, skylineCard, skylineOf } from './skyline';
import { CARDS, FAR, FENCE, NEAR, FIRST, away, codeOf, forgetsLook, hidden, looksNow, looksOf, seen, whose, type Asked, type Card, type Looks, type Way } from './district';
import { gatesOf } from './gates';
import { TILE, cutIn, drawnNow, forgetsShapes, hasShapes, shapesOf } from './shapes';
import { Loose, forgets, undresses } from './forgets';
import { Blocks } from './blocks';
import { hallAt, Held, onFoot, reach, weighs, type Near } from './held-back';
import { arrow, Needs, needs, off } from './reach';
import { FilesAhead } from './files-ahead';
import { Again, didNotCome } from './again';
import { Entering, bodiesFor } from './entering';
import { Facades } from '../../look/towers/facades';
import { inTurns, type ShadeInTurns } from '../../draw/shade-turns';
import { showIn } from '../neighbourhood/dragon-gate/show';
import { reachesMap, Stale } from './stale';
import { lidsFor, type Lid } from './lid';
import { talkShown } from '../../game/talk-view';
import { Indoors, SPARE } from './indoors';
import { groundWater } from '../../look/near/wet';
import { KEY, FADES, KeyLight } from './key-light';
import { Lent } from './lent';
import type { Ground } from '../grounds';
import type { Extra, Game } from '../../../pages/one/types';

/** a tile that waits for its order: how it is then put in its place, and what draws a part of it from then on */
interface Tile { /** for whoever has to look for it */ name: string; geometry: THREE.BufferGeometry; many?: Many; puts(o: Ordered): (start: number, count: number) => void; /** of which lot of its district's walls it is */ lot?: object; /** until then: a floor hides it, or not (lid.ts) */ hides?(yes: boolean): void }
/** a tile that is not in order yet, and is drawn whole */
interface Waits { q: In; tile: Tile; low: number[]; high: number[]; triangles: number; /** a floor hides it (lid.ts) */ out?: boolean }
/** things of the catalogue in one mesh, which wears its light forms from far off (look/catalogue/forms.ts) */
interface Lot { mesh: THREE.Mesh; forms: Forms; light: boolean; low: number[]; high: number[]; /** where it stood when that was worked out */ at: THREE.Matrix4 | null }
interface Thin { order: Ordered; low: number[]; high: number[]; /** m from the eye, as the lens sees it, and no more than that (`measures`) */ d?: number; /** what of its list is drawn from there */ stretch?: readonly [number, number]; /** a floor hides it (lid.ts) */ out?: boolean; part(start: number, count: number): void }
/** a mesh of its own that never moves, as large as this (`userData.still`: a district's own things say so themselves) */ interface Lone { mesh: THREE.Mesh; low: number[]; high: number[]; /** a floor hides it (lid.ts) */ out: boolean; /** what is drawn of it otherwise, while only a hint of it is */ all: { start: number; count: number } | null }
interface Relisting { /** somebody has come or gone meanwhile */ again: boolean; /** and it was listed at once, behind a cover */ old: boolean }
/** m: he goes so far until a district's tiles and lots are asked anew how far they are */ const AHEAD = .5;
interface In { /** from where that was, with which lens, and how many tiles it had */ asked?: { eye: THREE.Vector3; lens: number; on: number; tiles: number }; lones: Lone[]; /** its walls that are not in order yet */ whole: Waits[]; /** pictures it has been drawn in since it came: at first all of it is, so that nothing is made ready only when he turns */ pictures: number; /** the streets that its lamps hang on (streets.ts) */ streets?: District; /** burning while its power is gone */ candles?: Candles; /** the place of its first lamp among all of them; -1 until it is lit */ first: number; /** its lamps are still to be listed: it doesn't show itself before, or it would stand there dark */ dark?: boolean; /** its lamps and candles in the city's metres, each on its street's circuit */ lights?: Source[]; /** its tiles in order, more and more of them */ thin: Thin[]; lots: Lot[]; card: Card; looks: Looks; group: THREE.Group; body: { /** in pieces (core/breath.ts) */ removing(): Generator<undefined, void> } | null; /** what is this district's alone, and goes with it */ own: { dispose(): void }[]; /** what moves by itself, to where it is after so many seconds */ moves: ((s: number) => void)[]; /** its people, once there is a game */ lives?: Extra | 'comes'; /** its nets are the hero's too */ nets?: true; /** does the lens see it (Card.unseen)? Its people rest when not */ seen: boolean; awake: boolean; /** pictures that it is still drawn in whole, seen or not: so its shaders are there before he sees it */ fresh: number; /** and what is culled again after these */ culled: THREE.Object3D[]; /** he came near on foot: what of it isn't in the picture yet (entering.ts) */ entering: Entering | null; facades?: Facades; /** the city without what it stands over, made ready while it enters */ cover?: Slowly<() => void> }
/** corners of a lot of walls, on a phone: about 2 MB of them, and 6 of the lists that say what to draw of it */
const LOT = 90_000;
/** m: nothing of a district is drawn finer on a phone than it is from here on a computer: nowhere more than 14 mm beside where it is, and what is thinner than that comes only when he is near (`lighter`). Round the first square that is half
 *  of all that its eight districts have on the chip, 109 MB instead of 219, and 967,000 triangles instead of 1,400,000 (reckoned in node, 25 December 2026) */
export const COARSE = 24;
/** walls in lots of so many corners. What is larger is one by itself */
export function lotsOfWalls<T extends { part: THREE.BufferGeometry }>(all: readonly T[], most: number): T[][] {
  const out: T[][] = []; let n = 0; for (const t of all) { const k = t.part.attributes.position!.count; if (!out.length || n + k > most) { out.push([]); n = 0; } out.at(-1)!.push(t); n += k; } return out;
}
export interface City { renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; /** what stands in the light's way in the whole city */ stands: readonly Turned[]; /** is it there now? A house with rooms in it is there whole or in pieces (cut.ts) */ there(b: Turned): boolean; /** the hour, 0 to 24 */ clock: number; wear: Wear; phone: boolean; /** something else large is still being unpacked: on a phone no further district comes in until it is there. Left out: nothing is */ late?(): boolean; done: NonNullable<Asked['done']>; /** nothing is seen yet: whatever comes in now would only keep the cover closed (it waits for every shader that is asked for) */ covered(): boolean; /** these boxes of the city are drawn, or not */ hides(card: Card, yes: boolean): void; /** the same made ready cell by cell; what it gives back shows it, in one picture */ hiding(card: Card, yes: boolean): Generator<undefined, () => void>; /** what was made ready for that and isn't shown goes */ unready(card: Card): void; /** solid things, and the way to take them out again */ solid(boxes: Solid[]): { removing(): Generator<undefined, void> }; /** and what only the lens keeps out of */ veils(boxes: Veil[]): { dispose(): void }; /** none while the city opens */ game(): Game | null; /** a number that changes when cells of the city come or go */ cells(): number }

const GATES = 'gates', gatesCard = (ways: readonly Way[]): Card => { const of = (f: (...n: number[]) => number, k: 'x' | 'y' | 'z'): number => f(...ways.map((w) => w.at[k])); return { id: GATES, number: 0, name: '', spots: {}, box: { min: { x: of(Math.min, 'x'), y: of(Math.min, 'y'), z: of(Math.min, 'z') }, max: { x: of(Math.max, 'x'), y: of(Math.max, 'y'), z: of(Math.max, 'z') } } }; };

const /** m: on a phone he stands where he was to be put */ PUT = 10, /** so much longer is the list of a tile in order; where that isn't enough a second set takes the rest */ LONGER = 2.6, /** m past FAR in which what is drawn already stays, so that nothing is drawn over and over for somebody who walks to and fro */ STAYS = 30, FRESH = 3, WHOLE = 30, /** s. (With 5, and one district after the other, up to nine still stood past FAR as he flew, all of them drawn: 62 FPS instead of 72) */ WAITS = 1, /** m: so much further off it counts when all of it lies behind the lens */ BEHIND = 40;
/** m: how far off a tile counts while the sun's shadow is drawn. What is left out there is small, and its shadow with it. (Drawn as finely as the picture, one shadow in the Night Market had three times the triangles of the picture itself, 24 December 2026) */ const inShade = (d: number): number => Math.max(25, d * 2);
/** the next turn of the page: a picture may come between */ const turn = (): Promise<void> => new Promise((r) => { setTimeout(r, 16); });
/** the darkest that anything in the city looks: slate blue, where a white wall under a lamp gives back about 1 (CityLight.shade) */ const SHADE = [.09, .108, .138] as const;
interface Space { vertices: number; indices: number }
/** The first ordered tile has already left the waiting list. Include
 *  that piece once. Never widen otherwise 16-bit indices or reserve
 *  more than one extra lot at the first touch of a large district. */
export function orderedWallRoom(later: Space, now: Space & { raw: number }): Space {
  const estimate = Math.ceil(later.indices * LONGER);
  const old = { vertices: Math.max(now.vertices, later.vertices), indices: Math.max(now.indices, estimate) };
  const vertices = now.vertices + later.vertices;
  const indices = Math.min(now.indices + estimate, Math.max(now.indices, Math.ceil((now.raw + later.indices) * LONGER)));
  if (indices < now.indices + later.indices || (old.vertices <= 65_535 && vertices > 65_535) ||
      vertices - old.vertices > LOT || indices - old.indices > LOT * LONGER) return old;
  return { vertices, indices };
}

/** (what still breaks is written anew then, all of it: it keeps its full forms) */
const lotsOf = (things: readonly THREE.Object3D[]): Lot[] => { const all: Lot[] = []; for (const t of things) t.traverse((o) => { const mesh = o as THREE.Mesh & { isInstancedMesh?: boolean }, forms = mesh.isMesh && !mesh.isInstancedMesh ? mesh.geometry.userData.forms as Forms | undefined : undefined; if (forms && mesh.geometry.boundingBox && !mesh.geometry.userData.changes) all.push({ mesh, forms, light: false, low: [], high: [], at: null }); }); return all; };
/** Is it somebody or something that has come in, and is lit as such (light.ts, FOLK)? What has its light already belongs to a district. Its floors and walls pass here too as they come in: until 25 December 2026 they
 *  were taken for people, and with the light that people got then The Well's wet paving turned pale, or not, by whether its shader was made before or after */
export const comesIn = (o: THREE.Object3D, m: THREE.Material): boolean => !!(o as THREE.SkinnedMesh).isSkinnedMesh || !(m as THREE.Material & { lightsNode?: unknown }).lightsNode;

/** The district sun shades the walking surface. Only the background uses the plain city's shadow map. */
export function districtShade(feet: Vec, active: Iterable<{ card: Pick<Card, 'number' | 'box'> } | string>, game: Pick<Game, 'moves' | 'aboard'> | null): boolean {
  // Cars and passengers keep the district lamps outside its bounds (greets).
  // Some missions also set aboard to suspend a boundary check on foot.
  if (game?.moves && game.aboard?.()) return true;
  for (const q of active) if (typeof q !== 'string' && q.card.number > 0 && away(feet, q.card.box) === 0) return true;
  return false;
}

/** Drawing.draw submits the city before town.draw poses the next crowd. Hold a
 * posed matrix until submission. No pose since the last submit means no hand. */
export function followMover(v: Mover, set: (matrix: THREE.Matrix4) => void, own: { dispose(): void }[]): (t: number) => void {
  const to = new THREE.Matrix4();
  if (!v.follow) return (t) => { v.at(t, to); set(to); };
  let posed = false;
  const stop = v.follow(m => { to.copy(m); posed = true; });
  own.push({ dispose: stop });
  return (t) => {
    if (!posed) v.at(t, to);
    set(to); posed = false;
  };
}

export class Dress {
  readonly air: CityAir; private readonly now: Weather; private readonly holds = new THREE.Scene(); private readonly own: THREE.Node; readonly all = new Map<string, In | 'comes' | 'broken'>(); private readonly skin: THREE.Material; private busy = false; private seconds = 0; /** ms on this thread that each took to come in */ readonly took: Record<string, number> = {};
  private readonly cards: readonly Card[]; /** where the eye is, for all that gets thinner */ readonly over = new HandOver(); private readonly tiles: Waits[] = []; private orders = false; /** the floors that hide something, and those of them that are there now */ private readonly lidsOf: { id: string; lid: Lid }[]; private lids: Lid[] = []; private ended = false;
  constructor(private readonly city: City, /** closed (edge.ts) */ private readonly ways: readonly Way[] = [], cards: readonly Card[] = CARDS) {
    this.sent = new Uploaded(city.renderer); this.cards = [...cards, ...(ways.length ? [gatesCard(ways)] : []), ...(cards === CARDS ? [skylineCard] : [])]; this.lidsOf = lidsFor(cards, city.phone);
    // (its lights stand in a scene of their own that nobody draws: in the city's they would light the plain city as well)
    this.air = new CityAir(city.renderer, this.holds, { solids: city.stands.filter(city.there), lamps: [], clock: city.clock, phone: city.phone, middle: 250, without: new Set(['haze', 'rain', 'mirror']) }); this.air.adapts = false; (this.air.light.shade.value as THREE.Color).setRGB(...SHADE);
    this.now = Object.assign(weather(), this.air.weather()); this.own = lights([this.air.light, this.air.hours.sun]) as unknown as THREE.Node; this.skin = this.lit(thinning(scanMaterial(city.wear.scans, city.wear.dirt, this.now), this.over));
  }
  /** made when the first district needs it, and kept */
  private readonly made = new Map<string, Promise<THREE.Material>>(); private readonly blown: Leaves[] = [];
  private load?: CanvasLoad;
  private awnings(): Promise<THREE.Material> {
    return this.thins('awnings', async () => {
      const sheets = await awningSheets();
      this.load = new CanvasLoad();
      return this.wind(awningMaterial(sheets, { load: this.load, wet: groundWater.rain }));
    });
  }
  private readonly toe = new THREE.Vector3();
  private press(dt: number): void {
    // Before the first canvas is hung there is nothing for the boots to press.
    if (!this.load) return;
    const game = this.city.game(), h = game?.hero, rig = game?.him;
    const feet = h?.grounded && rig?.anim.feet;
    let right: Vec | undefined = feet && feet.R.planted ? feet.R : undefined;
    // On the way over, the lead toe takes the load before the whole
    // body has landed. Stay off the canvas until it clears the rim.
    if (h?.st === 'mantle' && h.lip && rig) {
      const lip = h.lip, toe = this.toe.setFromMatrixPosition(rig.bones[rig.rig.id.toeR].matrixWorld);
      const out = (toe.x - lip.x) * lip.nx + (toe.z - lip.z) * lip.nz;
      const y = toe.y - lip.y + out * (lip.grade ?? 0);
      if (out < -.04 && y < .09 && y > -.025) right = toe;
    }
    this.load.step(dt, this.air.storm.wet, h?.heavy ?? 0, feet && feet.L.planted ? feet.L : undefined, right);
  }
  private kit(name: string, make: () => Promise<THREE.Material>): Promise<THREE.Material> { let m = this.made.get(name); if (!m) this.made.set(name, (m = make().then((x) => this.lit(x)))); return m; }
  /** the same for what gets thinner */
  private thins(name: 'leaves' | 'cloth' | 'awnings' | 'goods' | 'near' | 'rock', make: () => Promise<THREE.Material>): Promise<THREE.Material> { return this.kit(name, async () => thinning(await make() as THREE.MeshStandardNodeMaterial, this.over, name === 'cloth' ? undefined : name === 'near' ? SMALL : MANY[name])); }
  private wind(l: Leaves): THREE.Material { this.blown.push(l); return l.material; }
  private packedSkin?: THREE.Material;
  private rainSkin(): THREE.Material {
    const { wear } = this.city;
    return this.packedSkin ??= this.lit(thinning(scanMaterial(wear.scans, wear.dirt, this.now, { rainInMillimetres: true }), this.over));
  }
  private lit<M extends THREE.Material>(m: M): M { (m as unknown as { lightsNode: THREE.Node }).lightsNode = this.own; return m; }

  /** The catalogue's materials are everybody's, missions too: they have the districts' light only while he is in the city. A city he has left lends no more: a district that
   *  was still coming in would leave its dead light on them, the next city takes them for lit, and no picture can be drawn with a light that has gone */
  private readonly borrowed = new Set<THREE.Material & { lightsNode?: unknown }>(); /** what shone by itself before it hung on a street's power, and on nobody's when he has left the city */ private readonly hung = new Map<THREE.MeshStandardNodeMaterial, THREE.Node | null>();
  /** Painted signs and paper lanterns shine without a lamp: they say so (`userData.hangs`), and go out with their street. All of it before the first picture with them */
  private hangs(m: THREE.Material): void { const by = m as THREE.MeshStandardNodeMaterial; if (!by.userData.hangs || !by.emissiveNode || this.hung.has(by)) return; this.hung.set(by, by.emissiveNode); const own = by.emissiveNode as unknown as { mul(n: unknown): THREE.Node }; by.emissiveNode = once([Dress, own, this.now.cut], () => own.mul(this.now.cut)) as typeof by.emissiveNode; by.needsUpdate = true; }
  private borrows(m: THREE.Material & { isMeshStandardNodeMaterial?: boolean; lightsNode?: unknown }): void { if (this.ended || !m.isMeshStandardNodeMaterial || m.lightsNode) return; this.hangs(m); this.lit(m); m.needsUpdate = true; this.borrowed.add(m); }

  /** Whoever comes into the city stands in the districts' lamps like the walls round him: the hero, the people, who fights, what they carry and what lies about. They all
   *  go straight into its scene, where those lamps are not. `settled` is said once, before the first of them: what is there by then is the plain city's. They are looked
   *  through before every picture, on the walk that says where each stands (src/draw/walks.ts), so that nobody is drawn without first (a material that changes its light afterwards is built anew, which one sees as a hitch) */
  private readonly plain = new WeakSet<THREE.Material>(); private guests = false; private readonly looked = new WeakSet<THREE.Material>();
  settled(): void { this.indoors.settles(this.city.scene); this.city.scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) this.plain.add(m); }); this.guests = true; }
  greets(o: THREE.Object3D): void {
    if (!this.guests) return;
    const by = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (by) for (const m of Array.isArray(by) ? by : [by]) if (!this.looked.has(m)) { this.looked.add(m); if (this.plain.has(m)) continue; if (comesIn(o, m)) m.userData.guest = true; this.borrows(m); }
  }

  /** once a frame, before it is drawn */
  draw(eye: THREE.Vector3, dt: number): void {
    this.seconds += dt; this.over.look(eye, this.city.camera.fov); if (this.seconds >= this.asksAgain) { this.asksAgain = this.seconds + .25; this.heldBack(eye); }
    this.lids = this.lidsOf.flatMap(({ id, lid }) => { const q = this.all.get(id); if (!q || typeof q === 'string' || q.entering || !q.group.visible) return []; lid.look(this.city.camera); return [lid]; });
    this.arrives(eye);
    const covered = this.city.covered();
    for (const card of this.cards) {
      const d = this.far(eye, card); if (this.all.get(card.id) === 'broken' && this.again.now(card.id, this.seconds, d)) this.all.delete(card.id); const out = this.away.has(card.id); if (d < NEAR && !out && this.leaving.has(card.id)) this.finishes(card.id); const is = this.all.get(card.id);
      if (is && typeof is !== 'string') { if (d > FAR || (out && this.city.phone)) { if (this.city.covered()) this.goes(is); else void this.leaves(is); } else { if (!is.entering && is.facades?.ready()) this.covers(is); if (is.entering) this.enters(is, is.entering); else if (!is.lives && is.looks.begin && this.city.game()) void this.begins(is); this.measures(is); if (this.lidsOf.length) this.lidded(is); else for (const t of is.thin) t.part(...t.stretch!); for (const to of is.moves) to(this.seconds); is.candles?.burn(this.air.power.candles(is.card.id)); is.looks.draw?.(dt, eye, covered); if (is.first >= 0) { const { light } = this.air, { first } = is; is.looks.burns?.((l, r, g, b) => { light.near.tint(first + l, r, g, b); }); is.looks.carries?.({ carry: (l, x, y, z) => { light.carry(first + l, x, y, z); }, putDown: (l) => { light.putDown(first + l); }, level: (l, much, grids) => { light.level(first + l, much, grids); } }); } } }
    }
    if (this.seconds >= this.tended) { this.tended = this.seconds + 1; this.tends(eye); }
    if (!this.busy && !this.city.covered() && !(this.city.phone && this.city.late?.())) { const next = this.next(eye); /* (on a phone one after the other: until all of a district is in order it stands there twice in parts. Whoever is nearly in the next one gets it all the same) */ if (next && (!this.city.phone || !(this.orders || this.tiles.length) || this.needs.has(next.id) || this.off(eye, next) < FIRST)) void this.comes(next); }
    // A district can have replaced the lamp list just now. Seat the talk lamp
    // beside its moving lens before the nearest lights are picked for this frame.
    this.key.draw(dt, this.air.light, this.spare < 0 ? -1 : this.spare + SPARE.length, talkShown());
    this.press(dt);
    for (const b of this.blown) b.wind(this.air.storm); this.air.follow(this.city.camera, dt); shines.phone = this.city.phone; shines.follow(eye, this.air.light.near.lamps, this.city.camera, (this.city.game() as { feet?: Vec } | null)?.feet?.y, dt); this.holds.updateMatrixWorld();
    const { sun } = this.air.hours; this.refreshShadow(dt);
    for (const q of this.all.values()) if (typeof q !== 'string' && !q.nets && q.looks.ground?.softs?.length) this.nets(q);
    for (const q of this.all.values()) if (typeof q !== 'string' && q.card.unseen) this.shows(q, eye);
    groundWater.outside.value = this.indoors.room ? 0 : 1; groundWater.rain.value = this.air.storm.wet; this.indoors.draw(eye, this.air.light, this.spare, [...this.all.values()].flatMap((q) => (typeof q === 'string' ? [] : [q.group])), sun.shadow, this.air.hours.colour, this.air.hours); this.lent.draw(eye, this.air.light, this.spare, !!this.indoors.room);
    const film = this.film || talkShown() ? 1 : 0; if (film !== this.filmed) { this.filmed += Math.sign(film - this.filmed) * Math.min(Math.abs(film - this.filmed), dt / FADES); this.air.light.filmed(this.filmed); }
  }
  /** he is in a room of a house (indoors.ts), and where its lamps are in the list */ readonly indoors = new Indoors(); /** the same lamps, for what a story puts up outside */ readonly lent = new Lent(); private spare = -1; private readonly key = new KeyLight(); /** a scene holds the lens: its faces were lit by hand, and what lights people in the streets keeps out of it */ film = false; private filmed = 0;
  /** Where he is being taken, until he is there: what stands there stays, though he still looks out from where he was. (It came in, went out again with the next picture and had to come once more: 23 December 2026) */
  private to: Vec | null = null; private till = 0;
  private dark = false;
  /** He is there. A phone holds so few that near isn't there: put 13 m from where he stood to the top of the hoist, its boards had come, went again because he wasn't among them yet, and he fell 60 m. There he has arrived where he is put, or else once the cover has gone */
  private arrives(eye: Vec): void {
    const { to } = this; if (!to) return; const { phone } = this.city, dark = this.city.covered(), shown = this.dark && !dark; this.dark = dark;
    if (Math.hypot(eye.x - to.x, eye.y - to.y, eye.z - to.z) < (phone ? PUT : NEAR) || (phone && shown) || this.seconds > this.till) this.to = null;
  }
  private far(eye: Vec, c: Card): number { return Math.min(this.off(eye, c), this.to ? this.off(this.to, c) : Infinity); }
  /** m from a district. A phone, which holds only the nearest, measures to whatever it carries outside its box as well (reach.ts) */
  private off(p: Vec, c: Card): number { return this.city.phone ? off(p, c) : away(p, c.box); }
  /** on a phone: whose floors he stands on, or where the arrow leads him next */ private needs = new Set<string>(); private readonly under = new Needs();
  /** Those near by that don't come in from here, or on a phone go again (held-back.ts): behind the walls of a closed hall, or too much for a phone. While he is being taken somewhere nobody is held back */
  private away = new Set<string>(); private asksAgain = 0; private hall: string | null = null; private readonly bytes = new Map<string, number>();
  private readonly files = new FilesAhead(); private readonly held = new Held(); private stood: { at: Vec; when: number } | null = null; private readonly heads = { x: 0, z: 0 };
  /** how fast he goes, felt from where he stands each time this is asked (a leap is no speed) */
  private paces(eye: Vec): void {
    const at = (this.city.game() as { feet?: Vec } | null)?.feet ?? eye, was = this.stood, s = was ? this.seconds - was.when : 0; this.stood = { at: { x: at.x, y: at.y, z: at.z }, when: this.seconds }; if (!was || s <= 0) return;
    const x = (at.x - was.at.x) / s, z = (at.z - was.at.z) / s, leapt = Math.hypot(x, z) > 80; this.heads.x = leapt ? 0 : (this.heads.x + x) / 2; this.heads.z = leapt ? 0 : (this.heads.z + z) / 2;
  }
  /** the districts round him as a phone weighs them; `at`: where he is, or is being put */
  private nearBy(at: Vec, not: ReadonlySet<string>, still = false): Near[] {
    const e = this.city.camera.matrixWorld.elements, looks = { x: -e[8]!, z: -e[10]! }, own = whose(at, this.on)?.id, rests = { x: 0, z: 0 };
    // The telescope starts the rising lanterns before he can launch. Use
    // that time to draw the hall under the well, so its floor is already
    // lit when the player looks down. Normal phone limits still apply.
    const rising = !still && showIn(this.city.scene)?.rising;
    return this.cards.flatMap((c) => {
      const q = this.all.get(c.id), must = this.needs.has(c.id);
      const way = onFoot(c, at, rising && c.id === 'night-market');
      const box = must ? 0 : this.off(at, c), d = must ? 0 : q ? box : way.d;
      // Ask by the box as next() does. Otherwise a hall below him whose
      // stair is over 90 m away can repeatedly arrive and leave again.
      if (not.has(c.id) || c.id === GATES || c.id === SKYLINE || box > (q ? FAR : NEAR)) return [];
      if (q && typeof q !== 'string' && !q.entering) this.weighed(c.id, q.group);
      return [{ id: c.id, d, t: still ? way.d / 4 : reach(way, at, this.heads, looks), own: must || c.id === own, in: !!q, bytes: this.bytes.get(c.id) }];
    });
  }
  /** On a phone: who is to stand there where he is being put. (Whoever is near the place he leaves came in while he waited for the other: the Night Market did, for nothing, and held up the district he landed in by seconds) */
  private there(to: Vec): Set<string> { const near = this.nearBy({ x: to.x, y: to.y + 1.7, z: to.z }, new Set(), true).map((n) => ({ ...n, in: false })), out = new Held().out(near, 0); const own = this.first(to); return new Set([...(own ? [own.id] : []), ...needs(this.cards, to, null), ...near.flatMap((n) => (out.has(n.id) ? [] : [n.id]))]); }
  private heldBack(eye: Vec): void {
    const hall = this.to ? null : hallAt(this.cards, eye, this.hall); this.hall = hall?.id ?? null; const out = new Set(hall?.closed?.hides), { to } = this, /** he is being put there, and sees nothing until he is. Without a cover a mission only has the next place made ready while he plays on: then it is asked where he is, as ever, and the floors there come as well */ put = to && this.city.covered() ? to : null;
    if (this.city.phone) { const game = this.city.game() as (Game & { feet?: Vec }) | null, lift = game?.rides?.rides.find((r) => r.aboard !== null && r.spec.kind === 'lift')?.spec.id ?? null; this.needs = this.under.now(this.cards, put ?? game?.feet ?? { x: eye.x, y: eye.y - 1.7, z: eye.z }, put ? null : arrow.at, put ? null : lift); if (to && !put) for (const id of needs(this.cards, to, null)) this.needs.add(id); }
    if (this.city.phone && put) { const there = this.there(put); for (const { id } of this.cards) if (id !== GATES && id !== SKYLINE && !there.has(id)) out.add(id); }
    if (this.city.phone && !put) { this.paces(eye); const near = this.nearBy(eye, out), told = new Set(near.map((n) => n.id)); for (const id of this.held.out(near, this.seconds)) out.add(id); /* (whoever isn't weighed yet stays out until the next time: running, one that had just come within 90 m came in between two askings and had to go again) */ for (const { id } of this.cards) if (id !== GATES && id !== SKYLINE && !told.has(id) && !this.all.has(id)) out.add(id); /* (what stands by the place he goes to next stays; the rest goes as ever, or a run of a minute would gather up all he comes by) */ if (to) for (const id of this.there(to)) if (this.all.has(id)) out.delete(id); if (this.quiet()) this.files.tick(near); }
    this.away = out;
  }
  /** (while its pieces change over it stands there twice, and would push others out for that: so the least it ever weighed counts. Each is asked again every 5 s) */
  private weighed(id: string, group: THREE.Group): void { const at = this.weighedAt.get(id) ?? -Infinity; if (this.seconds - at < 5) return; this.weighedAt.set(id, this.seconds); this.bytes.set(id, Math.min(this.bytes.get(id) ?? Infinity, weighs(group))); } private readonly weighedAt = new Map<string, number>();
  /** nobody is coming in, nothing waits to be put in order, and nobody who may come is still out: now other large things may be unpacked. (Asked by whoever brings files after the first picture) */
  quiet(): boolean { return !this.busy && !this.orders && !this.relisting && !this.tiles.length && !this.city.covered() && this.seconds > 1 && ![...this.all.values()].some((q) => q === 'comes' || (typeof q !== 'string' && q.entering)) && !this.next(this.city.camera.position); }
  /** who comes in next: the nearest, and before the lens rather than behind it */
  private next(eye: Vec): Card | undefined {
    const e = this.city.camera.matrixWorld.elements, far = (c: Card): number => { const { min, max } = c.box; let ahead = -Infinity; for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) ahead = Math.max(ahead, -(e[8]! * (x - eye.x) + e[9]! * (y - eye.y) + e[10]! * (z - eye.z))); return this.city.phone && this.needs.has(c.id) ? -1 : this.off(eye, c) + (ahead > 0 ? 0 : BEHIND); };
    return this.cards.filter((c) => !this.all.has(c.id) && !this.away.has(c.id) && this.off(eye, c) < NEAR).map((c) => ({ c, d: far(c) })).sort((a, b) => a.d - b.d)[0]?.c;
  }
  /** What the lens cannot see is not drawn. (It stays solid and lit, and while the sun's shadow is drawn anew it is there: a deck that is away would let the sun into the hall below) */
  /** What a floor hides isn't drawn. Its shadow is (`shades`). From the first picture on: the graphics driver keeps room for the most triangles that ever were in one, and at the start those were 3.1 million */
  private lidded(is: In): void {
    const first = is.fresh > 0 || is.pictures < WHOLE, { lids } = this, under = (low: number[], high: number[]): boolean => lids.some((l) => l.hides(low, high)); is.pictures++;
    for (const t of is.thin) { t.out = under(t.low, t.high); if (t.out) t.part(0, 0); else t.part(...t.stretch!); }
    for (const w of is.whole) { const out = under(w.low, w.high); if (out !== !!w.out) { w.out = out; w.tile.hides!(out); } }
    for (const l of is.lones) { l.out = under(l.low, l.high); this.lone(l, l.out ? (first && l.mesh.userData.still !== 'tile' ? 'hint' : 'not') : 'all'); }
    for (const l of is.lots) l.mesh.layers.mask = !first && under(l.low, l.high) ? 0 : 1;
  }
  /** `hint`: one triangle of it, so that its shader is there when he turns to it */
  private lone(l: Lone, how: 'all' | 'hint' | 'not'): void {
    const { geometry, layers } = l.mesh; if (how === 'hint') { if (!l.all) { const { start, count } = geometry.drawRange; l.all = { start, count }; geometry.setDrawRange(start, 3); } } else if (l.all) { geometry.setDrawRange(l.all.start, l.all.count); l.all = null; } layers.mask = how === 'not' ? 0 : 1;
  }
  /** Both suns see the same streets. The plain city used to draw the camera's
   *  full detail into its map and miss walls hidden from the camera. */
  casts(plain: ShadeInTurns): void {
    const { shade } = this.air.hours;
    // On a phone the district uses a light grid. The city's sole depth
    // map still needs to know about new walls and roofs while he stands.
    this.caster = (shade ?? plain).sun;
    plain.around = this.shades.bind(this);
    if (shade && shade !== plain) {
      shade.around = plain.around;
      // Both are directional. Three uses the same depth shader, but a new
      // override material meant building a second set of render objects for
      // the whole street in one frame. The city owns the shared material.
      // Each sun still has its own camera, texture, matrix and draw turn.
      shade.getShadowMaterial = () => plain.getShadowMaterial();
    }
  }
  private shades(on: boolean): void {
    for (const q of this.all.values()) if (typeof q !== 'string') {
      if (q.card.unseen && !this.indoors.room) q.group.visible = on || q.seen || q.fresh > 0;
      for (const t of q.thin) if (t.d !== undefined) {
        if (t.out && !on) t.part(0, 0);
        else t.part(...(on ? range(t.order, inShade(t.d)) : t.stretch!));
      }
      for (const w of q.whole) if (w.out) w.tile.hides!(!on);
      for (const l of q.lones) if (l.out) this.lone(l, on ? 'all' : 'not');
    }
  }
  private shows(q: In, eye: Vec): void {
    q.seen = seen(q.card, eye, q.seen); const whole = q.fresh > 0, on = q.seen || whole; q.group.visible = on;
    if (whole) { q.fresh--; q.group.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; q.culled.push(o); } }); } else for (const o of q.culled.splice(0)) o.frustumCulled = true;
    const { lives } = q; if (on === q.awake || !lives || lives === 'comes' || !lives.sleeps) return;
    q.awake = on; lives.sleeps(!on); const all = this.city.game()?.extras; if (on) all?.add(lives); else all?.delete(lives);
  }
  private readonly stale = new Stale();
  private caster?: THREE.DirectionalLight;
  private refreshShadow(dt: number): void {
    const { sun, hour } = this.air.hours, caster = this.caster ?? sun;
    if (this.stale.tick(dt, this.city.cells(), caster.shadow.needsUpdate, caster !== sun) && caster.castShadow && hour.sun[0] > .02) inTurns(caster);
  }
  /** Whichever district near by has something of that name lets it look so (`game.show`) */
  show(name: string, how: string): boolean { let any = false; for (const q of this.all.values()) if (typeof q !== 'string' && q.looks.shows?.(name, how)) any = true; return any; }
  /** All of that district is in: solid, and every piece of it in the picture (one whose look failed never is) */
  stands(id: string): boolean { const q = this.all.get(id); return !!q && typeof q !== 'string' && !q.entering; }
  /** The ground of the district he is in */
  zoneAt(p: Vec): Ground | null {
    const all = [...this.all.values()].filter((q): q is In => typeof q !== 'string' && !!q.looks.zone), on = whose(p, this.zone, all.map((q) => q.card));
    this.zone = on?.id ?? null; return all.find((q) => q.card === on)?.looks.zone ?? null;
  }
  private zone: string | null = null; private readonly near = new Beside();
  /** the grounds of all that have something near him, whichever he is in */
  besides(p: Vec): Ground[] { return this.near.at(p, [...this.all.values()].flatMap((q) => (typeof q !== 'string' && q.looks.zone ? [{ card: q.card, zone: q.looks.zone }] : [])), FENCE ? undefined : () => false, this.seconds); }
  /** A quickly loaded street or a late shader can open the door before the
   *  replacement houses stand. Keep the old walls until a colour submission.
   *  No part of the prepared change is left waiting on a failed shader. */
  private covers(q: In): void {
    // Lamps are listed before any of these walls are shown. Redraw the sun
    // here, including the later moment when the new fronts replace the old.
    if (reachesMap(this.caster?.shadow ?? this.air?.hours?.sun?.shadow, q.card)) this.stale.now();
    const put = q.cover?.now();
    q.cover = undefined;
    if (q.facades && !q.facades.ready()) {
      if (put) this.city.unready(q.card);
      this.city.hides({ ...q.card, covers: [] }, true);
      return;
    }
    q.facades = undefined;
    if (put) put(); else this.city.hides(q.card, true);
  }
  /** One thing with a new material in each picture, and of the others as many as fit */
  private enters(q: In, e: Entering, all = false): void {
    if (all) e.all(); else if (q.dark || !e.next(this.met) || q.facades?.holds(performance.now())) return;
    q.entering = null; this.covers(q); const game = this.city.game(), need = bodiesFor(q.looks.zone); if (game && need) void game.readies?.(need).catch((x: unknown) => { console.warn(`district ${q.card.id}: its fighters`, x); });
  }
  /** every material that has been in a picture */ private readonly met = new WeakSet<THREE.Material>();
  /** What is kept, looked through once a second: what stands, the one he was in before this one, and what he may come to next. That is drawn in the worker while he is still on his way, one after the other */
  private tends(eye: Vec): void {
    const on = whose(eye, this.on)?.id; if (on && on !== this.on) { this.before = this.on; this.on = on; }
    const near = new Set(this.cards.filter((c) => this.far(eye, c) < FAR + STAYS && !(this.city.phone && this.away.has(c.id))).map((c) => c.id)); for (const id of new Set([...looksNow(), ...drawnNow()])) if (!near.has(id) && !this.all.has(id) && id !== this.before) this.lets(id);
    this.sent.tick(); if (this.loose.due(this.city.renderer, this.seconds)) this.loose.tick(this.city.renderer, this.city.scene, this.seconds, this.city.game()?.waiting?.(), this.city.phone); void this.ahead(eye);
  }
  private readonly loose = new Loose();
  private readonly sent: Uploaded; private tended = 0; private on: string | null = null; private before: string | null = null; private asks = false; /** what was drawn ahead or could not be, until he has been far from it */ private readonly asked = new Set<string>();
  private lets(id: string): void { forgetsShapes(id); this.asked.delete(id); forgetsLook(id); }
  /** its own things and their pictures; what others wear stays */
  private undresses({ things }: Looks): void { if (things) for (const m of undresses(things, this.city.scene) as (THREE.Material & { lightsNode?: unknown })[]) if (this.borrowed.delete(m)) m.lightsNode = null; }
  private async ahead(at: Vec): Promise<void> {
    if (this.asks || this.city.phone) return; const wants = (x: Card): boolean => !this.all.has(x.id) && !this.asked.has(x.id), c = CARDS.filter((x) => away(at, x.box) < FAR && wants(x)).sort((a, b) => away(at, a.box) - away(at, b.box))[0] ?? CARDS.find((x) => x.id === this.before && wants(x)); if (!c) return;
    this.asks = true; this.asked.add(c.id); try { await codeOf(c.id); if (!this.ended && hasShapes(c.id)) await shapesOf(c.id, { phone: false }); } catch (e) { console.warn(`${c.id} was not drawn ahead:`, e); } finally { this.asks = false; }
  }
  /** the one he waits for when he is put there: the district he stands in, or else the nearest */
  first(at: Vec): Card | undefined { const own = whose(at, null, CARDS); return own && this.cards.includes(own) ? own : this.cards.filter((c) => c.id !== GATES && c.id !== SKYLINE && this.off(at, c) < NEAR).sort((a, b) => this.off(at, a) - this.off(at, b))[0]; }
  /** Before he is put to a spot: the district he stands in is in, and whatever stands right beside it and can be seen from there by its card's `unseen` (from most of the square the hall under it can't; from the spot where a new player starts it counts as seen, so there he waits for it). The rest come once the cover has gone, as they do on foot, the nearest first: till then the city's own front stands there */
  async round(at: Vec): Promise<void> {
    this.to = { x: at.x, y: at.y, z: at.z }; this.till = this.seconds + 60; this.dark = false; /* (who may stand there is asked anew before the next picture: by what was held back where he was the district he is put in went again as soon as it had come) */ this.asksAgain = 0;
    const far = (c: Card): number => this.off(at, c), near = this.cards.filter((c) => far(c) < NEAR).sort((a, b) => far(a) - far(b)), first = this.first(at), there = this.city.phone ? this.there(at) : null, under = this.city.phone ? needs(this.cards, at, null) : null, waits = (c: Card): boolean => c === first || !!under?.has(c.id) || (far(c) < FIRST && !hidden(c, at) && (!there || there.has(c.id)));
    /* (their shapes all at once, each in a worker: put in they still are one after the other) */ for (const c of near) if (waits(c) && !this.all.has(c.id) && hasShapes(c.id)) void shapesOf(c.id, { phone: this.city.phone }).catch(() => undefined);
    for (const c of near) if (c.id === GATES || waits(c)) { this.finishes(c.id); await this.coming.get(c.id); const is = this.all.get(c.id); if (!is || (is === 'broken' && this.again.waits(c.id))) await this.comes(c, false); else if (typeof is !== 'string' && is.entering) this.enters(is, is.entering, true); }
  }
  private readonly coming = new Map<string, Promise<void>>(); private readonly again = new Again();
  private comes(card: Card, slowly = true): Promise<void> { const p = this.brings(card, slowly).finally(() => { this.coming.delete(card.id); }); this.coming.set(card.id, p); return p; }

  private async brings(card: Card, slowly: boolean): Promise<void> {
    this.all.set(card.id, 'comes'); this.busy = true;
    try {
      const always = card.id === GATES || card.id === SKYLINE, looks = card.id === GATES ? gatesOf(this.ways) : card.id === SKYLINE ? await skylineOf(this.city) : await looksOf(card.id, { phone: this.city.phone, done: this.city.done }), left = (): boolean => { if (this.ended) { /* (he left meanwhile: nobody else would end it, and the next city must not get it) */ looks.end?.(); if (!always) forgetsLook(card.id); } return this.ended; }; if (left()) return;
      const t = performance.now(), own: In['own'] = [], moves: In['moves'] = [], tiles: Tile[] = [], group = await this.make(looks, slowly, own, moves, tiles), at = looks.at ?? { x: 0, y: 0, z: 0 }; if (left()) { for (const o of own) o.dispose(); return; } group.position.set(at.x, at.y, at.z); group.name = card.id;
      const solid = looks.ground?.solids, body = solid?.length ? this.city.solid(solid.map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }))) : null;
      if (looks.look?.lens?.length) own.push(this.city.veils(looks.look.lens.map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z }))));
      const flames = looks.candles?.length ? candles(looks.candles) : undefined; if (flames) { this.lit(flames.mesh.material as THREE.Material); group.add(flames.mesh); own.push(flames); }
      const q: In = { ...(flames && { candles: flames }), first: -1, dark: slowly, card, looks, group, body, own, moves, thin: [], lots: lotsOf(looks.things ?? []), lones: [], whole: [], pictures: 0, seen: true, awake: true, fresh: card.unseen ? FRESH : 0, culled: [], facades: card.covers?.length ? Facades.waiting(this.city.renderer, this.city.camera, looks.things ?? []) : undefined, entering: slowly ? new Entering(group) : null }; for (const o of group.children) { const mesh = o as THREE.Mesh; if (!o.userData.still) continue; const { min, max } = (mesh.geometry.boundingBox ?? bounded(mesh.geometry).boundingBox)!; q.lones.push({ mesh, low: [min.x + at.x, min.y + at.y, min.z + at.z], high: [max.x + at.x, max.y + at.y, max.z + at.z], out: false, all: null }); } this.city.scene.add(group); this.all.set(card.id, q); this.again.over(card.id); const waits = tiles.map((tile): Waits => { const { geometry: g } = tile, { min, max } = (g.boundingBox ?? bounded(g).boundingBox)!; return { q, tile, low: [min.x + at.x, min.y + at.y, min.z + at.z], high: [max.x + at.x, max.y + at.y, max.z + at.z], triangles: g.index!.count / 3 }; }); q.whole = waits.filter((w) => w.tile.hides); this.tiles.push(...waits); void this.order(); if (!slowly) this.covers(q); else { void (q.cover = new Slowly(this.covering(q))).soon(); this.took[card.id] = Math.round(performance.now() - t); await turn(); if (this.all.get(card.id) !== q) return; } this.relit(); this.took[card.id] = Math.round(performance.now() - t);
    } catch (e) { console.warn(`the city goes on without the look of ${card.id}:`, e); this.all.set(card.id, 'broken'); if (didNotCome(e)) this.again.missed(card.id, this.seconds); else this.again.over(card.id); /* (the city's own pieces there are drawn again) */ this.city.hides(card, false); } finally { this.busy = false; }
  }
  /** How far its tiles and lots are, and what of them is drawn from there. Asked again only when he has gone `AHEAD` metres since, or the lens or its tiles are others: until then each counts as so much
   *  nearer, so nothing is ever drawn coarser than if it were asked in every picture. (Where a lot stands is looked at in every one: some of them move) */
  private measures(is: In): void {
    if (!is.thin.length && !is.lots.length) return; const { over, over: { lens, on } } = this, eye = over.eye.value as THREE.Vector3, was = is.asked, anew = !was || was.lens !== lens.value || was.on !== on.value || was.tiles !== is.thin.length || was.eye.distanceToSquared(eye) >= AHEAD * AHEAD;
    if (anew) { is.asked = { eye: (was?.eye ?? new THREE.Vector3()).copy(eye), lens: lens.value as number, on: on.value as number, tiles: is.thin.length }; for (const t of is.thin) t.stretch = range(t.order, t.d = over.near(t.low, t.high, AHEAD)); }
    for (const l of is.lots) if (anew || !l.at?.equals(l.mesh.matrixWorld)) this.forms(l);
  }
  private forms(l: Lot): void {
    const { mesh: { geometry, matrixWorld }, forms: { full, light } } = l; if (!l.at?.equals(matrixWorld)) { const { min, max } = geometry.boundingBox!.clone().applyMatrix4(matrixWorld); l.low = min.toArray(); l.high = max.toArray(); (l.at ??= new THREE.Matrix4()).copy(matrixWorld); }
    const is = wearsLight(this.over.near(l.low, l.high, AHEAD), l.light); if (is !== l.light) { l.light = is; if (is) geometry.setDrawRange(full, light); else geometry.setDrawRange(0, full); }
  }
  private soonest(): Waits | undefined { /* (a lot that is begun is finished first: until then it stands there twice) */ if (this.city.phone && this.lot) { const k = this.tiles.findIndex((w) => w.tile.lot === this.lot); if (k >= 0) return this.tiles.splice(k, 1)[0]; } const i = dearest(this.tiles.map(({ low, high, triangles, q }) => ({ low, high, triangles, seen: q.seen })), (low, high) => this.over.near(low, high)); const w = i < 0 ? undefined : this.tiles.splice(i, 1)[0]; this.lot = w?.tile.lot ?? null; return w; } private lot: object | null = null;
  /** One tile after the other, as long as there are any, and first whichever saves the most. One that fails stays whole, and the next one comes */
  private async order(): Promise<void> {
    if (this.orders || typeof Worker === 'undefined') return; this.orders = true;
    /* (two at a time: the worker has the next one already while the last goes into the picture) */ const one = async (): Promise<void> => {
      for (let next = this.soonest(); next; next = this.soonest()) {
        const { q, tile } = next, here = (): boolean => !this.ended && this.all.get(q.card.id) === q; if (!here()) continue;
        let order: Ordered; try { order = await ordered(tile.geometry, tile.many, this.city.phone && !tile.many ? COARSE : undefined, tile.lot ? 'batched' : 'drawn'); } catch (e) { if (this.ended) return; const { index, attributes } = tile.geometry; console.warn(`${q.card.id}, ${tile.name}: a tile of ${(index?.count ?? 0) / 3} triangles (${attributes.position?.array.constructor.name}, ${Object.keys(attributes).join(' ')}) is drawn whole at every distance:`, e); continue; }
        await share(); if (!here()) { order.geometry.dispose(); continue; }
        q.whole = q.whole.filter((w) => w !== next); const { x, y, z } = q.looks.at ?? { x: 0, y: 0, z: 0 }, { min, max } = order.geometry.boundingBox!; q.thin.push({ order, low: [min.x + x, min.y + y, min.z + z], high: [max.x + x, max.y + y, max.z + z], part: tile.puts(order) });
      }
    }; try { await Promise.all(this.city.phone ? /* (each has copies of a whole tile) */ [one()] : [one(), one()]); } finally { this.orders = false; }
  }
  /** A district may be there before the hero is: its nets go to him as soon as both are */
  private nets(q: In): void {
    const game = this.city.game(); if (!game) return; const at = q.looks.at ?? { x: 0, y: 0, z: 0 }; q.nets = true;
    game.hero.catches.add(q.card.id, q.looks.ground!.softs!.map((s) => ({ ...s, x: s.x + at.x, y: s.y + at.y, z: s.z + at.z })));
  }
  /** (he may be gone again before they are made) */
  private async begins(q: In): Promise<void> {
    q.lives = 'comes'; const game = this.city.game()!;
    try { const lives = await q.looks.begin!(game); if (this.all.get(q.card.id) !== q) { lives.stop(); return; } q.lives = lives; q.awake = true; if (q.card.unseen) q.fresh = FRESH; game.extras.add(lives); } catch (e) { console.error(`district ${q.card.id}: its people`, e); }
  }
  /** That district once more, as its card and its look are now: a mission has changed it while he plays (open.ts, `anew`). Under the dark: for a moment nothing of it is there */
  async remakes(card: Card): Promise<void> { this.finishes(card.id); await this.coming.get(card.id); const q = this.all.get(card.id); if (!q || q === 'comes') { this.lets(card.id); this.bare.delete(card.id); return; } if (q === 'broken') this.all.delete(card.id); else this.goes(q); this.bare.delete(card.id); await this.comes(card, false); }
  /** What it stands over is made ready to go out of the city while it enters: both change in one picture then. Unless he is gone again before */
  private *covering(q: In): Generator<undefined, () => void> {
    const work = this.city.hiding(q.card, true);
    for (;;) { if (this.ended || this.all.get(q.card.id) !== q) return () => { /* nobody needs it now */ }; const is = work.next(); if (is.done) return is.value; yield; }
  }
  private goes(q: In): void { atOnce(this.going(q)); }
  /** The same a few milliseconds a picture, for whatever he has left far behind him: as he flew over the city one district after the other went, each took a picture 34 to 78 ms. While another one comes in it
   *  waits, for WAITS at most: who comes goes first. Until all of it has gone it counts as coming, so that nobody asks for it meanwhile; whoever needs it at once has it finished (`finishes`) */
  private async leaves(q: In): Promise<void> {
    const { id } = q.card, work = this.going(q), since = this.seconds; this.all.set(id, 'comes'); this.leaving.set(id, work); const waits = (): boolean => this.busy && this.seconds - since < WAITS;
    const some = function* (): Generator<undefined, boolean> { for (;;) { if (work.next().done) return true; if (waits()) return false; yield; } };
    try { while (this.leaving.get(id) === work) { if (waits()) { await new Promise((r) => { setTimeout(r, 50); }); continue; } if (await between(some())) break; } } catch (e) { console.warn(`district ${id} did not go as it should:`, e); if (this.all.get(id) === 'comes') this.all.delete(id); } finally { if (this.leaving.get(id) === work) this.leaving.delete(id); }
  }
  private finishes(id: string): void { const work = this.leaving.get(id); if (work) { this.leaving.delete(id); atOnce(work); } }
  private readonly leaving = new Map<string, Generator<undefined, true>>();
  private *going({ card, looks, group, body, own, lives, nets, entering }: In): Generator<undefined, true> {
    this.all.set(card.id, 'comes'); if (entering) this.city.unready(card); if (nets) yield* this.city.game()?.hero.catches.dropping(card.id) ?? [];
    if (lives && lives !== 'comes') { this.city.game()?.extras.delete(lives); lives.stop(); yield; }
    if (!this.ended) (yield* this.city.hiding(card, false))(); /* (in the same picture) */ forgets(this.city.renderer, group); this.city.scene.remove(group);
    if (reachesMap(this.caster?.shadow ?? this.air?.hours?.sun?.shadow, card)) this.stale.now(); yield;
    /* (only now, when no picture has it any more: it gives shapes back whose corners the page has given up (uploaded.ts). While they were still drawn, three sent them again, empty, and the chip threw the whole picture away) */ looks.end?.(); yield; this.undresses(looks); /* (its shapes were given up when they came in: whoever comes back has them drawn again) */ this.lets(card.id); const shapes: THREE.BufferGeometry[] = []; group.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) shapes.push(g); }); yield; for (const g of shapes) { g.dispose(); yield; } for (const o of own) { o.dispose(); yield; } if (body) { yield* body.removing(); yield; } this.all.delete(card.id); if (this.ended) return true; this.air.power.leaves(card.id); this.relit(); return true;
  }
  /** What of the city this district hides: it stands in the light's way no longer, or walls that nobody sees would shade its shops */
  private bareOf(card: Card): readonly number[] {
    let is = this.bare.get(card.id);
    if (is) return is;
    const covers = [...card.covers ?? [], ...card.gone ?? []];
    is = covers.length ? (this.blocks ??= new Blocks(this.city.stands)).indices(card.box, 60, covers) : [];
    this.bare.set(card.id, is);
    return is;
  }
  private readonly bare = new Map<string, readonly number[]>(); private blocks: Blocks | null = null;
  /** The power of one district goes, street after street, or comes back. False while the day is so bright in it that a third of its lamps are out anyway (in the deep streets they burn at noon) */
  power(id: string, on: boolean, secs?: number): boolean {
    const q = this.all.get(id), { light, power } = this.air; if (!q || typeof q === 'string' || !q.streets) return false; const { min, max } = q.card.box; const n = q.looks.lamps.length; if (!on && secs === undefined && (q.first < 0 || !n || light.burns.subarray(q.first, q.first + n).reduce((a, b) => a + b, 0) < n * 0.67)) return false;
    // (a neighbour that reaches into the same street hangs on the same wires: or its yard would shine in the middle of the dark)
    for (const x of this.all.values()) if (typeof x !== 'string' && x.streets && (x === q || (['x', 'y', 'z'] as const).every((k) => Math.min(max[k], x.card.box.max[k]) - Math.max(min[k], x.card.box.min[k]) > 1))) power.turn(x.card.id, on, secs ?? (on ? 1.5 : 5));
    if (!on) this.air.adapts = true; return true;
  }
  /** lamps that hang in the plain city itself (stair-lamps.ts), for whoever goes by: its walls have them in their own light. Set before the first district comes */ beside: readonly Source[] = [];
  /** Lamps and what stands in their way, listed anew: a district has come or gone. While he plays that takes some pictures (core/breath.ts): the old list stays until the new one is whole, and then all of it changes in one */
  private relit(): void {
    const r = this.relisting;
    for (const q of this.all.values()) if (typeof q !== 'string' && !q.streets) q.streets = connect(this.air.power, q.card);
    if (r) r.again = true; if (plays()) { if (!r) void this.lists(); return; } if (r) r.old = true; atOnce(this.relists())();
  }
  /** while it is being listed */ private relisting: Relisting | null = null;
  private async lists(): Promise<void> {
    const r: Relisting = { again: true, old: false }; this.relisting = r;
    try { while (r.again && !this.ended) { r.again = r.old = false; const changes = await between(this.relists()); if (!this.ended && !r.old) changes(); } } catch (e) { console.warn('the lamps stay as they were listed before:', e); /* (whoever waits for them comes in without) */ for (const q of this.all.values()) if (typeof q !== 'string') q.dark = false; } finally { this.relisting = null; }
  }
  private *relists(): Generator<undefined, () => void> {
    /* (whoever has just come and has no streets yet asks for a list of its own in a picture or two: `relit`. Until then it stays dark) */ const all = [...this.all.values()].filter((q): q is In => typeof q !== 'string' && !!q.streets), of = (l: Looks): Vec => l.at ?? { x: 0, y: 0, z: 0 }, firsts: number[] = [], lamps: Source[] = [], solids: Turned[] = [];
    const { stands } = this.city, bare = new Uint8Array(stands.length);
    for (const q of all) {
      const { looks, streets } = q, a = of(looks); firsts.push(lamps.length);
      /* (a district's candles come after its own lamps, whose places it knows) */ lamps.push(...(q.lights ??= [...looks.lamps, ...candleLamps(looks.candles ?? [])].map((l, i) => { const at = [l.at[0] + a.x, l.at[1] + a.y, l.at[2] + a.z] as const; return { at, circuit: i < looks.lamps.length && !l.spare ? circuitAt(streets!, at) : streets!.candles, colour: l.colour, power: l.power, reach: l.reach, inside: l.inside, few: 'few' in l ? l.few : undefined }; }))); yield; for (const s of looks.solids) solids.push(placed(s, a)); yield; for (const i of this.bareOf(q.card)) bare[i] = 1; yield;
    }
    /* (its rooms are open as soon as it is on this list, as its walls are gone: the light is reckoned a moment before both change in the picture) */ const rooms = new Set(all.map(({ card }) => roomOf(card.id))), there = (b: BoxCol): boolean => (b.room && rooms.has(b.room) ? !!b.since : this.city.there(b));
    // A district hides the same entries of the city's file each time.
    // Mark these by index once per list instead of asking a set of houses
    // about every one of the hundred thousand boxes.
    const list = new Array<Turned>(stands.length + solids.length);
    let n = 0;
    for (let i = 0; i < stands.length; i++) {
      if (i % 8000 === 7999) yield;
      if (!bare[i] && there(stands[i]!)) list[n++] = stands[i]!;
    }
    for (const s of solids) list[n++] = s;
    list.length = n;
    yield;
    const changes = yield* this.air.light.relisted(list, [...lamps, ...SPARE, KEY, ...this.beside]); return () => { for (const [i, q] of all.entries()) { q.first = firsts[i]!; q.dark = false; } changes(); this.spare = lamps.length; };
  }

  private async make({ look = { shapes: {} }, things = [] }: Looks, slowly: boolean, own: In['own'], moves: In['moves'], tiles: Tile[]): Promise<THREE.Group> {
    const g = new THREE.Group(), { wear: { dirt, rooms } } = this.city, { now } = this, one = new THREE.Matrix4(), shapes = Object.values(look.shapes), movers = look.movers ?? [], tiled = Object.entries(look.shapes).flatMap(([name, q]) => (q.triangles ? cutIn(look.shapes, name, TILE.walls).map((part, k) => ({ id: k ? `${name} ${k}` : name, part })) : []));
    // Each set of buffers is as large as what goes into it. (They had room for 400,000 corners each, a small district's too, and a big one took a second set for the rest: 120 MB stood empty round the square, here and on the chip.) What moves has
    // a set of its own: the first ones are given back as soon as every tile is in order
    const count = (all: readonly { part: THREE.BufferGeometry }[]): { vertices: number; indices: number } => ({ vertices: all.reduce((n, t) => n + t.part.attributes.position!.count, 0), indices: all.reduce((n, t) => n + t.part.index!.count, 0) });
    const batch = (all: readonly { part: THREE.BufferGeometry; projected?: boolean }[], walls = true): SharedMeshes => {
      const size = count(all), by = this.city.phone && fitsRain(all) ? this.rainSkin() : this.skin;
      const set = new SharedMeshes(by, { shadow: true, walls, pieces: all.length, opens: () => size });
      g.add(set.group); own.push(set);
      return set;
    };
    const put = (set: SharedMeshes, id: string, part: THREE.BufferGeometry, m: THREE.Matrix4): void => {
      if (set.material === this.packedSkin) rainCopy(part, () => set.add(id, part, m));
      else set.add(id, part, m);
    };
    /* (on a phone in lots, each with sets of its own: the second set was made whole for its first tile and the first one stood until the last, 113 MB in the page and as much on the chip beside what is drawn, 25 December 2026) */
    const walls = lotsOfWalls(tiled, this.city.phone ? LOT : Infinity).map((all) => {
      const late = new Set(all), pieces = batch(all), made = new Map<string, Ordered>();
      // Desktop reveals ordered tiles one by one. On a phone the complete
      // lot arrives together, so its layout can follow the new corners.
      let next: SharedMeshes | undefined;
      const arriving = { vertices: 0, indices: 0, raw: 0 };
      if (!this.city.phone) {
        next = new SharedMeshes(this.skin, { shadow: true, walls: true, pieces: all.length, opens: () => orderedWallRoom(count([...late]), arriving) });
        g.add(next.group); own.push(next);
      }
      const thin = (): SharedMeshes => next ??= batch([...made.values()].map(({ geometry: part, levels }) => ({
        part, projected: pieces.material === this.packedSkin && levels[0]?.from === COARSE,
      })));
      return { all, late, pieces, thin, made, arriving };
    });
    let since = performance.now(); const breath = async (): Promise<void> => { if (!slowly || performance.now() - since < 4) return; await new Promise((r) => { setTimeout(r, 16); }); since = performance.now(); };
    // Leaves, washing and goods throw none: in Kitchen Line some 130,000 triangles of the sun's picture, for spots nobody misses. The walls and awnings do
    const mesh = (q: THREE.BufferGeometry[], by: THREE.Material, many?: Many | true, throws = true, name = 'rest'): void => { for (const part of q) { did('streets'); const x = new THREE.Mesh(many ? whole(part) : part, by); x.userData.still = many ? 'tile' : 'own'; x.castShadow = throws; x.receiveShadow = true; g.add(x);
      if (!many) this.sent.add(part); else tiles.push({ name, geometry: part, many: many === true ? undefined : many, puts: ({ geometry }) => { x.geometry = geometry; part.dispose(); empties(part); this.sent.add(geometry); return (start, count) => { geometry.setDrawRange(start, count); /* (an empty one is a draw all the same: the shops' goods are cut small, and most squares are too far off) */ if (many === SMALL) x.visible = count > 0; }; } }); } };
    for (const { all, late, pieces, thin, made, arriving } of walls) for (const t of [...all]) { const { id, part } = t; did('streets'); wholeCopy(part, () => put(pieces, id, part, one)); tiles.push({ name: id, geometry: part, lot: pieces, hides: (yes) => { pieces.show(id, !yes); }, puts: order => { const { geometry } = order; empties(part); late.delete(t);
      if (this.city.phone) {
        made.set(id, order); pieces.show(id, true);
        if (!late.size) {
          const set = thin();
          for (const [k, { geometry: tile }] of made) { put(set, k, tile, one); empties(tile); }
          made.clear();
        }
      } else {
        arriving.vertices = geometry.attributes.position!.count;
        arriving.indices = geometry.index!.count;
        arriving.raw = part.index!.count;
        thin().add(id, geometry, one); empties(geometry); pieces.remove(id);
      }
      if (!late.size) { pieces.dispose(); tiled.length = all.length = 0; this.sent.add(...thin().full()); } return (start, n) => { if (!made.has(id)) thin().part(id, start, n); }; } }); await breath(); }
    for (const { pieces } of walls) this.sent.add(...pieces.full()); /* (on a slow phone the last tile is in order long after: until then the page held a district's walls twice, 66 and 81 MB for the Night Market, 24 December 2026) */
    if (movers.length) {
      const all = movers.map((v) => ({ v, part: whole(v.shape.build()) })), moving = batch(all, false);
      const m = new THREE.Matrix4();
      for (const [i, { v, part }] of all.entries()) {
        const id = `mover ${i}`;
        v.at(0, m.identity()); put(moving, id, part, m); shapes.push(v.shape);
        moves.push(followMover(v, matrix => moving.move(id, matrix), own));
      }
      this.sent.add(...moving.full());
    }
    if (look.green?.triangles) { mesh(cutIn(look, 'green', TILE.rest), await this.thins('leaves', async () => this.wind(leafMaterial(await leafSheet(), { calm: 1 }))), MANY.leaves, false, 'green'); await breath(); }
    if (look.cloth?.triangles) { mesh(cutIn(look, 'cloth', TILE.rest), await this.thins('cloth', async () => this.wind(clothMaterial(await clothSheet()))), true, false, 'cloth'); await breath(); }
    if (look.awnings?.triangles) { mesh(cutIn(look, 'awnings', TILE.rest), await this.awnings(), true, true, 'awnings'); await breath(); }
    if (look.sails?.triangles) { mesh(cutIn(look, 'sails', TILE.whole), await this.awnings(), true, false, 'sails'); await breath(); }
    if (look.goods?.triangles) { mesh(cutIn(look, 'goods', TILE.rest), await this.thins('goods', async () => goodsMaterial(await goodsSheets(), { plain: false })), MANY.goods, false, 'goods'); await breath(); }
    if (look.near?.triangles) { mesh(cutIn(look, 'near', TILE.near), await this.thins('near', async () => scanMaterial(this.city.wear.scans, dirt, now)), SMALL, false, 'near'); await breath(); }
    if (look.rock?.triangles) { mesh(cutIn(look, 'rock', TILE.rest), await this.thins('rock', async () => rockMaterial(await rockSheets())), true, true, 'rock'); await breath(); }
    const panes = shapes.flatMap((s) => s.panes), boards = shapes.flatMap((s) => s.boards), bills = shapes.flatMap((s) => s.bills);
    if (panes.length) mesh(tilesOf(paneMesh(panes), TILE.rest), await this.kit('panes', async () => paneMaterial(rooms, dirt.noise, now))); await breath();
    if (boards.length) { const atlas = await boardAtlas(boards); const by = this.lit(boardMaterial(atlas, dirt.noise, now)); own.push(by, atlas.texture); mesh(tilesOf(boardMesh(boards, atlas), TILE.rest), by); await breath(); }
    if (bills.length) mesh(tilesOf(billMesh(bills), TILE.rest), await this.kit('papers', () => billMaterial(dirt.noise, now))); await breath();
    if (look.wet?.triangles) { const { damp } = look, by = damp ? this.lit(thinning(scanMaterial(this.city.wear.scans, dirt, now, { damp }), this.over)) : this.skin; if (damp) { by.name = 'Damp ground'; own.push(by); } mesh(cutIn(look, 'wet', TILE.rest).map(whole), by); }
    const props = new Set<THREE.BufferGeometry>(); /* (what stands about: nobody asks for its corners, and whoever comes back has it made anew. `changes`: something of it still breaks, and is written again then) */
    for (const t of things) { t.traverse((o) => { const { material, geometry } = o as THREE.Mesh; for (const m of [material ?? []].flat()) this.borrows(m); if (material && !Array.isArray(material) && material.name === 'props' && !geometry.userData.changes) props.add(geometry); if (this.city.phone && geometry?.userData.writes) this.sent.allBut(geometry, geometry.userData.writes as string[], o.name || 'what still changes'); }); g.add(t); }
    this.sent.shares(...props);
    return g;
  }
  dispose(): void {
    this.ended = true; this.tiles.length = 0; rest(); for (const id of [...this.leaving.keys()]) this.finishes(id);
    for (const q of this.all.values()) if (typeof q !== 'string') { if (!q.awake && q.lives && q.lives !== 'comes') q.lives.stop(); /* (whoever is awake the game stops) */ q.looks.end?.(); for (const o of q.own) o.dispose(); }
    this.packedSkin?.dispose();
    for (const m of this.made.values()) void m.then((x) => x.dispose()); for (const [m, was] of this.hung) m.emissiveNode = was as typeof m.emissiveNode; this.hung.clear(); for (const m of this.borrowed) { m.lightsNode = null; m.needsUpdate = true; } this.air.dispose();
    /* (the city is left; ahead.ts has one district drawn again for his way back) */ for (const q of this.all.values()) if (typeof q !== 'string') this.undresses(q.looks); for (const id of looksNow()) forgetsLook(id); for (const id of drawnNow()) forgetsShapes(id);
    this.all.clear(); this.borrowed.clear(); this.holds.clear();
  }
}
