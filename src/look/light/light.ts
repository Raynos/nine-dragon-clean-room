// The city's light as one light of three.js: add it to a scene once, and every standard node material is lit by the two grids,
// the sky and the nearest 128 lamps. It adds no draws. What it knows about the hour and the power comes from uniforms.
import { did } from '../../core/works';
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { abs, cameraPosition, clamp, dot, float, length, max, mix, normalize, positionWorld, pow, smoothstep, sqrt, vec3, vec4 } from '../tsl';
import { diffuseColor, normalViewGeometry, normalWorld, normalWorldGeometry, positionViewDirection, roughness, vertexStage as stage } from 'three/tsl';
import { LAMP, type Sun } from './bake';
import { burning } from './hours';
import { Grids, PHONE, FINE, COARSE } from './grids';
import { linesBurn, linesFollow } from './lines';
import { Near, NEAREST } from './near';
import type { Ask } from './worker';
import type { Roofs } from './roofs';
import type { Firelight } from './firelight';
import { atOnce } from '../../core/breath';
import { joined, wallRows, type Turned } from './boxes';
import { sendWalls, type SentWalls } from './wall-changes';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** a lamp, a sign or a lit room, as src/look/parts/shape.ts lists them. `circuit` is the street whose power it hangs on. */
export interface Source { at: readonly [number, number, number]; colour: readonly [number, number, number]; power: number; reach: number; circuit?: number; /** It hangs in a room that no daylight reaches, and burns by day too. Left out: the baker goes by the sky round it, in cells of 5 m, and takes a deep room for the street before it. Not for making a street prettier at noon */ inside?: true; /** only the four nearest of these burn as real lamps (near.ts, FEW) */ few?: true }
/** how much of its power each lamp has at this hour: `open` is the sky round it (Baker.open), `day` the day's brightness */
export const burnsAt = (lamps: readonly Source[], open: ArrayLike<number>, day: number): Float32Array => Float32Array.from(open, (o, i) => (lamps[i]?.inside ? 1 : burning(o, day)));
export function pack(all: readonly Source[]): Float32Array {
  const out = new Float32Array(all.length * 8);
  for (let i = 0; i < all.length; i++) {
    const { at, reach, colour, power, circuit = 0 } = all[i]!, k = i * 8;
    out[k] = at[0]; out[k + 1] = at[1]; out[k + 2] = at[2]; out[k + 3] = reach;
    out[k + 4] = colour[0] * power; out[k + 5] = colour[1] * power; out[k + 6] = colour[2] * power; out[k + 7] = circuit;
  }
  return out;
}
interface Ready { rows: Float32Array[]; /** the walls that stand askew (round.ts) */ walls: Float32Array }
function* listedWalls(solids: readonly Turned[]): Generator<undefined, Ready> {
  const turns: Float32Array[] = [], rows = yield* wallRows(solids, turns);
  yield;
  return { rows, walls: joined(turns) };
}
/** a lamp's name is its place. Written once for each: there are thousands, and nearly all of them are in the next list too */ const spots = new WeakMap<Source, string>(), spot = (l: Source): string => { let s = spots.get(l); if (s === undefined) spots.set(l, (s = l.at.join())); return s; };

/** what a thing gives back (what falls on it times its colour) from which on it needs no help */ const DARKEST = .2;
/** Whoever has come into the place (`userData.guest`) is never a black shape, wherever he stands. Until 25 December 2026 people got .36 of the shade's floor and nothing else: on every stair and way between
 *  two districts' lamps the hero was a hole in the picture. `fill`: so much of the light that the plain city's walls get there (`CityLight.plain`) falls on him too; `floor`: so many times the shade's floor, where
 *  there is no light at all; `rim`: so much of the light behind him runs along his outline; `least`: and so many times the shade's floor along it, where nothing shines behind him */
export const FOLK = { fill: .6, floor: .8, rim: 4, least: .8 } as const;
/** and in a talk or a film, whose faces were each lit by hand: as good as nothing but the old floor */ export const FILMED = { fill: 0, floor: .3, rim: 0, least: 0 } as const;
/** so much light of the lamps near a body, and its fill and floor begin to give way; so much, and they are gone. In a talk or a film (`filmed`, the third number) the floor stays: its faces were lit by hand, floor and all */ export const YIELDS = [4, 16] as const;
/** fill, floor, rim, least: 0 in a street, 1 in a talk or a film */ export const folkAt = (much: number): [number, number, number, number] => (['fill', 'floor', 'rim', 'least'] as const).map((k) => FOLK[k] + (FILMED[k] - FOLK[k]) * much) as [number, number, number, number];
/** (by its strongest colour: by its brightness navy counts as next to nothing, and shone like paint) cloth this dark still shows half of that light, so a black hat has a shape and white linen gets hardly more */ const DYED = .06; /** and this part of what falls on them, for the darkest cloth (none where there is no fill: in talks and films) */ const DYES = .18;
/** what is left of the light from everywhere on the side turned away from the lamp beside him */ const AWAY = .35;
const vertexStage = stage as N;
/** 0 inside a collar, where no light from behind reaches (hero/materials.ts) */ const open = (m: { openNode?: N } | null): N => m?.openNode ?? float(1);
/** which way the body itself faces there, without its folds and its weave */ const smooth = (m: { smoothNode?: N } | null): N => m?.smoothNode ?? normalViewGeometry;
/** the sky's part of the rim, against the lamps': a white line all round him belongs to no lamp */ const SKYLIT = .35; /** the brightest an outline burns, where a white wall under a lamp gives back about 1 */ const MOST = .2; /** and the plain city's lamps count so much more there: spread over cells of 4 m they are pale */ const BAKED = 2.5;
/** m out from the body, where the light of each of its sides is read */ const OUT = 2;
/** the plain city's air beside each corner of a body: lamps, and the open sky. No read in any dot of the picture, and no edge where one district's light ends */
const cornerAir = (plain: NonNullable<CityLight['plain']>, p: N, /** a body of flat faces has no roundness at its corners: over its head, then */ flat: boolean): N => { const { lamps, open } = plain.air(p.add(flat ? vec3(0, OUT, 0) : (normalWorldGeometry as N).mul(OUT))); return vertexStage(vec4(lamps, open)); };
class CityLightNode extends (THREE as N).AnalyticLightNode {
  static get type(): string { return 'CityLightNode'; }
  setup(builder: N): void {
    let outline: N = null, even: N = null, extra: N = null, filled: N = null; const from: N = vec4(0).toVar(), burns: N = vec3(0).toVar(), guest = !!builder.material?.userData.guest, { plain } = (this as N).light as CityLight; const { grids, near, sky, ground, gain, thrown, round, shine, lift, fill, wide, shade, parts, mirrored, folk } = (this as N).light as CityLight, { context } = builder, n: N = normalWorld, p: N = positionWorld;
    context.reflectedLight.directDiffuse.toStack(); context.reflectedLight.directSpecular.toStack();
    if (parts.grid) {
      const g = grids.read(p, n), up: N = n.y.mul(0.5).add(0.5), all: N = mix(ground, sky, up).mul(mix(g.sky, sqrt(max(g.sky, 0)), (fill as N).mul(.5)).mul((lift as N).x).add((lift as N).y).add((fill as N).mul(.05)));
      const here: N = g.lamps.mul(near.rest(p)).mul(gain).add(g.bounce.mul(thrown)).add(g.back.mul(round)).add(all);
      // (between two districts the walls stand in the plain city's own light, and only in that. Whoever stands before them gets as much of it as they do: he had none, and was a black hole before a pale wall)
      const side4: N = guest && plain ? cornerAir(plain, p, !!builder.isFlatShading()) : null, more: N = guest && plain ? max(plain.falls({ lamps: side4.xyz, open: side4.w }, n, true).mul((folk as N).x).mul(clamp((sky as N).b.mul(4), 0, 1)).sub(here), 0).toVar() : null, comes: N = more ? here.add(more).toVar() : here;
      // (the darkest a thing may look, whatever its colour and whatever falls on it: cool, a little less from below and on every second side, or a corner has no edge. In a room the sky is 0, and this with it)
      const grey: N = vec3(.3, .55, .15), own: N = dot((diffuseColor as N).rgb, grey), none: N = smoothstep(0, DARKEST, dot(comes, grey).mul(own)).oneMinus(), outside: N = clamp((sky as N).b.mul(4), 0, 1), side: N = n.y.mul(.2).add(n.x.mul(.16)).add(n.z.mul(.09)).add(.8);
      if (guest) { even = more ? here : comes; filled = more; } else context.irradiance.addAssign(comes);
      // (laid on as if a lamp threw it: soaked ground lets hardly any of the sky in, and stayed black)
      if (!guest) context.reflectedLight.directDiffuse.addAssign((shade as N).mul(none).mul(outside).mul(side).div(own.add(.03)).mul((diffuseColor as N).rgb).div(Math.PI));
      // what a wet face mirrors when no true mirror is there: the light of the air along the way it looks, soft
      const eye: N = normalize(p.sub(cameraPosition)), r: N = eye.sub(n.mul(dot(eye, n).mul(2))), one = grids.air(p.add(r.mul(2.6))), two = grids.air(p.add(r.mul(7.5)));
      if (guest) {
        // (what the air holds along the way each face mirrors: on what turns to the lens the light before him, along his outline the light behind him. No read more than everybody has)
        const f: N = folk, above: N = n.y.mul(.5).add(.5);
        const dye: N = (diffuseColor as N).rgb, most: N = max(max(dye.r, dye.g), dye.b), dull: N = mix(vec3(own), dye, .92), dim: N = shade, form: N = above.mul(.62).add(n.x.mul(.14)).add(n.z.mul(.08)).add(.5);
        extra = (dim.mul(outside.mul(.4).add(.6)).mul(none).add(comes.mul(DYES).mul(f.x.mul(2).clamp(0, 1))).mul(f.y).mul(form).div(most.add(DYED)).mul(dull).div(Math.PI)).toVar();
        // (along the outline by the body's own roundness, not by its folds: they would shine like foil. Near the lens hardly any, or a face in a talk is drawn round)
        const turn: N = abs(dot(normalize(smooth(builder.material)), positionViewDirection as N)).oneMinus(), line: N = pow(turn, 4).mul(above.mul(.7).add(.3)).mul(smoothstep(1.2, 4, length(p.sub(cameraPosition))).mul(.85).add(.15)).mul(open(builder.material)).toVar(); outline = line;
        burns.addAssign(max(two.light.mul(gain), side4 ? side4.xyz.mul(BAKED) : 0).mul(f.z).add(sky.mul(side4 ? max(two.sky, side4.w) : two.sky).mul(f.z).mul(SKYLIT)).add(dim.mul(f.w)).mul(line).div(Math.PI));
      }
      const soft: N = mirrored ? float(1).sub(mirrored(p).mul(clamp(n.y, 0, 1))) : float(1);
      context.radiance.addAssign(one.light.mul(0.45).add(two.light.mul(0.55)).mul(shine.div(Math.PI)).mul(mix(float(1), float(0.6), roughness as N)).add(sky.mul(two.sky.mul((wide as N).x).mul(clamp(r.y.mul(1.5).add((wide as N).y), 0, 1)).div(Math.PI))).mul(soft));
    }
    // Bodies already test a ray to each flare and have their own cloth response.
    if (!guest && plain?.firelight) context.irradiance.addAssign(plain.firelight.falls(p, n));
    if (parts.near) near.each(p, (way, colour) => {
      builder.lightsNode.setupDirectLight(builder, this, { lightDirection: way.transformDirection(cameraView()), lightColor: colour });
      // (a lamp behind him burns along his edge in its own colour)
      if (guest) { const much: N = dot(colour, vec3(.3, .55, .15)); from.addAssign(vec4(way.mul(much), much)); }
      if (outline) burns.addAssign(colour.mul(outline).mul(smoothstep(.1, -.7, dot(way, normalize(cameraPosition.sub(p))))).mul((folk as N).z).div(Math.PI));
    });
    // (what comes from everywhere fell as strongly on the side turned away from the lamp as on the other: he was flat, and looked powdered. Where a lamp stands by him his far side keeps AWAY of it. Without one, or with
    //  lamps all round, nothing changes)
    if (even) {
      const long: N = length(from.xyz), one: N = long.div(from.w.add(1e-3)).mul(smoothstep(.05, .6, from.w)), lit: N = mix(float(1), mix(float(AWAY), 1, smoothstep(-.55, .5, dot(n, from.xyz.div(long.add(1e-3))))), one).toVar();
      // (and what he is given against the dark gives way to the lamps that really stand by him: laid on top of them he was pale in the middle of a lit market, 25 December 2026)
      const y: N = (this as N).light.yields, gives: N = smoothstep(y.x, y.y, from.w).oneMinus().toVar();
      context.irradiance.addAssign((filled ? even.add(filled.mul(gives)) : even).mul(lit)); if (extra) context.reflectedLight.directDiffuse.addAssign(extra.mul(max(gives, y.z)).mul(lit));
    }
    // (among twenty lamps their edges burnt white: together they give no more than MOST. And a small figure is all edge)
    // Close street faces can reuse the incident light above. Other materials
    // keep precisely the same lighting graph.
    if (guest && parts.near && builder.material.scatterNode) context.reflectedLight.directSpecular.addAssign(builder.material.scatterNode(from));
    if (outline) context.reflectedLight.directSpecular.addAssign(burns.div(max(max(burns.r, burns.g), burns.b).div(MOST).add(1)).mul(smoothstep(20, 5, length(p.sub(cameraPosition))).mul(.88).add(.12)));
  }
}
import { SureWorker } from '../../core/sure-worker';
import { cameraViewMatrix } from '../tsl';
const cameraView = (): N => cameraViewMatrix;

/** cells: so far from the fine grid's middle it still stays. It reaches 7 cells farther than it is read (Grid.follow), so nothing is lost by it */
const STAYS = 4.2;
/** he sees the game, and no cover is over it: only then does the slow thread rest */
const seen = (): boolean => typeof document !== 'undefined' && document.documentElement.dataset.shown === 'yes' && !document.body.classList.contains('loading');

export interface LightOpts { phone?: boolean; /** the height of the wide grid's middle, m: 0 without it */ middle?: number; most?: number; parts?: Partial<Record<'grid' | 'near', boolean>> }

export class CityLight extends THREE.Light {
  readonly grids: Grids; readonly near: Near; private readonly worker: SureWorker;
  /** a second worker for what cannot wait two seconds behind a bake: what a new lamp sees, and where the rain lands */
  /** shade maps and rain, which can't wait for a bake: a thread of its own on a computer, the same one on a phone (worker.ts, `aside`) */ private readonly quick: Pick<SureWorker, 'postMessage' | 'terminate'>;
  /** the sky's light on a face turned up, and what comes from below; the grids' and the soft mirror's gain */
  readonly sky = common(new THREE.Color(0.1, 0.16, 0.26)); readonly ground = common(new THREE.Color(0.02, 0.03, 0.04)); readonly gain = common(0.4); /** the same for light that walls throw back, from one side and from all round: more by day (hours.ts) */ readonly thrown = common(0.4); readonly round = common(new THREE.Color(0, 0, 0)); readonly shine = common(0.4);
  /** the open sky's part on every face: times this, and at least so much of it, so that no wall sinks to black */
  readonly lift = common(new THREE.Vector2(1, 0));
  /** what a thing in the deepest shade gives back at least: 10 m into the dark one still tells wall, door and man apart. Black: nothing (the missions' own places are lit by hand) */
  readonly shade = common(new THREE.Color(0, 0, 0));
  /** The plain city's own light (pages/city/day.ts), set before anybody is drawn; null: there is no plain city round this place. TSL. `air`: the lamps' light and the share of open sky at a place, one read;
   *  `falls`: what of it falls on a face that looks along `n`. Bodies read it once a corner, a step out along their own roundness, so that each side has the light of its side */
  plain: { firelight?: Firelight; air(p: N): { lamps: N; open: N }; falls(air: { lamps: N; open: N }, n: N, somebody?: boolean): N } | null = null;
  /** what falls on people beside the lamps, wherever they stand (FOLK): fill, floor, rim, least rim */ readonly folk = common(new THREE.Vector4(...folkAt(0)));
  /** when they give way to the lamps beside somebody (YIELDS) */ readonly yields = common(new THREE.Vector3(...YIELDS, 0));
  /** 0: a street; 1: a talk or a film (FILMED) */ filmed(much: number): void { (this.folk.value as THREE.Vector4).set(...folkAt(much)); (this.yields.value as THREE.Vector3).z = much; }
  /** at least so much of the sky at this hour (hour-light.ts), whatever the eye is used to */
  least = 0;
  /** 0 by evening and night, 1 in full day: more sky gets in where only a little of it is seen, as under an awning or in the front of a shop. The open ground gains nothing.
   *  And a twentieth of the sky everywhere, since an open shop lies inside its house, where these grids know of no sky at all (a room he is in holds the sky at 0, zone/city/indoors.ts).
   *  Damp ground gives back its whole share of the sky too (material.ts `day`) */
  readonly fill = common(0);
  /** the sky in a wet sheen: times this, and how far below level a face may look and still mirror some (0.25: a little) */
  readonly wide = common(new THREE.Vector2(1, 0.25));
  readonly parts: Record<'grid' | 'near', boolean>;
  /** TSL: 1 where a true mirror shows what a face mirrors (mirror.ts). Set it before the first frame. */
  mirrored?: (p: N) => N;
  sun: Sun = { dir: [0.3, 0.9, 0.2], colour: [0, 0, 0] };
  /** by circuit, 0 to 1 */
  power: Float32Array = new Float32Array(256).fill(1);
  /** by lamp, 0 to 1: put out where the day is bright (hours.ts). `daylight` settles it by the hour */
  burns: Float32Array; private open: Float32Array | null = null; readonly day = common(0);
  /** By lamp, 0 to 1 and more: what somebody has made of it. Lit or put out by hand (`level`); a carried one is not in the grids at all (`carry`, until `putDown`) */
  private levels: Float32Array; private held: Uint8Array;
  /** Somebody lights this lamp or puts it out. `grids`: they are made again with it, half a second later; not for what only flickers */
  level(lamp: number, much: number, grids = false): void { this.levels[lamp] = much; if (grids && !this.held[lamp]) this.again(); }
  /** Somebody carries this lamp and is here now. The first time it goes out of the grids, where its glow would stay behind */
  carry(lamp: number, x: number, y: number, z: number): void { if (!this.held[lamp]) { this.held[lamp] = 1; this.again(); } this.near.move(lamp, x, y, z); }
  /** It was put down where it is now, and lights from afar again. Both workers hear its new place before the next bake */
  putDown(lamp: number): void { if (!this.held[lamp]) return; this.held[lamp] = 0; this.send({ do: 'set', lamp, at: this.near.at(lamp) }); this.near.putDown(lamp); this.again(); }
  daylight(day: number): void { this.day.value = day; this.settle(); }
  private settle(): void {
    if (!this.open) return; let most = 0; const now = burnsAt(this.lamps, this.open, this.day.value as number); for (let i = 0; i < now.length; i++) most = Math.max(most, Math.abs(now[i] - this.burns[i]));
    linesBurn((at) => { const i = this.lamps.findIndex((l) => Math.abs(l.at[0] - at[0]) + Math.abs(l.at[1] - at[1]) + Math.abs(l.at[2] - at[2]) < .02); return i < 0 ? burning(this.opens({ x: at[0], y: at[1], z: at[2] }), this.day.value as number) : now[i]!; });
    // (the near lamps follow at once; the grids are made again only for a change that shows)
    if (most > 0.15) { this.burns = now; this.again(); }
  }
  /** ms of the last bake of each grid, in the worker, and of the slowest write here */
  readonly took = { fine: 0, coarse: 0, write: 0, bakes: 0 };
  /** which list of lamps this is: an answer says which one it is about */
  private age = 0;
  private readonly mid: number; private busy = false; private stale = { fine: true, coarse: true }; /** The worker holds a wide grid that was never worked out, since the lamps are others. The fine one takes its sky from it: made first, all of it was black, and stayed so until he had gone 9 m */ private blank = true; /** the same is so of the wide grid the thread has now: it came out of the store */ private bare = true; /** which one comes first when both have to be made */ private turn: 'fine' | 'coarse' = 'coarse'; private want: [number, number, number] = [0, 0, 0]; private waiting: (() => void)[] = [];

  constructor(renderer: THREE.WebGPURenderer, solids: readonly Turned[], public lamps: readonly Source[], o: LightOpts = {}) {
    super(0xffffff, 1);
    this.parts = { grid: true, near: true, ...o.parts };
    const size = o.phone ? PHONE : { fine: FINE, coarse: COARSE }, list = pack(lamps); this.burns = new Float32Array(lamps.length).fill(1); this.levels = new Float32Array(lamps.length).fill(1); this.held = new Uint8Array(lamps.length); this.grids = new Grids(renderer, size.fine, size.coarse);
    this.mid = Math.round((o.middle ?? 0) / size.coarse.cell); this.near = new Near(list, (l) => this.send({ do: 'round', lamps: l, at: l.flatMap((n) => this.near.at(n)) }), o.most ?? (o.phone ? 12 : NEAREST));
    this.worker = new SureWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    const hears = ({ data }: MessageEvent): void => {
      // (worked out for the lamps before these: it would leave some of them without a number, and what they light black)
      // (but the grids go by the place and not by a lamp's number: those worked out for the list before are far better than none)
      const old = data.age !== this.age; if (old && data.did === 'round') return;
      if (data.did === 'roofs') this.roofed?.(data);
      else if (data.did === 'round') { did('lamps'); this.near.saw(data.lamp, data.map); }
      else { this.busy = false; if (data.which === 'coarse') { this.put = 0; this.bare = !!data.kept; /* (the near one was made from the wide one before) */ if (this.early) { this.early = false; this.stale.fine = true; } } this.took[data.which as 'fine' | 'coarse'] = data.ms; this.took.bakes++; this.grids[data.which as 'fine' | 'coarse'].take(data); if (data.airy) this.airy = { sky: data.airy, low: data.low }; if (data.open && !old) { this.open = data.open; this.settle(); } }
    };
    const { worker } = this; worker.onmessage = hears; if (o.phone) this.quick = { postMessage: (m, gives) => { worker.postMessage({ ...m as Ask, aside: true } satisfies Ask, gives); }, terminate: () => undefined };
    else { const quick = new SureWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })); quick.onmessage = hears; this.quick = quick; }
    const { rows, walls } = atOnce(listedWalls(solids)), { sent, message: { boxes } } = sendWalls(rows);
    this.shadeWalls = this.gridWalls = sent;
    const open = { do: 'open', age: this.age, ...size, lamps: list } as const; this.phone = !!o.phone; if (o.phone) { this.quick.postMessage({ ...open, boxes, quick: true } satisfies Ask, [boxes.buffer]); worker.postMessage(open satisfies Ask); } else { worker.postMessage({ ...open, boxes } satisfies Ask); this.quick.postMessage({ ...open, boxes, quick: true } satisfies Ask); }
    this.stand(walls);
  }
  /** one thread for everything: its walls are sent aside only (worker.ts) */ private readonly phone: boolean;
  /** the rain's map: ask for it, and who takes it (rain.ts) */
  roofed?: (r: Roofs) => void;
  /** roofs that only the rain has to know of: low x, y, z and high x, y, z of each */
  covers(boxes: Float32Array): void { this.quick.postMessage({ do: 'covers', boxes } satisfies Ask); }
  roofs(x: number, y: number, z: number, lean: [number, number]): void { this.send({ do: 'roofs', at: [x, y, z], lean }); }
  /** (a thread that is still to get the new list gets with it what is told here) */
  private send(q: Ask): void { if (q.do === 'round' && this.next && !this.next.boxes) this.hands(); /* (it asks by the new list's numbers) */ const told = q.do === 'boxes' || q.do === 'set'; if (q.do !== 'round' && q.do !== 'roofs' && !(told && this.next)) this.worker.postMessage(this.phone && q.do === 'boxes' ? { do: 'boxes', where: q.where } satisfies Ask : q); if (q.do !== 'bake' && !(told && this.next && !this.next.boxes)) this.quick.postMessage(q); }
  /** the hour, the power or the walls changed: both grids are made again, one after the other */
  again(): void { this.stale = { fine: true, coarse: true }; }
  /** Other lamps, and other things in their way: a part of the city has come in or gone. Both grids are made again. The threads get the list with the next picture, and the slow one not before it has answered: on the way
   *  into a district six lists came in ten seconds, each threw away what was being worked out for the one before, and he stood in the wrong light all that time */
  relit(solids: readonly Turned[], lamps: readonly Source[]): void { atOnce(this.relisted(solids, lamps))(); }
  /** The same in steps (core/breath.ts). Nothing changes until what this gives back is called: then all of it does, at once. With 60,000 walls and the lamps of ten districts it took 12 to 17 ms of one picture, each time a district came or went */
  *relisted(solids: readonly Turned[], lamps: readonly Source[]): Generator<undefined, () => void> {
    const list = pack(lamps), before = this.lamps; yield;
    const places = (): Int32Array => {
      const was = new Map<string, number>(), from = new Int32Array(lamps.length);
      for (let i = 0; i < this.lamps.length; i++) was.set(spot(this.lamps[i]!), i);
      for (let i = 0; i < lamps.length; i++) from[i] = was.get(spot(lamps[i]!)) ?? -1;
      return from;
    };
    const from = places(); yield;
    const ready = yield* listedWalls(solids); yield;
    return () => { this.lists(solids, lamps, list, this.lamps === before ? from : places(), ready); };
  }
  private lists(solids: readonly Turned[], lamps: readonly Source[], list: Float32Array, from: Int32Array, ready: Ready): void {
    const { burns, levels } = this, day = this.day.value as number;
    // A moving lamp no longer stands at its address in either list. A
    // district keeps each Source object until it leaves. Match these by
    // identity, including two carriers that started at the same address.
    const hands = new Map<Source, number>(), carried = new Map<number, number>();
    this.held.forEach((held, i) => { if (held) hands.set(this.lamps[i]!, i); });
    if (hands.size) lamps.forEach((l, k) => {
      const old = hands.get(l);
      if (old !== undefined) { from[k] = old; carried.set(old, k); }
    });
    // (as bright as it was a moment ago; and a lamp nobody had yet goes by the sky that stood open there before. All of them burned here, at noon too, until the slow thread had answered)
    const lit = new Float32Array(lamps.length), dim = new Float32Array(lamps.length), few: number[] = [];
    for (let k = 0; k < lamps.length; k++) {
      const i = from[k]!, l = lamps[k]!;
      lit[k] = i >= 0 ? burns[i]! : l.inside || !this.airy ? 1 : burning(this.opens({ x: l.at[0], y: l.at[1], z: l.at[2] }), day);
      dim[k] = levels[i] ?? 1;
      if (l.few) few.push(k);
    }
    this.burns = lit; this.levels = dim; this.lamps = lamps; this.held = new Uint8Array(lamps.length); this.open = null; this.age++;
    this.near.set(list, carried); this.near.few = few; this.next = { solids, list, boxes: null, ready };
  }
  private next: { solids: readonly Turned[]; list: Float32Array; /** worked out already, for these solids */ ready?: Ready | undefined; /** once the quick thread has it */ boxes: Float32Array[] | null } | null = null;
  // The baking thread can miss a list while busy. Advance its offsets only
  // as each actual message leaves. The phone has one copy in its shade list.
  private shadeWalls: SentWalls | undefined;
  private gridWalls: SentWalls | undefined;
  /** the list goes to the threads: once a picture, before anything is asked of them */
  private hands(): void {
    const { next, age, grids: { fine: { block: fine }, coarse: { block: coarse } } } = this; if (!next) return;
    const open = { do: 'open', age, fine, coarse, lamps: next.list } as const;
    if (!next.boxes) {
      const { rows, walls } = next.ready ?? atOnce(listedWalls(next.solids));
      next.ready = undefined;
      next.boxes = this.phone ? [] : rows;
      const { sent, message } = sendWalls(rows, this.shadeWalls);
      this.quick.postMessage({ ...open, ...message, quick: true } satisfies Ask, [message.boxes.buffer]);
      this.shadeWalls = sent;
      this.stand(walls);
      return;
    }
    if (!this.busy) {
      this.next = null;
      if (this.phone) this.worker.postMessage(open satisfies Ask);
      else {
        const { sent, message } = sendWalls(next.boxes, this.gridWalls);
        this.worker.postMessage({ ...open, ...message } satisfies Ask, [message.boxes.buffer]);
        this.gridWalls = sent;
      }
      // The first load waits for both grids. A journey lifts its cover sooner. Light the new street
      // with the sky we already have, then refine it when the wide grid has caught up.
      this.early = this.played && !this.bare && this.put < 3; this.put = this.early ? this.put + 1 : 0; this.blank = !this.early; this.turn = this.early ? 'fine' : 'coarse'; this.again(); }
  }
  /** the near one was asked for before the wide one it belongs to, and is made once more after that */ private early = false; /** so many lists in a row have put the wide one off: at most three, or on a long run it never came */ private put = 0;
  /** the walls that stand askew, for the shade maps: after every list of boxes that whoever makes them gets, and before a map is asked for */
  private stand(walls: Float32Array): void { this.quick.postMessage({ do: 'askew', walls } satisfies Ask, [walls.buffer as ArrayBuffer]); }
  /** boxes went or came inside `where` (low x, y, z, high x, y, z) */
  rebuilt(solids: readonly Turned[], where: readonly number[]): void {
    const { next } = this, turns: Float32Array[] = [], boxes = joined(atOnce(wallRows(solids, turns)));
    this.send({ do: 'boxes', boxes, where });
    this.shadeWalls = this.gridWalls = undefined;
    if (next) {
      next.solids = solids;
      next.ready = undefined;
      if (next.boxes && !this.phone) next.boxes = [boxes];
    }
    if (!next || next.boxes) this.stand(joined(turns));
    this.near.forget(where);
    this.again();
  }

  /** Once a frame, before it is drawn. */
  follow(eye: THREE.Vector3, dt: number, flicker?: (lamp: number) => number): void {
    const { fine, coarse } = this.grids, f = fine.block, c = coarse.block, t = performance.now();
    this.hands(); this.near.follow(eye, dt, this.power, (l) => this.burns[l] * this.levels[l] * (flicker?.(l) ?? 1)); linesFollow(eye); fine.follow(eye, dt);
    for (const g of [fine, coarse]) if (g.busy) { if (g.step() && !this.stale.fine && !this.stale.coarse && !this.busy && !this.next) for (const w of this.waiting.splice(0)) w(); break; }
    this.took.write = Math.max(this.took.write * 0.995, performance.now() - t);
    // the fine grid's middle, in whole steps of six cells. It stays till the eye is well past the half way: whoever went to and fro there had it made anew each time, and as he begins the lens slides back over such a line
    const snap = (v: number, n: number, was: number): number => (Math.abs(v / f.cell - n / 2 - was) <= STAYS ? was : Math.round(v / f.cell / 6) * 6 - n / 2), [x, y, z] = this.want, low: [number, number, number] = [snap(eye.x, f.nx, x), snap(eye.y, f.ny, y), snap(eye.z, f.nz, z)];
    if (low.some((v, i) => v !== this.want[i])) { this.want = low; this.stale.fine = true; }
    const plays = seen(); if (plays !== this.rests) { this.rests = plays; this.played ||= plays; this.worker.postMessage({ do: 'rests', on: plays } satisfies Ask); }
    if (this.busy || this.next) return; /* (the slow thread still has the old list: these lamps' numbers mean others there) */
    const which = this.stale.coarse && !coarse.busy && (this.blank || !this.stale.fine || this.turn === 'coarse') ? 'coarse' : this.stale.fine && !this.blank && !fine.busy ? 'fine' : null; if (!which) return;
    this.stale[which] = false; this.busy = true; this.turn = which === 'coarse' ? 'fine' : 'coarse'; if (which === 'coarse') this.blank = false;
    this.send({ do: 'bake', which, low: which === 'fine' ? this.want : [-c.nx / 2, this.mid - c.ny / 2, -c.nz / 2], power: this.power.slice(), sun: this.sun, burns: this.burns.map((b, i) => (this.held[i] ? 0 : b * this.levels[i])) });
  }
  /** the slow thread was told that he plays */ private rests = false; private played = false;
  private airy: { sky: Uint8Array; low: readonly number[] } | null = null;
  /** how much sky stands open round a place, 0 to 1 (`Baker.airy`): 0.6 in a sunny street, 0.2 in a covered walk high over a drop, 0.07 at its bottom. 0 before the grids are in */
  opens(p: { x: number; y: number; z: number }): number {
    const { airy } = this, { cell, nx, ny, nz } = this.grids.coarse.block; if (!airy) return 0;
    const at = (v: number, low: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor(v / cell) - low)); return airy.sky[(at(p.z, airy.low[2], nz) * ny + at(p.y, airy.low[1], ny)) * nx + at(p.x, airy.low[0], nx)] / 255;
  }
  /** nothing is being worked out, and nothing waits to be: every lamp that is there shines */
  get still(): boolean { const { fine, coarse } = this.grids; return !this.next && !this.busy && !this.stale.fine && !this.stale.coarse && !fine.busy && !coarse.busy; }
  /** when all that was asked for is in */
  settled(): Promise<void> { return new Promise((r) => this.waiting.push(r)); }
  override dispose(): void { this.worker.terminate(); this.quick.terminate(); for (const g of [this.grids.fine, this.grids.coarse]) for (const t of Object.values(g.picture)) t.dispose(); this.near.dispose(); super.dispose(); }
}
(CityLight as N).registerNode?.(CityLightNode);
void max; void smoothstep; void vec3; void LAMP;
