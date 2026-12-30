// The fronts of the plain city's houses and shops (src/fronts), drawn in place of its boxes wherever the city is drawn from near by.
//
// Three forms of the same bays, each made in a worker: flat walls in the city's own material (a cell of 64 m), real parts in their cheap form (a tile of 32 m), and the parts one may stand
// before (a tile of 8 m). A smaller tile comes in in the same picture in which the larger one leaves its triangles out: a stretch of the index is set to nothing, and that stretch alone is sent
// to the graphics chip. Until the worker has answered, a cell shows the plain boxes as they always were. What one bumps into is always those.
//
// `?fronts=flat` shows the flat walls only, `?fronts=far` without the nearest form: for a measurement of what each costs.
import * as THREE from 'three/webgpu';
import now from '../../../../pages/city/now.json';
import { cellMid, type CellId } from '../../../core/space';
import { EVERY } from '../district';
import { Middle } from '../../../fronts/middle';
import { Ledges } from '../../../look/parts/ledges';
import { Pool, type Piece as InPool } from '../../../fronts/pool';
import type { Answer, Wish } from '../../../fronts/worker';
import { boxOf, COARSE, FINE, type Flat, type Made, type Parts, type Rest, type SkinName, type Tile } from '../../../fronts/make';
import { isBoard, isHouse, nameOf } from '../../../fronts/plain';
import { SELLS } from '../../../look/doors/fronts';
import { drawn } from '../../../look/far/cells';
import { goodsMaterial, goodsSheets } from '../../../look/green/goods';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet } from '../../../look/green/leaf-material';
import { boardAtlas, boardMaterial, boardMesh } from '../../../look/parts/boards';
import { glassMaterial, middleMaterials } from '../../../look/parts/middle';
import type { Board } from '../../../look/parts/shape';
import { scanMaterial, weather } from '../../../look/scans/material';
import { joinMesh } from '../../../page/cells';
import { bounded } from '../../../draw/bounds';
import { ends } from '../../../draw/ends';
import { SharedMeshes } from '../../../draw/shared';
import { toGeometry } from '../../../page/draw';
import { paints, type Painter, type Part, type Site } from '../painted';

const FILES = import.meta.glob<string>('../fronts/*.fronts', { eager: true, query: '?url', import: 'default' }), fileOf = (city: string): string | undefined => FILES[`../fronts/${city}.fronts`];
/** the windows in the rock (src/fronts/rock.ts) */
const ROCKS = import.meta.glob<string>('../fronts/*.rock', { eager: true, query: '?url', import: 'default' });
/** m from the eye to a tile's box: in at the first, out at the second. A phone sees both from half as far */
/* small parts of the form beyond: in and out */ const SMALL = [48, 56] as const;
const FAR = [14, 20] as const, NEAR = [7, 10] as const, /** the windows in the rock: from 7 m on, washing and boards came from nowhere, and large */ ROCK = [22, 26] as const;
type Step = 'asked' | 'made' | 'in' | 'broken';
/** a cell's walls, of which stretches can be left out: what is left is packed together, so that nothing is drawn, nor counted, that one doesn't see */
class Cut {
  /** the same cell's bars, which are drawn by themselves */ bars: Cut | null = null;
  private readonly gone = new Set<Tile>(); private readonly close = new Set<Tile>(); /** triangles that are drawn */ triangles = 0;
  constructor(private readonly count: number, private readonly draws: { /** these stretches of its triangles, no others */ only?(stretches: readonly Stretch[]): void; end(): void }, private readonly parts: Parts, /** the small parts, by tile */ readonly fine: Parts = {}, eye?: THREE.Vector3, k = 1) { this.triangles = count / 3; if (eye) this.looks(eye, k, true); }
  /** small parts come with their tile, and go. True: something has changed */
  looks(eye: THREE.Vector3, k: number, always = false): boolean {
    let new_ = false; for (const t in this.fine) { const is = this.close.has(t), d = away(eye, placeOf(t[0] === '+' ? t.slice(1) : t, COARSE)); if (is ? d > SMALL[1] * k : d < SMALL[0] * k) { new_ = true; if (is) this.close.delete(t); else this.close.add(t); } }
    if (new_ || always) this.packs(); return !!this.bars?.looks(eye, k) || new_;
  }
  private packs(): void {
    if (!this.draws.only) return; const out = [...this.gone].flatMap((t) => (this.parts[t] ? [this.parts[t]!] : [])).sort((p, q) => p[0] - q[0]), all: Stretch[] = []; let end = this.count, at = 0; for (const t in this.fine) end = Math.min(end, this.fine[t]![0]);
    const puts = (from: number, to: number): void => { if (to > from) all.push([from, to - from]); };
    for (const [from, m] of out) { puts(at, from); at = from + m; } puts(at, end); for (const t of this.close) if (!this.gone.has(t)) all.push(this.fine[t]!);
    this.draws.only(all); this.triangles = all.reduce((n, q) => n + q[1], 0) / 3;
  }
  without(t: Tile, yes: boolean): void { this.bars?.without(t, yes); if (!this.parts[t]?.[1] || this.gone.has(t) === yes) return; if (yes) this.gone.add(t); else this.gone.delete(t); this.packs(); }
  end(): void { this.draws.end(); this.bars?.end(); }
}
type Stretch = readonly [from: number, count: number];
interface Cell { parts: readonly Part[]; near: boolean; group: THREE.Group | null; flat: Cut | null; tiles: Tile[]; turn: number }
/** a tile's part in one of the pools, and which stretches of it belong to smaller tiles */
interface Hung { pool: Pool; is: InPool; parts: Parts }
/** corners and triangles that each pool has room for: walls enough for nine places of ten with all of it at its farthest; at the others a tile stays in its simpler form */
const ROOM = { walls: [560_000, 300_000], leaves: [60_000, 40_000], washing: [40_000, 30_000], awnings: [40_000, 30_000], goods: [40_000, 30_000], panes: [16_000, 8_000], boards: [8_000, 4_000] } as const;
type PoolName = keyof typeof ROOM;
interface Piece { id: Tile; low: number[]; high: number[]; is: Step; made: Made | null; in: Hung[]; small: Map<Tile, Piece> }
const away = (e: THREE.Vector3, { low, high }: Pick<Piece, 'low' | 'high'>): number => Math.hypot(Math.max(low[0]! - e.x, 0, e.x - high[0]!), Math.max(low[1]! - e.y, 0, e.y - high[1]!), Math.max(low[2]! - e.z, 0, e.z - high[2]!));
/** a tile's box, reckoned once: `draw` asks for hundreds in every picture */
const BOXES = { [COARSE]: new Map<Tile, Pick<Piece, 'low' | 'high'>>(), [FINE]: new Map<Tile, Pick<Piece, 'low' | 'high'>>() } as Record<number, Map<Tile, Pick<Piece, 'low' | 'high'>>>;
const placeOf = (id: Tile, size: number): Pick<Piece, 'low' | 'high'> => { const all = BOXES[size]!; let b = all.get(id); if (!b) { const [low, high] = boxOf(id, size); all.set(id, (b = { low, high })); } return b; };
const pieceOf = (id: Tile, size: number): Piece => { const { low, high } = placeOf(id, size); return { id, low, high, is: 'asked', made: null, in: [], small: new Map() }; };

export class Fronts implements Painter {
  private readonly seeds: THREE.Mesh[] = [];
  private readonly ledges?: Ledges;
  private readonly cells = new Map<CellId, Cell>(); private readonly tiles = new Map<Tile, Piece>(); private readonly group = new THREE.Group(); private n = 0; private ended = false;
  private readonly waits = new Map<number, (a: Answer) => void>();  private readonly most = new URLSearchParams(globalThis.location?.search ?? '').get('fronts');
  /** ms in the worker, and triangles that are in: for whoever measures */ readonly took = { flat: 0, far: 0, near: 0 };
  constructor(private readonly site: Site, url: string, private readonly skins: Record<SkinName, THREE.Material>, private readonly glass: THREE.Material, private readonly middle: { solid: THREE.Material; bars: THREE.Material }, private readonly boards: { atlas: Awaited<ReturnType<typeof boardAtlas>>; mat: THREE.Material }, private readonly worker: Pick<Worker, 'postMessage' | 'onmessage' | 'onerror' | 'terminate'>, rock?: string) {
    // (it stands in the scene from the start, so that it gets the plain city's light: painted.ts)
    this.group.name = 'fronts';
    // Job 0 is the only speculative request. It never blocks loading a street.
    if (this.most !== 'flat') {
      this.ledges = new Ledges(site.camera, site.phone, eaves => this.tells({ n: 0, eaves }));
      this.group.add(this.ledges.mesh);
    }
    for (const m of [middle.solid, middle.bars]) {
      const seed = new THREE.Mesh(drawn(new Middle([0, -500, 0]).seed()), m);
      seed.name = 'fronts'; this.seeds.push(seed);
    }
    // When the last temporary wall leaves, Three forgets its shader.
    // Keep the layout with this city while all the real walls come and go.
    // The first submission has no triangles. Later pictures skip it entirely.
    const sample = new THREE.Mesh(toGeometry(joinMesh([{ x: 0, y: -500, z: 0, hx: 1, hy: 1, hz: 1 }], undefined, [0, 0, 0])), site.plain);
    sample.name = 'fronts, plain layout'; sample.receiveShadow = true;
    sample.geometry.setDrawRange(0, 0); sample.frustumCulled = false;
    sample.onAfterRender = () => { sample.visible = false; };
    this.seeds.push(sample); this.group.add(...this.seeds);
    for (const k of Object.keys(ROOM) as PoolName[]) this.pool(k); this.shared = new SharedMeshes(middle.solid, { shadow: true, name: 'fronts' }); this.bars = new SharedMeshes(middle.bars, { shadow: true, name: 'fronts, bars', vertices: 65_536, indices: 98_304 }); this.group.add(this.shared.group, this.bars.group); site.scene.add(this.group); (globalThis as { __fronts?: Fronts }).__fronts = this;
    this.worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data.wrong) console.warn('fronts:', data.wrong);
      if (data.n === 0) { this.ledges?.answer(data.eaves); return; }
      const w = this.waits.get(data.n); this.waits.delete(data.n); w?.(data);
    };
    this.worker.onerror = (e) => { console.error('the worker of the fronts did not start:', e.message); }; this.tells({ open: url, phone: site.phone, sills: EVERY.flatMap(c => c.interiors ?? []) });
    if (rock && !site.phone) this.asks((n) => ({ n, digs: rock }), ({ tiles }) => { this.dug = (tiles ?? []).map((t) => [t, placeOf(t, FINE)] as const); this.changes++; });
  }
  static async open(site: Site): Promise<Fronts> {
    const url = fileOf(now.city); if (!url) throw new Error(`no fronts for the city ${now.city}`);
    const ids = [...new Set(Object.values(SELLS).map((s) => s.word))], sky = weather(), { dirt } = site.wear;
    const [leaf, cloth, sail, ware, atlas] = await Promise.all([leafSheet(), clothSheet(), awningSheets(), goodsSheets(), boardAtlas(ids.map((id) => ({ id, at: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], wide: 1, tall: 1, glow: 0 }) satisfies Board))]);
    // (none of them goes through `site.lit`: that has only the districts' lamps, and a wall far from those stood dark blue beside warm concrete. They have the plain city's light, like all that stands round them)
    const skins = { walls: scanMaterial(site.wear.scans, dirt, sky), leaves: leafMaterial(leaf).material, washing: clothMaterial(cloth).material, awnings: awningMaterial(sail).material, goods: goodsMaterial(ware) };
    return new Fronts(site, new URL(url, location.href).href, skins, glassMaterial(sky), middleMaterials(sky), { atlas, mat: boardMaterial(atlas, dirt.noise, sky) }, new Worker(new URL('../../../fronts/worker.ts', import.meta.url), { type: 'module' }), ROCKS[`../fronts/${now.city}.rock`] && new URL(ROCKS[`../fronts/${now.city}.rock`]!, location.href).href);
  }
  private tells(w: Wish): void { this.worker.postMessage(w); }
  private asks(w: (n: number) => Wish, then: (a: Answer) => void): void { const n = ++this.n; this.waits.set(n, then); this.tells(w(n)); }

  stands(id: CellId, all: readonly Part[]): void {
    const parts = all.filter((p) => !TWICE.has(p.no)), was = this.cells.get(id);
    // Painted filters its fixed list when anything in this cell changes.
    // Keep the detailed walls and pending work if the houses are the same.
    if (was && parts.length === was.parts.length && parts.every((p, i) => p === was.parts[i])) return;
    this.ledges?.stands(id, parts.length > 0);
    this.changes++;
    const near = !!was?.near; if (was) this.lifts(id, was); const c: Cell = { parts, near: false, group: null, flat: null, tiles: [], turn: (was?.turn ?? 0) + 1 }; this.cells.set(id, c);
    this.tells({ stands: id, houses: parts.flatMap((p) => p.boxes.flatMap((b) => (isHouse(b) || isBoard(b) ? [[nameOf(b), b.paint!.tint, p.tint] as const] : []))) }); if (near) this.near(id, true);
  }
  near(id: CellId, yes: boolean): void {
    const c = this.cells.get(id); if (!c || c.near === yes) return; this.changes++; if (!yes) { this.lifts(id, c); return; } c.near = true; const { x, y, z } = cellMid(id), at: [number, number, number] = [x, y, z], boxes = c.parts.flatMap((p) => p.boxes);
    if (!boxes.length) return; c.group = new THREE.Group(); c.group.matrixAutoUpdate = false; c.group.name = `fronts ${id}`; this.group.add(c.group); this.lays(id, c, toGeometry(joinMesh(boxes, undefined, at)), at);
    const { turn } = c, rest = restOf(c.parts, at); this.asks((n) => ({ n, flat: id, at, rest }), ({ flat }) => { if (flat) this.ready.push(() => {
      if (this.ended || this.cells.get(id) !== c || !c.near || c.turn !== turn) return false;
      this.changes++; this.lays(id, c, bounded(drawn(flat.attrs)), at, flat); c.tiles = Object.keys(flat.parts); for (const t of c.tiles) if (this.tiles.get(t)?.is === 'in') c.flat!.without(t, true); this.took.flat = Math.max(this.took.flat, flat.attrs.index.length / 3); return true;
    }); });
  }
  /** cells the worker has made: they come in one a picture, and in that picture nothing else of mine does. False: it is no longer wanted */
  private readonly ready: (() => boolean)[] = [];
  /** all cells' walls: one set of buffers and one material, or each cost the processor a whole draw */ private readonly shared: SharedMeshes; private readonly bars: SharedMeshes; private readonly at = new THREE.Matrix4();
  /** a cell's walls, in place of those it had. `mine`: out of my worker; without it the plain city's boxes, until that has answered */
  private lays(id: CellId, c: Cell, g: THREE.BufferGeometry, at: readonly [number, number, number], mine?: Flat): void {
    c.flat?.end(); const n = g.index!.count, cut = (shared: SharedMeshes, q: THREE.BufferGeometry, { parts, fine }: Omit<Flat, 'attrs'>): Cut => { const all = q.index!.array.slice(); shared.add(id, q, this.at.makeTranslation(...at)); return new Cut(all.length, { only: (l) => shared.only(id, all, l), end: () => shared.remove(id) }, parts, fine, this.eye, this.site.phone ? .5 : 1); };
    if (mine) { this.ledges?.near(id, true); c.flat = cut(this.shared, g, mine); if (mine.bars) c.flat.bars = cut(this.bars, bounded(drawn(mine.bars.attrs)), mine.bars); return; }
    const mesh = new THREE.Mesh(g, this.site.plain); mesh.matrixAutoUpdate = false; mesh.receiveShadow = mesh.castShadow = true; mesh.position.set(...at as [number, number, number]); mesh.updateMatrix(); mesh.name = 'fronts, flat'; c.group!.add(mesh); mesh.updateMatrixWorld(true);
    // Its paint stays with the city. Retire the temporary mesh and its shadow entry when the finished front takes its place.
    c.flat = new Cut(n, { end: () => { mesh.removeFromParent(); ends(mesh); } }, {});
  }
  private lifts(id: CellId, c: Cell): void { this.ledges?.near(id, false); c.near = false; for (const [t, p] of this.tiles) if (c.tiles.includes(t) || p.made?.cells.includes(id)) this.drops(t, p); c.tiles = []; c.flat?.end(); c.group?.removeFromParent(); c.flat = null; c.group = null; }

  /** the small tiles that have windows in bare rock, and those of them that are in or asked for. They belong to no cell and to no larger tile: from farther off the rock's own shader draws them */
  private dug: readonly (readonly [Tile, Pick<Piece, 'low' | 'high'>])[] = []; private readonly rocks = new Map<Tile, Piece>();
  /** one of them comes in, or is asked for: then nothing else does in this picture */
  private rock(eye: THREE.Vector3): boolean {
    if (!this.dug.length) return false; for (const [t, p] of this.rocks) if (away(eye, p) > ROCK[1]) { this.leaves(p); this.rocks.delete(t); }
    let best: Tile | null = null, d0: number = ROCK[0];
    for (const p of this.rocks.values()) { if (p.is === 'made') { p.is = this.hangs(p) ? 'in' : 'broken'; return true; } if (p.is === 'asked') return false; }
    for (const [t, b] of this.dug) { if (b.low[1]! - eye.y > d0 || eye.y - b.high[1]! > d0 || b.low[0]! - eye.x > d0 || eye.x - b.high[0]! > d0) continue; const d = away(eye, b); if (d < d0 && !this.rocks.has(t)) { best = t; d0 = d; } }
    if (!best) return false; const id = best, p = pieceOf(id, FINE); this.rocks.set(id, p); this.asks((m) => ({ n: m, dug: id }), (a) => { if (this.ended || this.rocks.get(id) !== p) return; if (!a.made) { p.is = 'broken'; return; } p.made = a.made; p.is = 'made'; }); return true;
  }
  private readonly pools = new Map<PoolName, Pool>();
  private pool(k: PoolName): Pool { let q = this.pools.get(k); if (!q) { const [v, t] = ROOM[k], m = k === 'panes' ? this.glass : k === 'boards' ? this.boards.mat : this.skins[k]; this.pools.set(k, (q = new Pool(m, `fronts, ${k}`, this.site.phone ? v / 2 : v, this.site.phone ? t / 2 : t))); this.group.add(q.mesh); } return q; }
  /** what a worker made goes into the pools. False: there is no room for it, and nothing has changed */
  private hangs(p: Piece): boolean {
    const m = p.made!, put = (k: PoolName, geo: THREE.BufferGeometry, parts: Parts): boolean => { const pool = this.pool(k), is = pool.add(geo); if (is) p.in.push({ pool, is, parts }); return !!is; };
    const all = Object.entries(m.skins).every(([k, skin]) => put(k as SkinName, drawn(skin), k === 'walls' ? m.parts.walls : {})) && (!m.panes || put('panes', drawn(m.panes), m.parts.panes)) && (!m.boards.length || put('boards', boardMesh(m.boards, this.boards.atlas), m.parts.boards));
    if (!all) this.leaves(p); return all;
  }
  private leaves(p: Piece): void { for (const { pool, is } of p.in) pool.remove(is); p.in = []; }
  /** a smaller tile's stretches of a larger one are there, or left out */
  private shows(p: Piece, t: Tile, yes: boolean): void { for (const { pool, is, parts } of p.in) { const q = parts[t]; if (q?.[1]) pool.shows(is, q[0], q[1], yes); } }
  private comes(p: Piece, within?: Piece): void {
    if (!this.hangs(p)) { p.is = 'broken'; return; } p.is = 'in';
    if (within) this.shows(within, p.id, false); else for (const c of this.cells.values()) if (c.near) c.flat?.without(p.id, true);
  }
  private drops(t: Tile, p: Piece, within?: Piece): void {
    for (const [s, q] of p.small) this.drops(s, q, p); if (p.is === 'in') { if (within) this.shows(within, t, true); else for (const c of this.cells.values()) if (c.near) c.flat?.without(t, false); }
    this.leaves(p); (within ? within.small : this.tiles).delete(t);
  }
  private readonly eye = new THREE.Vector3(); private readonly asked = new THREE.Vector3(); private idle = false; /** how often a cell came, went or got its walls */ private changes = 0; private near2 = -1;
  /** something is on its way: for whoever waits until all stands */ get busy(): boolean { return this.waits.size > 0 || this.ready.length > 0 || this.comesNext; } private comesNext = false;
  /** once a picture: what is too far goes, and at most one piece comes in or is asked for */
  draw(eye: THREE.Vector3): void {
    this.eye.copy(eye);
    for (let f = this.ready.shift(); f; f = this.ready.shift()) if (f()) {
      this.idle = false;
      this.ledges?.draw(eye, false);
      return;
    }
    this.ledges?.draw(eye, this.waits.size === 0);
    // (hundreds of tiles are asked how far off they are: when nothing came of it, not again before the lens has gone a hand's breadth or a cell has changed)
    if (this.idle && this.waits.size === 0 && this.near2 === this.changes && eye.distanceToSquared(this.asked) < .04) return; this.idle = false; this.asked.copy(eye); this.near2 = this.changes;
    if (this.most === 'flat') return; if (!this.most && this.rock(eye)) return; const k = this.site.phone ? .5 : 1, asked = [...this.tiles.values()].some((p) => p.is === 'asked' || [...p.small.values()].some((q) => q.is === 'asked'));
    for (const [t, p] of this.tiles) { if (away(eye, p) > FAR[1] * k) { this.drops(t, p); continue; } for (const [s, q] of p.small) if (away(eye, q) > NEAR[1] * k) this.drops(s, q, p); }
    for (const c of this.cells.values()) if (c.flat?.looks(eye, k)) return;
    let best: { id: Tile; d: number; within?: Piece } | null = null; this.comesNext = true;
    for (const c of this.cells.values()) if (c.near) for (const id of c.tiles) if (!this.tiles.has(id)) { const d = away(eye, placeOf(id, COARSE)); if (d < FAR[0] * k && d < (best?.d ?? Infinity)) best = { id, d }; }
    for (const p of this.tiles.values()) {
      if (p.is === 'made' && p.made!.cells.every((id) => this.cells.get(id)?.near)) { this.comes(p); return; } if (p.is !== 'in' || this.most === 'far') continue;
      for (const q of p.small.values()) if (q.is === 'made') { this.comes(q, p); return; }
      for (const id of Object.keys(p.made!.parts.walls)) if (!p.small.has(id)) { const d = away(eye, placeOf(id, FINE)); if (d < NEAR[0] * k && d < (best?.d ?? Infinity)) best = { id, d, within: p }; }
    }
    this.comesNext = !!best || asked; this.idle = !best && !asked; if (!best || asked) return; const { id, within } = best, all = within ? within.small : this.tiles, p = pieceOf(id, within ? FINE : COARSE); all.set(id, p);
    this.asks((n) => (within ? { n, near: id } : { n, far: id }), (a) => { if (this.ended || all.get(id) !== p) return; if (!a.made) { p.is = 'broken'; return; } p.made = a.made; p.is = 'made'; this.took[within ? 'near' : 'far'] = a.ms; });
  }
  /** meshes and triangles that are in */
  get stats(): { draws: number; flat: number; near: number; pools: Record<string, number> } {
    const pools: Record<string, number> = {}; let flat = 0, near = 0, draws = 0; for (const [k, q] of this.pools) { pools[k] = q.triangles; near += q.triangles; if (q.mesh.visible) draws++; } for (const c of this.cells.values()) if (c.flat) { flat += c.flat.triangles + (c.flat.bars?.triangles ?? 0); draws += c.flat.bars ? 2 : 1; } return { draws, flat, near, pools };
  }
  end(): void { this.ended = true; this.worker.terminate(); this.ledges?.end(); for (const [t, p] of this.tiles) this.drops(t, p); for (const [id, c] of this.cells) this.lifts(id, c); for (const q of this.pools.values()) q.dispose(); this.shared.dispose(); this.bars.dispose(); for (const seed of this.seeds) ends(seed); this.group.removeFromParent(); }
}

/** the city's file has this lid of a shop twice in one place (its number there): two of them flicker */
const TWICE = new Set([368171]);
/** Of these boxes only what has no bays: the top and the underside of a house, the ends of a shop front too, and the others whole */
function restOf(all: readonly Part[], at: [number, number, number]): Rest {
  // (what leans is no room: it stays a plain box)
  const built = (p: Part): boolean => (p.kind === 'bay' || p.kind === 'wall block') && !p.rot, parts = all.filter((p) => !built(p)), stuck = all.filter(built).map((p) => [p.x, p.y, p.z, p.l, p.h, p.w, p.yaw, p.tint, p.no] as const);
  const boxes = parts.flatMap((p) => p.boxes), m = joinMesh(boxes, undefined, at), g = toGeometry(m), keep: number[] = [], rgb = new Uint32Array(m.pos.length / 3); let from = 0;
  for (const p of parts) for (const b of p.boxes) {
    // (each box is 24 corners and 36 numbers, face by face)
    const thin = isBoard(b) ? (b.hx < b.hz ? 2 : 0) : -1, a = 2 * Math.atan2(b.rot?.y ?? 0, b.rot?.w ?? 1), ux = Math.cos(a), uz = -Math.sin(a), plain = !isHouse(b) && thin < 0;
    for (let f = 0; f < 6; f++) { const c = m.idx[from + f * 6]!, v = c * 4, level = Math.abs(m.nrm[v + 1]!) > 100, alongX = Math.abs(m.nrm[v]! * ux + m.nrm[v + 2]! * uz) > 90; rgb.fill(p.tint, c, c + 4); if (plain || level || (thin === 0 && alongX) || (thin === 2 && !alongX)) for (let i = 0; i < 6; i++) keep.push(m.idx[from + f * 6 + i]!); }
    from += 36;
  }
  return { stuck, pos: m.pos, nrm: m.nrm, tone: g.attributes['tone']!.array as Uint8Array, index: new Uint32Array(keep), rgb };
}

export default paints({ kinds: ['house', 'back wall', 'shop', 'bay', 'wall block'], 
  // The worker and each near pool already use the phone tier. Keep the street visible
  // immediately through its flat walls while the closest bays are being fitted.
  opens: (site) => Fronts.open(site) });
