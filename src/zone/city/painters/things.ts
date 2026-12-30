// Awnings, tarpaulins, stalls, booths, roofs of tin, washing, flags, air boxes, drums and tanks over the whole city, in place of its plain boxes (src/zone/city/painted.ts). The forms are in src/things/.
//
// All of them stand in two objects, one a material (src/things/layers.ts), for good. Only which are shown, and in which form, is chosen anew when he has gone a little way. They are seen
// from much farther than the plain boxes were, which end with the cells round him. What stands right beside him is written into two more (src/things/near.ts), each one draw, whatever is in it.
// When there is no room there, the farthest of them keep their middle form.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { between } from '../../../core/breath';
import type { CellId } from '../../../core/space';
import { awningSheets } from '../../../look/green/leaf-material';
import { Shape } from '../../../look/parts/shape';
import { scanMaterial, weather } from '../../../look/scans/material';
import { SCANS } from '../../../look/scans/scans';
import { p as paint } from '../../../look/things/make';
import type { Kind } from '../../../page/kinds';
import { Cloth, clothSkin, givesWay, says, stepped, THROUGH } from '../../../things/cloth';
import { awning, tarp, tin, type Form, type Level } from '../../../things/forms';
import { NAMES, TRADES, type Shown } from '../../../things/goods';
import { sellsAt, shinesThrough } from '../../../things/lamps';
import { Layers } from '../../../things/layers';
import { joined, Near } from '../../../things/near';
import { raisedBed } from '../../../things/raised-beds';
import { shadeAt } from '../../../things/potters-shade';
import { RINGS, ringThings, type Own, type Placed } from '../../../things/ring';
import { OPEN_BACK, THIN_BACK } from '../../../things/turned';
import { airBox, crates, drum, flag, line, linen, washing } from '../../../things/small';
import { booth, stall, tentDye } from '../../../things/stall';
import type { Field } from '../../../things/wall';
import { Walls } from '../../../things/walls';
import { Prints, printSheet, printSkin, posted } from '../../../things/prints';
import FIELDS from '../../../things/walls.json';
import { HIGH, laid, LEFT, left, SORTS, tableTops } from '../../../things/tabletop';
import { paints, type Painter, type Part, type Site } from '../painted';

/** m from the eye: up to here the near form, the middle one, the far one. A phone sees each this much sooner end */
const ENDS = [15, 46, 170] as const, PHONE = 0.6, /** m he goes until they are chosen anew, and by how much a form is kept longer than it was begun */ STEP = 1.2, KEEPS = 1.08, /** m, a square of the ground plan that is asked for as one */ SQUARE = 32, VARIANTS = 3;
/** a middle form is a draw of its own: when no more than so many wear it, all of them farther than so many metres, they wear the far one, which is drawn anyway. (Not the tents: one looks down on those from the stairs) */ const FEW = 8, LONE = 26;
/** what a stall's middle form shows for sale from farther off than its `alike`: nobody tells one heap from another there, only their colours, and those are each stall's own. One draw for all trades */ const ALIKE = 'heaps';
/** the share of their strength with which lamps burn in the evening (pages/city/hours.ts); by noon next to none */ const BURNS = 0.75;
/** the lengths and widths each kind is drawn in; whatever stands in the city takes the nearest and is stretched to its own. `near`: m, its near form ends sooner than the others' (a stall's goods are thousands of triangles) */
interface Cut { /** a one-off shape, kept apart in both form caches */ address?: string; /** A close fitting can depend on a real post even when its distant silhouette is shared. */ closeAddress?: string; /** metres above the centre of its original box, all tiers */ offset?: number; /** m, it is drawn no farther */ far?: number; /** m: when all that sell the same are farther off, their middle form is the one of all trades */ alike?: number; /** m: its form is drawn this high and fitted to each one's own height. Without it a form has one height */ h?: number; /** how many variants near by, and farther off (else 3 and 1) */ many?: readonly [number, number]; near?: number; /** from afar it is a box of tin or a flat piece of cloth like all the others: one form for all of them */ far2?: 'box' | 'slab' | 'flat'; /** its middle form is this kind's */ like?: Kind; /** its paint is so much paler than its dye */ bright?: number; /** m, and its middle form goes on for longer: tents and stalls are looked down on from the stairs */ middle?: number; l: readonly number[]; w: readonly number[]; form(l: number, w: number, seed: number, level: Level, sells?: Shown): Form }
const STREET = (back: boolean): Cut => ({ near: 10, alike: 30, middle: 50, l: [1.77], w: [0.72], form: (l, w, seed, level, sells) => stall({ l, w, h: 0.9, foot: -0.625, hem: 0.14, roof: [l + 0.5, 1.35, 1.58], fringe: 0.22, back, hung: !back, thin: !back && THIN_BACK }, seed, level, sells) });
const OWN: Record<Own, Cut> = {
  /* (nothing hangs at its back: turned.ts) */ 'open stall': STREET(false),
  'crate stack': { far2: 'box', bright: 0.35, near: 9, middle: 34, far: 90, h: 0.84, l: [0.48], w: [0.4], form: (l, w, seed, level) => crates(l, 0.84, w, seed, level) },
  // (only in the mesh of what is beside him, so none of it is a draw: farther off the tables are bare. White stays white)
  'on a table': { bright: 0.235, near: 12, middle: 12, far: 12, h: HIGH, many: [SORTS, 1], l: [0.58, 0.78], w: [0.7], form: (_, w, seed, level) => laid(w, seed, level) },
  'left on a table': { bright: 0.235, near: 12, middle: 12, far: 12, h: HIGH, many: [LEFT, 1], l: [0.58, 0.78], w: [0.7], form: (_, __, seed, level) => left(seed, level) },
  line: { far2: 'box', near: 8, middle: 8, far: 60, h: 0.02, many: [1, 1], l: [4], w: [0.02], form: (l, w, _, level) => line(l, 0.02, w, level) },
};
const CUTS: Partial<Record<Kind, Cut>> = {
  awning: { l: [1.5, 2.4, 3.6, 5.3], w: [1.05], form: (l, w, seed, level) => awning(l, w, seed, level, { fringe: 0.24, drop: 0.26 }) },
  'porch cloth': { l: [2.5, 3.3, 4.8], w: [1.55], form: (l, w, seed, level) => tarp(l, w, seed + 40, level, 0.17) },
  'street stall': STREET(true),
  'market stall': { near: 9, middle: 32, l: [2.4], w: [1.5], form: (l, w, seed, level, sells) => stall({ l, w: w * 0.95, h: 0.8, foot: -0.55, roof: [2.8, 2.3, 2], fringe: 0.2, flat: true, striped: true }, seed + 7, level, sells) },
  tent: { near: 10, alike: 45, middle: 95, l: [3.2], w: [2.4], form: (l, w, seed, level, sells) => booth(l, 2.6, w, seed + 3, level, sells) },
  'lean-to': { far2: 'slab', h: 0.13, l: [1.9, 2.8, 4.2], w: [1.4, 2.4, 4.2], form: (l, w, seed, level) => tin(l, 0.13, w, seed, level) },
  'tin roof': { far2: 'slab', like: 'lean-to', h: 0.13, l: [1.2, 3, 5.6], w: [1.2, 3.4, 6], form: (l, w, seed, level) => tin(l, 0.13, w, seed + 5, level) },
  hood: { far2: 'slab', like: 'lean-to', h: 0.13, l: [1.9, 2.87], w: [0.7], form: (l, w, seed, level) => tin(l, 0.13, w, seed + 9, level) },
  washing: { far2: 'flat', near: 9, middle: 40, far: 120, h: 0.93, many: [8, 2], l: [0.5], w: [1], form: (l, _, seed, level) => washing(l, 0.93, seed, level) },
  pennant: { far2: 'flat', near: 8, middle: 34, far: 110, h: 0.76, many: [3, 1], l: [0.44], w: [1], form: (l, _, seed, level) => flag(l, 0.76, seed, level) },
  cloth: { far2: 'flat', like: 'pennant', near: 8, middle: 34, far: 110, h: 0.65, many: [3, 1], l: [0.3], w: [1], form: (l, _, seed, level) => flag(l, 0.65, seed, level) },
  'air box': { far2: 'box', bright: 1.5, near: 9, middle: 34, far: 130, h: 0.56, many: [2, 1], l: [0.82], w: [0.44], form: (l, w, seed, level) => airBox(l, 0.56, w, seed, level) },
  drum: { far2: 'box', near: 9, middle: 34, far: 100, h: 0.3, many: [2, 1], l: [0.6], w: [0.3], form: (l, w, seed, level) => drum(l, 0.3, w, seed, level, 2) },
  tank: { far2: 'box', near: 14, middle: 60, far: 170, h: 1.5, many: [2, 1], l: [1.8], w: [1.5], form: (l, w, seed, level) => drum(l, 1.5, w, seed + 5, level, 4) },
};
const SHEETS: Cut = {
  address: 'ward linen', l: [1.5], w: [1], h: 2.1, many: [5, 2], middle: 59, far: 196,
  form: (l, _, seed, level) => linen(l, 2.1, seed, level),
};
/** (a loose cloth that lies is a small tarpaulin) */ const cutOf = (p: Placed): [Kind | Own, Cut] => { const own = p.own ?? (p.kind === 'street stall' && OPEN_BACK.has(p.no) ? 'open stall' : undefined); if (own) return [own, OWN[own]];
  if (p.kind === 'cloth' && p.l >= 1.2 && p.h >= 2 && p.w <= .3) return ['cloth', SHEETS];
  if (p.kind === 'planter') return ['planter', raisedBed(p)]; if (p.kind === 'tent') { const shade = shadeAt(p); if (shade) return ['tent', shade]; } const kind = p.kind === 'cloth' && (p.h < 0.12 || p.w > 0.3) ? 'porch cloth' : p.kind; return [kind, CUTS[kind]!]; };
/** kinds whose cloth has no depth of its own: what stands in the city as a thin board */ const THIN = new Set<Kind | Own>(['washing', 'pennant', 'cloth']);
const SELLS = new Set<Kind | Own>(['street stall', 'open stall', 'market stall', 'tent']);
/** a form as it stands in the city: cloth with its goods and poles, or tin. -1: it has none of that */ interface Made { cloth: number; solid: number }
/** a near form */ interface Close { cloth: THREE.BufferGeometry | null; solid: THREE.BufferGeometry | null; /** so many of the solid's corners, its first, wear its paint: the rest are poles */ tin: number }
const NONE: Made = { cloth: -1, solid: -1 }, boxed = (skip?: string): Cut => ({ h: 1, l: [1], w: [1], form: () => { const tin = new Shape(); tin.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], paint('metal-sheet', [1, 1, 1], { grime: 0.85, turn: false }), skip ? { skip } : {}); return { tin }; } }), BOX = boxed(), /* (a roof of tin from afar: its two short ends are no wider than a dot) */ SLAB = boxed('xX');
/** the mean colour of a scan, for poles that are drawn in the cloths' material */ const mean = (scan: number): readonly number[] => SCANS[scan]?.mean ?? [1, 1, 1];
/** what sun and rain have left of a dye */ const faded = (c: THREE.Color): THREE.Color => { const g = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return c.lerp(new THREE.Color(g * 1.15, g, g * 0.8), 0.25); };
const turnOf = (p: Part): number => p.no * 7 + (p.no >> 5);
const nearest = (of: readonly number[], v: number): number => of.reduce((a, b) => (Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a));
/** the designer's colour as the plain city wears it (pages/city/look.ts) */
const dyeOf = (hex: number, by: number): THREE.Color => { const q = (v: number): number => Math.min(0.85, (v / 255) ** 2 * 1.2) * by; return new THREE.Color(q(hex >> 16), q((hex >> 8) & 255), q(hex & 255)); };
const WHITE = new THREE.Color(1, 1, 1);

/** One thing of the city: where it is, its place in the cloths and in the solids, its two forms from farther off, the one it has now (0: near), whether it stands there just now, its colours, and
 *  how many corners its near form has (null: nobody has drawn it yet) */
interface Thing { p: Placed; x: number; y: number; z: number; near: number; alike: number; middle: number; far: number; at: THREE.Matrix4; cloth: number; solid: number; forms: [Made, Made]; /** its middle form from `alike` on */ plain: Made; is: number; there: boolean; dyes: { cloth: THREE.Vector4; goods: THREE.Vector4; tin: THREE.Vector4 }; size: readonly [cloth: number, solid: number] | null }

/** corners and indices there is room for: `all`, the middle and far forms of the city; `near`, what stands right beside him, half of it on a phone */
export const ROOM = { all: { cloth: [48_000, 130_000], solid: [6_000, 14_000] }, near: { cloth: [36_000, 150_000], solid: [100_000, 215_000] }, /** and beside that for the dressed walls */ walls: { cloth: [8_000, 30_000], solid: [70_000, 160_000], prints: [9_000, 40_000] } };
/** near forms that are kept for the next one of their kind */ const KEPT = 48;
/** writes the thing's colours at its corners, in 256 steps of their root. A corner of its goods has its trade's */
const onCloth = (g: THREE.BufferGeometry, from: number, many: number, [dye, goods]: readonly THREE.Vector4[]): void => { const lit = g.getAttribute('aLit').array, own = g.getAttribute('aOwn') as THREE.BufferAttribute, root = (v: number): number => Math.sqrt(Math.min(1, v)); for (let k = from; k < from + many; k++) { const c = (lit[k * 4 + 1]! > 127 ? goods : dye)!; own.setXYZW(k, root(c.x), root(c.y), root(c.z), c.w / 2); } };
/** (its poles keep their colours: they were drawn after its tin, and have no share in its dye) */
const onSolid = (g: THREE.BufferGeometry, from: number, many: number, [tin]: readonly THREE.Vector4[]): void => { const t = g.getAttribute('aTint').array, c = [tin!.x, tin!.y, tin!.z]; for (let k = from; k < from + Math.min(many, tin!.w); k++) for (let i = 0; i < 3; i++) t[k * 4 + i] = Math.min(255, t[k * 4 + i]! * c[i]!); };

export class Things implements Painter {
  private readonly cloth: Layers; private readonly solid: Layers; private readonly nears: { cloth: Near; solid: Near }; /** what is flat on the dressed walls */ private readonly papers: Near; private readonly walls: Walls; private readonly forms = new Map<string, Made>(); private readonly close = new Map<string, Close>();
  private readonly by = new Map<number, Thing>(); private readonly squares = new Map<number, Thing[]>(); private readonly cells = new Map<CellId, readonly Part[]>(); private readonly was = new THREE.Vector3(1e9, 0, 0);
  /** forms and things that found no room */ full = 0; /** what is written into the near ones */ private readonly written = new Set<Thing>(); /** middle forms that were not worth a draw when it was last chosen */ private readonly lone = new Set<Made>();
  /** squares where everything stands far off or out of sight: what of it is shown in its far form, and how far he may go from there before anything in it can change */
  private readonly quiet = new Map<readonly Thing[], { eye: THREE.Vector3; room: number; far: readonly Thing[] }>(); /** how often somebody has told what stands there: what was read before that no longer counts */ private told = 0;
  private stale = true; private ended = false; /** cells that somebody has told of and that are not laid yet */ private readonly due = new Set<CellId>(); private lays: Promise<void> | null = null; /** things that are to be written into the near ones, the nearest first */ private wants: Thing[] = []; private draws: Promise<void> | null = null; private chooses: Promise<void> | null = null; /** a fault in one of the works between two pictures: said at the next one, so that the plain boxes come back (painted.ts) */ private broke: Error | null = null;
  constructor(private readonly site: Pick<Site, 'scene' | 'phone'>, skins: { cloth: THREE.Material; solid: THREE.Material; nearCloth: THREE.Material; nearSolid: THREE.Material; papers: THREE.Material }) {
    const room = ([vertices, indices]: number[], k = 1): { vertices: number; indices: number } => ({ vertices: vertices! * k, indices: indices! * k }), { all, near, walls } = ROOM, k = site.phone ? 0.5 : 1, more = (a: number[], b: number[]): number[] => a.map((v, i) => v * k + b[i]!);
    this.cloth = new Layers(skins.cloth, 24_000, room(all.cloth)); this.solid = new Layers(skins.solid, 24_000, room(all.solid)); this.cloth.name = 'tarpaulins and stalls of the city'; this.solid.name = 'tin of the city';
    const c = new Cloth(); c.box([0, 0, 0], [1, 1, 1]); const like = c.build(), own = like.getAttribute('position').count; like.setAttribute('aOwn', new THREE.BufferAttribute(new Uint8Array(own * 4), 4, true)); const s = BOX.form(1, 1, 0, 2).tin!.build();
    this.nears = {
      cloth: new Near(skins.nearCloth, { ...room(more(near.cloth, walls.cloth)), warm: site.phone }, like, onCloth),
      solid: new Near(skins.nearSolid, { ...room(more(near.solid, walls.solid)), warm: site.phone }, s, onSolid),
    };
    const flat = new Prints(); flat.puts('white', [0, 0, 0], 1, 1, 0);
    this.papers = new Near(skins.papers, { ...room(walls.prints), warm: site.phone }, flat.build(), () => posted(skins.papers));
    this.papers.name = 'papers on the walls'; this.papers.receiveShadow = true; site.scene.add(this.papers); this.walls = new Walls(this.nears.cloth, this.nears.solid, this.papers, FIELDS as unknown as Field[]); this.nears.cloth.name = 'stalls right beside him'; this.nears.solid.name = 'tin and poles right beside him';
    for (const m of [this.cloth, this.solid, this.nears.cloth, this.nears.solid]) { m.castShadow = m.receiveShadow = true; site.scene.add(m); }
  }
  /** what it is from farther off, drawn when the first thing asks for it, brought to a length and width of 1 m so that it can be stretched to any. Each that is in view is a draw of its own: so there are few */
  private formOf(p: Placed, level: 1 | 2, alike = false): Made {
    let [kind, cut] = cutOf(p); const far = level === 2 ? cut.far2 : undefined, sells = SELLS.has(kind) ? sellsAt(p.no, p.kind) : undefined; if (far) { kind = far === 'flat' ? 'pennant' : 'line'; cut = far === 'box' ? BOX : far === 'slab' ? SLAB : CUTS.pennant!; } else if (cut.like) { kind = cut.like; cut = CUTS[kind]!; }
    const long = cut.l[cut.l.length >> 1]!, wide = cut.w[cut.w.length >> 1]!, seed = level === 1 ? turnOf(p) % (cut.many?.[1] ?? 1) : 0, trade: Shown | undefined = level === 2 ? SELLS.has(kind) ? ALIKE : undefined : sells && alike ? ALIKE : sells, key = `${cut.address ?? far ?? kind} ${seed} ${level} ${trade ?? ''}`, had = this.forms.get(key); if (had) return had;
    const f = cut.form(long, wide, seed, level, trade), one = f.cloth ?? f.goods; if (one) { if (f.goods && f.goods !== one) one.adds(f.goods); if (f.frame) { const g = f.frame.build(); one.takes(g, mean); g.dispose(); } }
    const g = (one ?? f.tin!).build().scale(1 / long, 1 / (cut.h ?? 1), 1 / wide), into = one ? this.cloth : this.solid, fits = into.fits(g); if (!fits) this.full++; const is: Made = !fits ? NONE : one ? { cloth: into.form(g), solid: -1 } : { cloth: -1, solid: into.form(g) }; g.dispose(); this.forms.set(key, is); return is;
  }
  /** what it is right before him, with its own length, width and variant. The last few are kept */
  private *closeOf(p: Placed): Generator<undefined, Close> {
    const [kind, cut] = cutOf(p), long = nearest(cut.l, p.l), wide = nearest(cut.w, p.w), seed = turnOf(p) % (cut.many?.[0] ?? VARIANTS), sells = SELLS.has(kind) ? sellsAt(p.no, p.kind) : undefined, key = `${cut.closeAddress ?? cut.address ?? kind} ${long} ${wide} ${seed} ${sells ?? ''}`; let is = this.close.get(key); if (is) { this.close.delete(key); this.close.set(key, is); return is; }
    const f = cut.form(long, wide, seed, 0, sells), one = f.cloth ?? f.goods; yield; if (one && f.goods && f.goods !== one) one.adds(f.goods); const tin = f.tin?.points ?? 0, solid = f.tin && f.frame ? joined(f.tin.build(), f.frame.build()) : (f.tin ?? f.frame)?.build() ?? null; yield;
    const [c, s] = [one?.build() ?? null, solid].map((g) => g && (g.index?.count ? g.scale(1 / long, 1 / (cut.h ?? 1), 1 / wide) : null)) as [THREE.BufferGeometry | null, THREE.BufferGeometry | null];
    is = { cloth: c, solid: s, tin }; this.close.set(key, is); if (this.close.size > KEPT) { const [old, g] = this.close.entries().next().value!; g.cloth?.dispose(); g.solid?.dispose(); this.close.delete(old); } return is;
  }
  private puts(p: Placed): void {
    const [kind, cut] = cutOf(p), far = this.formOf(p, 2), first = this.formOf(p, 1), middle = first === NONE ? far : first, same = cut.alike ? this.formOf(p, 1, true) : middle, at = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y + (cut.offset ?? 0), p.z), p.rot ? new THREE.Quaternion(p.rot.x, p.rot.y, p.rot.z, p.rot.w) : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw), new THREE.Vector3(p.l, cut.h ? p.h : 1, THIN.has(kind) ? 1 : p.w));
    // (a stall's own box is its counter, and its roof has a paint of its own)
    /* Of a striped one, cream and a dye, the dye */ const roofs = p.dyes.filter((_, i) => p.boxes[i]!.paint?.as === 30 && p.boxes[i]!.hy < 0.1), strong = (hex: number): number => { const c = [hex >> 16, (hex >> 8) & 255, hex & 255]; return Math.max(...c) - Math.min(...c); }, over = roofs.reduce((a, b) => (strong(b) > strong(a) ? b : a), roofs[0] ?? p.tint), cloth = p.kind === 'tent' ? tentDye(p.no, over) : over, own = (p.no * 37) % 41 / 100, shade = 0.8 + own, sells = SELLS.has(p.kind) ? sellsAt(p.no, p.kind) : undefined, burns = !sells ? 0 : shinesThrough(p.no, p.kind) || (THIN_BACK && p.kind === 'street stall' && OPEN_BACK.has(p.no)) ? THROUGH : 0.8 + own, dye = faded(dyeOf(cloth, shade * 1.15)), tin = dyeOf(p.tint, shade * 5 * (cut.bright ?? 1)), /* (more than twice its scan no corner can say: near.ts) */ most = Math.max(1, Math.max(tin.r, tin.g, tin.b) / 1.6), sold = sells ? TRADES[sells] : dye.toArray();
    for (const k of ['r', 'g', 'b'] as const) { dye[k] = stepped(dye[k]); tin[k] /= most; } const is = middle.cloth >= 0 || far.cloth >= 0;
    const t: Thing = { p, x: p.x, y: p.y, z: p.z, near: cut.near ?? ENDS[0], alike: cut.alike ?? Infinity, middle: cut.middle ?? ENDS[1], far: cut.far ?? ENDS[2], at, cloth: is ? this.cloth.stand(at, dye, says(burns, sells ? NAMES.indexOf(sells) + 1 : 0)) : -1, solid: is ? -1 : this.solid.stand(at, tin), forms: [middle, far], plain: same === NONE ? middle : same, is: -1, there: false, dyes: { cloth: new THREE.Vector4(dye.r, dye.g, dye.b, burns), goods: new THREE.Vector4(sold[0], sold[1], sold[2], burns), tin: new THREE.Vector4(tin.r, tin.g, tin.b, 0) }, size: null }, sq = this.square(p.x, p.z), l = this.squares.get(sq); this.by.set(p.no, t); if (l) l.push(t); else this.squares.set(sq, [t]);
  }
  private square(x: number, z: number): number { return Math.floor((x + 512) / SQUARE) * 64 + Math.floor((z + 512) / SQUARE); }
  /** A few in each picture: 17,000 things in one go took a fifth of a second */
  stands(id: CellId, parts: readonly Part[]): void {
    const had = this.cells.get(id); if (had && had.length === parts.length && parts.every((p, i) => p.no === had[i]!.no)) return; // (a district came that takes nothing of these away)
    this.quiet.clear(); this.told++; for (const p of had ?? []) { const t = this.by.get(p.no); if (t) t.there = false; }
    this.cells.set(id, parts); this.stale = true; let all = true; for (const p of parts) { const t = this.by.get(p.no); if (t) t.there = true; else all = false; } if (all) return;
    this.due.add(id); this.lays ??= this.lay();
  }
  /** (all cells are told of in one go at the start: it begins when that is over, and goes on until nobody has told of another) */
  private async lay(): Promise<void> { await Promise.resolve(); try { while (this.due.size && !this.ended) await between(this.laying()); } catch (e) { this.broke = e as Error; } this.lays = null; }
  private *laying(): Generator<undefined, void> {
    let n = 0; while (this.due.size) {
      const id = this.due.values().next().value!; this.due.delete(id);
      for (const p of this.cells.get(id) ?? []) { if (this.ended) return; if (this.by.has(p.no)) continue; this.puts(p); if (++n % 40 === 0) yield; }
      // (what he was told of last counts: in the pictures between, a district may have taken some of them away)
      for (const p of this.cells.get(id) ?? []) { const t = this.by.get(p.no); if (t) t.there = true; else this.due.add(id); } this.stale = true; this.quiet.clear(); this.told++;
    }
  }
  near(): void { /* it is seen from afar as well, where the plain city shows none of it */ }
  draw(eye: THREE.Vector3): void {
    if (this.broke) throw this.broke; this.walls.draw(eye); if (this.chooses || (!this.stale && eye.distanceToSquared(this.was) < STEP * STEP)) return; this.was.copy(eye); this.stale = false;
    this.chooses = between(this.choosing(eye.clone())).catch((e: unknown) => { this.broke = e as Error; }).finally(() => { this.chooses = null; });
  }
  /** which are shown and in which form: some thousands in each picture. What was chosen last is drawn until this is done */
  private *choosing(eye: THREE.Vector3): Generator<undefined, void> {
    const k = this.site.phone ? PHONE : 1, far = ENDS[2] * k, keeps = KEEPS * KEEPS, sq = (v: number): number => Math.floor((v + 512) / SQUARE), close: { t: Thing; d: number }[] = [], shows = (t: Thing, m: Made): void => { if (m.cloth >= 0) this.cloth.shows(t.cloth, m.cloth); if (m.solid >= 0) this.solid.shows(t.solid, m.solid); }; let n = 0; this.cloth.begins(); this.solid.begins();
    const middles = new Map<Made, { d: number; all: Thing[] }>(), wears = (t: Thing, d: number): void => { const e = middles.get(t.forms[0]); if (e) { e.d = Math.min(e.d, d); e.all.push(t); } else middles.set(t.forms[0], { d, all: [t] }); };
    const lists: (readonly Thing[])[] = []; for (let i = sq(eye.x - far); i <= sq(eye.x + far); i++) for (let j = sq(eye.z - far); j <= sq(eye.z + far); j++) { const l = this.squares.get(i * 64 + j); if (l) lists.push(l); }
    for (const l of lists) { const still = this.quiet.get(l), { told } = this; if (still && eye.distanceTo(still.eye) < still.room) { for (const t of still.far) shows(t, t.forms[1]); continue; } const lies: Thing[] = []; let calm = Infinity; for (const t of l) {
      if (++n % 1500 === 0) { yield; if (this.ended) return; }
      if (!t.there) { t.is = -1; continue; } const d = (t.x - eye.x) ** 2 + (t.y - eye.y) ** 2 + (t.z - eye.z) ** 2, was = t.is, h = (l: number): number => (was >= 0 && was <= l ? keeps : 1);
      t.is = d < (t.near * k) ** 2 * h(0) ? 0 : d < (t.middle * k) ** 2 * h(1) ? 1 : d < (t.far * k) ** 2 * h(2) ? 2 : -1; if (t.is === 0) close.push({ t, d }); else if (t.is === 1) wears(t, d); else if (t.is === 2) { shows(t, t.forms[1]); lies.push(t); }
      const m = Math.sqrt(d), most = Math.max(t.near, t.middle) * k; calm = Math.min(calm, t.is === 2 ? Math.min(m - most, t.far * k * KEEPS - m) : t.is < 0 ? m - Math.max(most, t.far * k) : 0);
    } if ((calm -= .001) > 0 && told === this.told) this.quiet.set(l, { eye: eye.clone(), room: calm, far: lies }); else this.quiet.delete(l); }
    // the nearest come first, and whoever finds the room taken keeps the middle form. (A thing that is to be written keeps it as well until it is)
    close.sort((a, b) => a.d - b.d); const room = ROOM.near, half = this.site.phone ? 0.5 : 1; let cloths = room.cloth[0]! * half * 0.9, solids = room.solid[0]! * half * 0.9; const wants: Thing[] = [], keep = new Set<Thing>();
    for (const { t, d } of close) { const [c, q] = t.size ?? [800, 1200]; if (cloths < c || solids < q) { wears(t, d); continue; } cloths -= c; solids -= q; keep.add(t); if (!this.written.has(t)) { wants.push(t); wears(t, d); } }
    for (const [m, { d, all }] of middles) { const lone = all.length <= FEW && all[0]!.p.kind !== 'tent' && d > (LONE * k * (this.lone.has(m) ? 1 : KEEPS)) ** 2; if (lone) this.lone.add(m); else this.lone.delete(m); const alike = d > (all[0]!.alike * k) ** 2; for (const t of all) shows(t, lone ? t.forms[1] : alike ? t.plain : m); }
    yield; if (this.ended) return; this.cloth.ends(); this.solid.ends(); for (const t of this.written) if (!keep.has(t) || !t.there) { this.nears.cloth.drops(t.p.no); this.nears.solid.drops(t.p.no); this.written.delete(t); }
    this.wants = wants; if (wants.length) this.draws ??= this.drawing();
  }
  /** the near things that are asked for, in the share of a picture that all such work has together: drawn in one turn, written in the next */
  private async drawing(): Promise<void> {
    await Promise.resolve(); const me = this, { cloth, solid } = this.nears; let any = false;
    await between((function* () {
      for (let t = me.wants.shift(); t; t = me.wants.shift()) {
        if (me.ended) return; if (!t.there || me.written.has(t)) continue; const f = yield* me.closeOf(t.p), { dyes, p, at } = t; t.size = [f.cloth?.getAttribute('position').count ?? 0, f.solid?.getAttribute('position').count ?? 0]; yield; if (me.ended) return; dyes.tin.w = f.tin;
        if (f.cloth && !cloth.puts(p.no, f.cloth, at, [dyes.cloth, dyes.goods])) { me.full++; continue; } yield; if (f.solid && !solid.puts(p.no, f.solid, at, [dyes.tin])) { me.full++; cloth.drops(p.no); continue; } me.written.add(t); any = true; yield;
      }
    })()).catch((e: unknown) => { this.broke = e as Error; }); this.draws = null; if (any) this.stale = true;
  }
  /** for whoever measures */
  get stats(): { objects: number; calls: number; triangles: number; things: number; near: number; middle: number; far: number; forms: number } {
    const n = [0, 0, 0]; for (const t of this.by.values()) if (t.there && t.is >= 0) n[t.is]!++; const both = [this.cloth, this.solid], nears = [this.nears.cloth, this.nears.solid]; return { objects: both.filter((m) => m.visible).length + 2, calls: this.cloth.draws + this.solid.draws + 2, triangles: [...both, ...nears].reduce((n, m) => n + m.triangles, 0), things: this.by.size, near: n[0]!, middle: n[1]!, far: n[2]!, forms: this.forms.size };
  }
  end(): void { this.ended = true; this.walls.end(); for (const m of [this.cloth, this.solid]) { m.removeFromParent(); m.dispose(); (m.material as THREE.Material).dispose(); } for (const m of [this.nears.cloth, this.nears.solid]) { m.removeFromParent(); m.geometry.dispose(); } this.nears.cloth.material.dispose(); this.papers.removeFromParent(); this.papers.geometry.dispose(); this.papers.material.dispose(); if (this.nears.solid.material !== this.solid.material) this.nears.solid.material.dispose(); for (const f of this.close.values()) { f.cloth?.dispose(); f.solid?.dispose(); } }
}
export default paints({
  kinds: [...Object.keys(CUTS) as Kind[], 'planter'],
  opens: async (site) => { const [sheets, papers] = await Promise.all([awningSheets(), printSheet()]), burns = uniform(BURNS), trades = NAMES.map((t) => TRADES[t]), tin = scanMaterial(site.wear.scans, site.wear.dirt, weather()), close = scanMaterial(site.wear.scans, site.wear.dirt, weather(), { mirror: undefined }), things = new Things(site, { cloth: clothSkin(sheets, burns, trades), solid: tin, nearCloth: clothSkin(sheets, burns, trades, true), nearSolid: close, papers: printSkin(papers, site.wear.dirt.noise, site.phone) }); givesWay(close); things.stands(RINGS, [...ringThings().filter((p) => p.kind !== 'sign'), ...tableTops()]); return things; },
});
