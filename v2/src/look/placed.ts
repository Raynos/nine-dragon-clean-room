// The hand-built city (src/places) in the look: every District dressed whole before it is seen (look/place.ts),
// the city past them as painted blocks (look/far.ts), the day rig (look/day.ts), wet paving, and the frame drawn
// through the look's post chain. Nothing is dressed or stripped as the hero walks: nothing appears inside the
// picture, and no shader is built in play. The game plays in it (world/page.ts; ?plain=1 is the plain shades),
// and so does a place on its own (places/page.ts with &dress=1).
import * as THREE from 'three/webgpu';
import type { Tier } from '../render/tier';
import type { Mover } from '../actors/mover';
import { create as createBody, type Hero as Body } from '../hero/hero';
import { COURIER } from '../hero/params';
import { createLook, xform, type KitChunk, type Look } from './index';
import { Geo, S } from './geo';
import { KitBatch } from './kit';
import { StreetRanges } from './ranges';
import { OPEN, applyLight } from './day';
import { rimLine, rimPath, rimTrains } from './rim';
import { STEAM } from '../places/dragon-vein/plan';
import { farCity, type FarMark, type FarWall } from './far';
import { dressInto, GOLD_WORDS, shadeHex, WEIGHT, wordOn, type HomeCell, type PlaceInput, type PlaceMark, type PlacePart } from './place';
import { bountyWall, lanternString, paifang, temple } from './sets';
import { bench, booth, clockTower, daySign, dragonPost, giantTooth, greatLantern, handCart, noodleBowl, portal, postClock, railBeam, railPier, teaStall, tree, turningSign } from './pieces';
import { makeShellMaterial } from './shell';
import { shopFit, TRADES } from './wares';
import { STREET_ID } from './street-plan';
import { Paving, PAVING_MIRROR as MIRROR } from './paving';
import { streetExtras } from './street-extras';
import { dressStreet, type StreetScene } from './street';
import { adaptStreet, lightStreet, streetField, streetOcclusion } from './street-light';

/** what throws a shadow in the sun's near picture: the place (not on the phone) and the hero. The people of the street are
 *  not on it, so thirty of them are not drawn twice, and a new face builds no shader for it in play. */
const SHADOW = 4;

export interface PlacedPage {
  renderer: THREE.WebGPURenderer;
  view: {
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight; fill: THREE.HemisphereLight; sunFrom: THREE.Vector3;
    onRender: (() => void) | null;
    onPose: ((hero: Mover, feet: { x: number; y: number; z: number }, shown: boolean, k: number) => void) | null;
    setBody(body: THREE.Object3D | null): void;
  };
  tier: Tier;
  /** every District built by hand, as its Build */
  builds: readonly PlaceInput[];
  /** the rest of the city as plain blocks (places/massing.ts massing()) */
  far?: { walls: readonly FarWall[]; marks: readonly FarMark[] };
  /** where the hero starts */
  at: { x: number; y: number; z: number };
  /** the page's own drawing of the place and its own lights: taken out of the picture */
  hide?: THREE.Object3D[];
  /** true: the look brings the Courier and poses them (a place on its own); the game brings its own */
  body?: boolean;
  /** told how far along it is, 0 to 1 */
  done?: (part: number, task: string) => void | Promise<void>;
}

const GATE_SIGN: Record<string, string> = { 'train-gate': 'train-street', 'south-gate': 'square', 'customs-gate': 'customs', 'dragon-gate': 'dragon-gate' };

/** The look's own models on a Build's marks. False for a kind it has none for: its grey parts are then dressed by shade. */
/** the turning signs met while a place was dressed: PlaceLook builds each one about its own axis */
const TURNING: { x: number; y: number; z: number; r: number; high: number; top: number }[] = [];

export function setPiece(look: Look, chunk: KitChunk, m: PlaceMark, parts: readonly PlacePart[], hide: (p: PlacePart) => void = () => {}): boolean {
  if (streetExtras(look, chunk, m)) return true;
  const [x, y, z] = m.at, s = m.size ?? [1, 1, 1], seed = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  // along its own width, from where it stands
  const cos = Math.cos(m.yaw), sin = Math.sin(m.yaw), across = (p: PlacePart) => (p.x - x) * cos - (p.z - z) * sin;
  if (m.kind === 'temple') {
    // as wide and as tall as its mark: the hall is 14.8 by 11.4 by 10.8 at scale 1
    temple(look, chunk, x, y, z, m.yaw, Math.min(Math.max(s[0], s[2]) / 14.8, s[1] / 11.4));
    return true;
  }
  if (m.kind === 'gate') {
    // a paifang where the Build stood red columns: on its columns, under its beam, as tall as it
    const cols = parts.filter((p) => p.shade === 'red' && !p.soft && p.hy > 2.5 && Math.max(p.hx, p.hz) < 1.2);
    if (cols.length < 2) {
      // a gate of iron or stone, on its own piers and under its own lintels
      const piers = parts.filter((p) => !p.soft && !p.drum && p.hy > 2 && Math.max(p.hx, p.hz) < 1.2 && (p.shade === 'metal' || p.shade === 'trim' || p.shade === 'slab'));
      const lintels = parts.filter((p) => !p.soft && p.hy < 1.2 && Math.min(p.hx, p.hz) > 0.1 && Math.max(p.hx, p.hz) > 2).map((p) => p.y - p.hy - y).sort((a, b) => a - b);
      if (piers.length < 2 || !lintels.length) return false;
      const stone = piers[0].shade === 'slab', top = Math.max(stone ? s[1] : 0, ...parts.map((p) => p.y + p.hy - y));
      portal(look, chunk, x, y, z, m.yaw, { style: stone ? 'stone' : 'iron', cols: piers.map(across), pier: Math.max(piers[0].hx, piers[0].hz) * 2, beams: lintels, top, sign: GATE_SIGN[m.id ?? ''] });
      return true;
    }
    const beams = parts.filter((p) => !p.soft && p.hy < 1.2 && Math.max(p.hx, p.hz) > 2), top = Math.max(...parts.map((p) => p.y + p.hy)) - y;
    const beam = beams.length ? Math.min(...beams.map((p) => p.y - p.hy)) - y : Math.max(...cols.map((p) => p.y + p.hy)) - y - 1;
    paifang(look, chunk, x, y, z, m.yaw, { cols: cols.map(across), beam, top, sign: GATE_SIGN[m.id ?? ''] });
    return true;
  }
  const light = look.tier.name === 'phone';
  if (m.kind === 'grove') {
    const tub = parts.find((p) => p.drum && p.shade === 'slab');
    tree(chunk, x, y, z, s[1], (tub ? tub.hx : s[0] / 2) * 2, seed, light);
    return true;
  }
  if (m.kind === 'turning-sign') {
    // (it turns: built about its own axis into a batch of its own, by PlaceLook)
    const body = parts.filter((p) => p.drum).sort((a, b) => b.hx * b.hy - a.hx * a.hy)[0], pole = parts.filter((p) => p.drum && p.hx < 0.6).sort((a, b) => b.y + b.hy - a.y - a.hy)[0];
    if (!body) return false;
    TURNING.push({ x: body.x, y: y, z: body.z, r: body.hx, high: s[1], top: pole ? pole.y + pole.hy : y + s[1] });
    return true;
  }
  if (m.kind === 'great-lantern') {
    // (in place of the Build's plain drums; the lines it hangs from are drawn here as they were planned)
    const drum = parts.filter((p) => p.drum && p.shade === 'red').sort((a, b) => b.hx - a.hx)[0];
    if (!drum) return false;
    greatLantern(chunk, drum.x, drum.z, drum.y - drum.hy, drum.y + drum.hy, drum.hx, light);
    look.lamp({ x: drum.x, y: drum.y, z: drum.z, r: 1, g: .29, b: .078, power: 37, radius: 14 });
    const lines = new Geo().hex(0x3a2a20).surf(S.bareMetal), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    for (const p of parts) if (!p.drum && !p.ghost) {
      if (p.rot) q.set(p.rot.x, p.rot.y, p.rot.z, p.rot.w); else q.identity();
      lines.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), q, one)).box(p.hx * 2, p.hy * 2, p.hz * 2).pop();
    }
    chunk.addGeo(lines);
    return true;
  }
  if (m.kind === 'giant-tooth') {
    const crown = parts.find((p) => p.drum);
    if (!crown) return false;
    const wall = Math.min(...parts.map((p) => p.x - p.hx)), far = Math.max(...parts.map((p) => p.x + p.hx)), out = Math.abs(wall - crown.x) > Math.abs(far - crown.x) ? 1 : -1;
    giantTooth(look, chunk, crown.x, crown.y - crown.hy + 0.9 * (crown.hx / 2.5), crown.z, crown.hx, out, out > 0 ? wall : far);
    return true;
  }
  if (m.kind === 'noodle-stall') {
    // his great bowl over the court: the bowl in place of three plain drums, steam off the pot in place of a stack of them
    const red = parts.filter((p) => p.drum && p.soft && p.shade === 'red' && p.y > y + 8), rim = parts.find((p) => p.drum && p.soft && p.shade === 'gold' && p.y > y + 8), puffs = parts.filter((p) => p.drum && p.soft && p.shade === 'pale');
    const big = [...red].sort((a, b) => b.hx - a.hx)[0];
    if (big && rim) {
      noodleBowl(chunk, big.x, big.z, Math.min(...red.map((p) => p.y - p.hy)), rim.y + rim.hy, rim.hx, seed);
      for (const p of [...red, rim, ...puffs]) hide(p);
      const pot = parts.find((p) => p.drum && !p.soft && p.shade === 'metal' && p.hx > 0.8);
      if (pot) look.air.addSteam(pot.x, pot.y + pot.hy + 0.2, pot.z, 1.6);
    }
    return false;
  }
  if (m.kind === 'steam') {
    // a vent in the floor over the main: an iron curb, a grating of flat bars on three ties, the glow of the
    // works far below it, warm and dim, and the steam coming up through the bars
    const pit = parts.find((p) => p.drum && p.shade === 'cold'), r = pit ? pit.hx : s[0] * 0.42, g = new Geo();
    g.at(x, y, z);
    g.hex(0x2b2d2c).surf(S.bareMetal).lathe([[r + 0.8, 0], [r + 0.8, 0.12], [r + 0.16, 0.2], [r, 0.1]], 22);
    // (dark at its rim and hot in the middle: three rounds of it, the hotter the smaller)
    g.color(0.06, 0.02, 0.008).surf(S.emissive).cyl(r, r, 0.02, 22, 0, 0.02, 0);
    g.color(0.16, 0.05, 0.014).cyl(r * 0.66, r * 0.66, 0.02, 18, 0, 0.03, 0);
    g.color(0.34, 0.12, 0.03).cyl(r * 0.34, r * 0.34, 0.02, 14, 0, 0.04, 0);
    g.hex(0x1d1f1f).surf(S.bareMetal);
    for (let u = -r + 0.26; u < r; u += 0.4) g.box(Math.sqrt(r * r - u * u) * 2, 0.07, 0.11, 0, 0.165, u);
    for (const u of [-r * 0.55, 0, r * 0.55]) g.box(0.14, 0.05, Math.sqrt(r * r - u * u) * 2, u, 0.11, 0);
    g.pop();
    chunk.addGeo(g);
    look.lamp({ x, y: y + 1.2, z, r: 1, g: 0.5, b: 0.2, power: 9, radius: 8 });
    look.air.addSteam(x - r * 0.3, y + 0.4, z, r * 0.7);
    look.air.addSteam(x + r * 0.35, y + 0.6, z + r * 0.2, r * 0.8);
    look.air.addSteam(x, y + 3.5, z - r * 0.2, r);
    // the Well's vent is the one that lifts an umbrella: a column to where the ride ends
    if (m.id === 'vein-steam') look.air.addColumn(STEAM.at[0], y + 0.5, STEAM.at[1], STEAM.r, STEAM.y[1]);
    return true;
  }
  if (m.kind === 'day-sign') {
    // which way its arrow goes, read back from the three strokes the Build drew it with (they meet at its tip), and
    // which end of the board it is on (the Build's red square); the words on the other end are a board of their own
    const sq = parts.find((p) => p.shade === 'red'), ax = sq ? across(sq) : 0;
    const strokes = parts.filter((p) => p.shade === 'tube' && Math.min(p.hx, p.hy, p.hz) > s[1] * 0.045), n = Math.max(1, strokes.length);
    const up = strokes.reduce((t, p) => t + p.y, 0) / n - (y + s[1] / 2), right = strokes.reduce((t, p) => t + across(p), 0) / n - ax;
    daySign(look, chunk, x, y + s[1] / 2, z, m.yaw, s[0], s[1], Math.abs(up) > Math.abs(right) ? 'on' : right > 0 ? 'right' : 'left', ax);
    return true;
  }
  if (m.kind === 'stone-dragon') { dragonPost(chunk, x, y, z, m.yaw, s[0]); return true; }
  if (m.kind === 'cart' && parts.some((p) => p.shade === 'wood' && p.rot)) { handCart(chunk, x, y, z, m.yaw, seed); return true; }
  if (m.kind === 'clock') { if (s[1] > 10) clockTower(chunk, x, y, z, m.yaw, s); else postClock(chunk, x, y, z, m.yaw, s[1]); return true; }
  if (m.kind === 'pier') { const head = parts.find((p) => p.soft); railPier(chunk, x, y, z, m.yaw, s, head ? Math.max(head.hx, head.hz) * 2 : s[0] * 2.4); return true; }
  if (m.kind === 'line') {
    const beam = parts.find((p) => !p.soft);
    if (!beam) return false;
    railBeam(chunk, beam.x, y, beam.z, m.yaw, Math.min(beam.hx, beam.hz) * 2, beam.y - beam.hy - y, beam.y + beam.hy - y, Math.max(beam.hx, beam.hz) * 2);
    return true;
  }
  if (m.kind === 'bench') { bench(chunk, x, y, z, m.yaw, s[0]); return true; }
  if (m.kind === 'booth') { booth(look, chunk, x, y, z, m.yaw, s, 'tickets'); return true; }
  if (m.kind === 'lantern-line') {
    const n = parts.filter((p) => p.drum).length, half = s[0] / 2;
    lanternString(look, chunk, new THREE.Vector3(x - cos * half, y, z + sin * half), new THREE.Vector3(x + cos * half, y, z - sin * half), Math.max(2, n), 0.5, Math.floor(seed * 97) + 1);
    return true;
  }
  if (m.kind === 'tea-stall') { teaStall(look, chunk, x, y, z, m.yaw, s, light); return true; }
  if (m.kind === 'sign' && m.id === 'station-name') {
    // the Station's name over its concourse: a gilt-edged cinnabar frame, the words on both faces
    const g = new Geo();
    g.at(x, y, z + 0.2, m.yaw);
    g.hex(0x7a160c).surf(S.lacquer).box(s[0] + 0.5, s[1] + 0.5, 0.24);
    g.hex(0xd8a437).surf(S.gold).box(s[0] + 0.7, 0.14, 0.34, 0, s[1] / 2 + 0.25, 0).box(s[0] + 0.7, 0.14, 0.34, 0, -s[1] / 2 - 0.25, 0);
    g.pop();
    chunk.addGeo(g);
    const r = look.atlas.rect('station');
    look.sign(chunk, 'station', xform(x, y, z + 0.2, m.yaw), Math.min(s[1] * 0.92, (s[0] * 0.94) / r.aspect), { lamp: false, depth: 0.34 });
    return true;
  }
  if (m.kind === 'shop') {
    // a bare bay with a counter in it: fitted out by what its board says (wares.ts). The Build's own parts stay.
    const c = parts.find((p) => p.shade === 'wood' && !p.rot && !p.drum && p.hy > 0.3 && p.hy < 0.7), board = parts.find((p) => (p.shade === 'sign' || p.shade === 'gold') && p.soft && p.hy >= 0.3);
    if (!c) return false;
    const word = board ? wordOn(look, board, m, board.shade === 'gold' ? GOLD_WORDS : undefined) : null, g = new Geo(), at = xform(x, y, z, m.yaw);
    const mid = across(c), half = Math.max(c.hx, c.hz), cz = (c.x - x) * sin + (c.z - z) * cos;
    g.push(at);
    const steam = shopFit(g, { wide: s[0], deep: s[2], c0: mid - half, c1: mid + half, cz, top: c.y + c.hy - y, trade: TRADES[word ?? ''] ?? 'jars', seed, light });
    g.pop();
    chunk.addGeo(g, undefined, 0, [1, 1, 1], 'kit', true);
    if (steam) { const v = new THREE.Vector3(...steam).applyMatrix4(at); look.air.addSteam(v.x, v.y, v.z, 0.8); }
    return false;
  }
  if (m.kind === 'stall') { chunk.add('stall', xform(x, y, z, m.yaw), seed, { lod: look.tier.name === 'phone', keep: true }); return true; }
  if (m.kind === 'bounty-wall') { bountyWall(look, chunk, x, y, z, m.yaw); return true; }
  if (m.kind === 'lamp-post') { chunk.add('lamp.post', xform(x, y, z, m.yaw), seed); return true; }
  return false;
}

export class PlaceLook {
  readonly body: Body | null;
  stats = { draws: 0, tris: 0 };
  /** 0..1, set by whoever shows the Courier close (a character screen): people are lit by the sky as on a day in shade, however deep the place. A number: no shader is built. */
  portrait = 0;
  count = { parts: 0, bays: 0, marks: 0, triangles: 0, draws: 0, far: 0, ms: 0 };
  /** where the time before play went, in ms, by step */
  times: Record<string, number> = {};
  /** set to hold the day at one value whatever the height: 0 night, 1 day */
  dayHeld: number | null = null;
  readonly group = new THREE.Group();
  private t0 = performance.now();
  private last = 0;
  private heroAt = new THREE.Vector3();
  private blocks: THREE.Mesh[] = [];
  /** cloth roofs: they throw a shadow the sun comes partly through */
  private veils: THREE.Mesh[] = [];
  private groundY = 0;
  private paving?: Paving;
  private street: StreetScene | null = null;
  private adaptation = 0;
  /** the kit's modules by where they stand: a place's own (its box is the place's) and its homes a square of ground at a time */
  /** things that turn about their own upright axis, a turn in about 40 s */
  private turning: THREE.Group[] = [];
  /** puts the Rim Line's trains where they are at a time in seconds */
  private trains: ((t: number) => void) | null = null;
  private lots: {
    chunk: KitChunk; flat: KitChunk | null; near: boolean; box: THREE.Box3; seen: number;
    statics?: THREE.Object3D; ranges?: StreetRanges[]; mirror?: boolean;
    /** Where most of the place stands, and how far out from there, for the phone mirror. */
    mid?: { x: number; z: number; r: number };
  }[] = [];
  private phone = false;
  /** how far off a square of homes becomes its flat stand-ins (m) */
  private flatFrom = 90;
  private batch: KitBatch | null = null;
  private reflected?: KitBatch;
  private shown = '';
  /** the hero's body once it is known: the one walker in the sun's near shadow */
  private hero: THREE.Object3D | null = null;
  private speaker: THREE.Object3D | null = null;
  private speakerHeight = 1.68;
  private speakerFeet = new THREE.Vector3();

  private constructor(readonly look: Look, readonly page: PlacedPage) {
    this.body = page.body ? createBody(COURIER, 1, page.tier.name === 'phone' ? 'heroPhone' : 'hero') : null;
  }

  static async create(p: PlacedPage): Promise<PlaceLook> {
    const t0 = performance.now(), { scene, camera } = p.view, phone = p.tier.name === 'phone';
    // a hand-built place is already open to the sky: nothing of it is cut away
    OPEN.on = false;
    const times: Record<string, number> = {};
    let lapAt = t0;
    const lap = (k: string): void => { const n = performance.now(); times[k] = Math.round(n - lapAt); lapAt = n; };
    for (const o of p.hide ?? []) { o.visible = false; o.parent?.remove(o); }
    // what is built, and how far it reaches: the far shadow covers it all, the mirror lies on its commonest floor
    const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity), tops = new Map<number, number>();
    for (const b of p.builds) for (const f of b.parts) {
      if (f.ghost) continue;
      const r = f.rot ? Math.hypot(f.hx, f.hy, f.hz) : 0;
      min.min(new THREE.Vector3(f.x - (r || f.hx), f.y - (r || f.hy), f.z - (r || f.hz))); max.max(new THREE.Vector3(f.x + (r || f.hx), f.y + (r || f.hy), f.z + (r || f.hz)));
      if (f.shade === 'floor' && !f.rot && f.hx > 1.5 && f.hz > 1.5) { const k = Math.round((f.y + f.hy) * 20); tops.set(k, (tops.get(k) ?? 0) + f.hx * f.hz); }
    }
    const mid = min.clone().add(max).multiplyScalar(0.5), half = Math.max(max.x - min.x, max.z - min.z) / 2;
    const road = p.builds.find(b => b.id === STREET_ID);
    const roadFloor = road?.parts.find(f => f.shade === 'floor' && !f.ghost && !f.rot);
    const groundY = roadFloor ? roadFloor.y + roadFloor.hy : tops.size ? [...tops].sort((a, b) => b[1] - a[1])[0][0] / 20 : p.at.y - 0.8;
    // The deep street has working lamps at noon. Keep the open places on their original daylight path.
    const cell = 2, size = new THREE.Vector3(64, 32, 64), fmin = new THREE.Vector3(Math.floor(p.at.x / cell) * cell - 32, Math.floor(p.at.y / cell) * cell - 8, Math.floor(p.at.z / cell) * cell - 32);
    const look = await createLook(p.renderer, scene, camera, p.tier, road ? streetField(groundY, p.builds, !phone) : { fieldMin: fmin, fieldMax: fmin.clone().add(size), fieldCell: cell, mirrorLayer: MIRROR, tweak: { lights: 0, clustered: false } });
    if (!road) look.kit.sinks.lamp = (l) => l;
    lap('look');
    const me = new PlaceLook(look, p);
    me.groundY = groundY;
    me.heroAt.set(p.at.x, p.at.y, p.at.z);
    const q = new URLSearchParams(location.search).get('day');
    if (q !== null && q !== '') me.dayHeld = Math.min(1, Math.max(0, Number(q)));
    if (road) { lightStreet(look, me.dayHeld ?? 1); streetOcclusion(look, p.builds); }
    const districts = p.builds.length;
    let built = 0;
    await p.done?.(.10, `Rooftops and signs · 0 of ${districts} sections`);

    // ---- every District, whole: its fixed parts a few meshes each, its kit modules one batch for all of them ----
    const chunks: KitChunk[] = [], flats: KitChunk[] = [], mirrored: KitChunk[] = [];
    me.flatFrom = phone ? 90 : 170; me.phone = phone;
    for (const b of p.builds) {
      const d = dressInto(look, b, { flat: true, setPiece: (chunk, mark, parts, hide) => setPiece(look, chunk, mark, parts, hide) });
      const box = new THREE.Box3();
      for (const f of b.parts) if (!f.ghost) { const r = f.rot ? Math.hypot(f.hx, f.hy, f.hz) : 0; box.expandByPoint(new THREE.Vector3(f.x - (r || f.hx), f.y - (r || f.hy), f.z - (r || f.hz))); box.expandByPoint(new THREE.Vector3(f.x + (r || f.hx), f.y + (r || f.hy), f.z + (r || f.hz))); }
      if (b === road) {
        const here = me.street = dressStreet(look, d.chunk, groundY);
        me.group.add(here.group);
        box.union(here.bounds);
        min.min(box.min); max.max(box.max);
      }
      const statics = d.chunk.buildStatics();
      // (what lies under the wet paving is never in its mirror: a place whose middle is well below it is such a place,
      // whatever stair or gate of it comes up to the paving)
      if ((box.min.y + box.max.y) / 2 < groundY - 8) statics.traverse((o) => { o.userData.low = true; });
      // a place's box takes in every rail and road that leaves it: where most of it stands is a better measure of
      // being in it. The middle of its parts, and the distance that four in five of them lie within.
      const real = b.parts.filter((f) => !f.ghost), mx = real.reduce((t, f) => t + f.x, 0) / Math.max(1, real.length), mz = real.reduce((t, f) => t + f.z, 0) / Math.max(1, real.length);
      const out = real.map((f) => Math.hypot(f.x - mx, f.z - mz)).sort((p, q) => p - q);
      me.lots.push({ chunk: d.chunk, flat: null, near: true, box, seen: 0, statics, mirror: true, mid: { x: mx, z: mz, r: out[Math.floor(out.length * 0.8)] ?? 60 } });
      for (const c of d.cells as HomeCell[]) { me.lots.push({ chunk: c.chunk, flat: c.flat, near: true, box: c.box, seen: 0 }); if (c.flat) { flats.push(c.flat); if (c.box.max.y > groundY + 1) mirrored.push(c.flat); } me.count.triangles += c.chunk.triangles; }
      me.group.add(statics);
      await p.done?.(.10 + .2 * ++built / districts, `Rooftops and signs · ${built} of ${districts} sections`);
      me.count.parts += d.count.parts; me.count.bays += d.count.bays; me.count.marks += d.count.marks; me.count.triangles += d.chunk.triangles;
    }
    for (const l of me.lots) chunks.push(l.chunk);
    // a turning sign is a batch of its own on a group that turns about the sign's axis: two or three draws
    for (const t of TURNING.splice(0)) {
      const tc = look.kit.chunk(), tb = new KitBatch(look.kit), grp = new THREE.Group(), geo = new Geo();
      turningSign(look, tc, t.r, t.high, phone);
      // (the rod it hangs from, up to the arm)
      geo.hex(0x2a2c2e).surf(S.bareMetal).cyl(0.16, 0.16, Math.max(0.2, t.top - t.y - t.high - 2.1), 8, 0, t.high + 2.1, 0, 'y', false);
      tc.addGeo(geo);
      tb.set([tc]);
      grp.position.set(t.x, t.y, t.z);
      grp.add(tc.buildStatics(), tb.group);
      grp.name = 'turning-sign';
      me.group.add(grp);
      me.turning.push(grp);
      me.count.triangles += tc.triangles;
    }
    lap('dress');
    // every module of every place in one batch, all of it to begin with: each part is then made, and its shader built,
    // before play. In play only the lots in sight are written into it (see())
    const batch = new KitBatch(look.kit);
    // (first with the far stand-ins as well, so that each part has room for whichever of the two a lot shows)
    if (flats.length) batch.set([...chunks, ...flats]);
    batch.set(chunks);
    me.batch = batch;
    me.group.add(batch.group);
    // the mirror is wet stone with rings on it: it draws every home as its flat stand-in, and none of the homes
    // themselves. On the desktop too: the Square's two pictures cannot be told apart, and it is 350k triangles a frame.
    if (mirrored.length) {
      const fb = new KitBatch(look.kit);
      fb.set(mirrored);
      if (road && phone) me.reflected = fb;
      fb.group.name = 'flat';
      fb.group.traverse((o) => { o.layers.set(MIRROR); (o as THREE.Mesh).castShadow = false; });
      me.group.add(fb.group);
    }
    me.group.name = 'place';
    lap('batch');
    // ---- the city past them ----
    // (with the Rim Line round it: the viaduct in the far mesh, its trains one instanced mesh that frame() moves)
    const path = rimPath(), rim = p.far ? rimLine(path, (x, z) => !(x > 225 && Math.abs(z) < 40)) : null;
    const shell = makeShellMaterial(look.ctx, false).material, far = p.far && rim ? farCity([...p.far.walls, ...rim.walls], [...p.far.marks, ...rim.marks], shell) : null;
    if (far) { me.group.add(far); me.count.far = far.geometry.index!.count / 3; const t = rimTrains(look.kit, path); me.group.add(t.mesh); me.trains = t.move; }
    lap('far');
    scene.add(me.group);
    const paving = me.paving = new Paving(p.builds, groundY, look.opts.footprints);
    if (paving.geometry.index!.count) {
      const ground = new THREE.Mesh(paving.geometry, look.materials.ground), gm: any = look.materials.ground;
      gm.polygonOffset = true; gm.polygonOffsetFactor = -2; gm.polygonOffsetUnits = -2;
      ground.receiveShadow = true;
      ground.name = 'wet-ground';
      scene.add(ground);
    }
    look.ground.target.position.y = groundY + 0.03;
    // what the mirror sees and what throws the far shadow: all of the place that is not small dressing
    me.group.updateMatrixWorld(true);
    me.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      // (walls, floors, set pieces and far blocks are in the mirror; panes, boards and oddments are not)
      const inst = m as THREE.InstancedMesh;
      if (m.userData.moving) return;
      if (m.layers.mask === 1 && !inst.isInstancedMesh && (!m.userData.low || look.opts.footprints?.pages)) m.layers.enable(MIRROR);
      if (road && (m.name === 'kit:glass' || m.name === 'kit:sign')) m.layers.enable(MIRROR);
      if (m.castShadow) { me.blocks.push(m); if (phone) m.castShadow = false; else m.layers.enable(SHADOW); }
      else if (m.userData.veil) me.veils.push(m);
    });
    if (road) for (const l of me.lots) {
      const tails: { mesh: THREE.Mesh; parent: THREE.Object3D }[] = [];
      l.statics?.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        const range = new StreetRanges(o, 1 << SHADOW, 1 << MIRROR, phone);
        (l.ranges ??= []).push(range);
        if (range.detailTail && o.parent) tails.push({ mesh: range.detailTail, parent: o.parent });
      });
      for (const { mesh, parent } of tails) parent.add(mesh);
    }
    me.count.draws = me.group.children.reduce((n, c) => n + Math.max(1, c.children.length), 0);
    await p.done?.(.38, 'Casting shadows across the streets');

    // ---- the day: the page's sun and fill, by height; the far shadow drawn once, of the whole place ----
    scene.fog = null;
    scene.background = null;
    camera.far = 1500;
    camera.updateProjectionMatrix();
    p.view.sun.visible = p.view.fill.visible = true;
    // the lights are in the mirror too. Left out of it, the mirrored city is lit by the sky alone, and three keys every
    // shader on the lights of the pass before: whatever is drawn after the paving in a frame was built a second time
    scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(MIRROR); });
    p.view.sun.castShadow = true;
    const sh = p.view.sun.shadow;
    Object.assign(sh.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 330 });
    sh.camera.updateProjectionMatrix();
    sh.camera.layers.set(SHADOW);
    sh.bias = -0.0003;
    sh.normalBias = 0.06;
    me.light(1);
    look.day.hold(mid, half + 24, min.y);
    look.day.far(p.renderer, p.at, me.blocks, me.veils);
    lap('shadow');

    // ---- the Courier, where the page has none of its own ----
    if (me.body) {
      me.hero = me.body.group;
      me.body.group.traverse((o) => { o.layers.enable(MIRROR); o.layers.enable(SHADOW); const m: any = (o as THREE.Mesh).material; for (const x of Array.isArray(m) ? m : m ? [m] : []) if (x.isNodeMaterial && !x.receivedShadowNode) x.receivedShadowNode = look.day.received; });
      p.view.setBody(me.body.group);
      p.view.onPose = (m, feet) => me.pose(m, feet);
      me.body.update(0, { pos: p.at, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });
    }

    // the sky and the roofs from above them: what a window or a puddle has to show
    // taken of the far city and of the place as plain blocks in the far city's material: a window or a puddle shows
    // sky, towers and the lie of the roofs, and none of the place's own materials is built for this one picture
    const floors: FarWall[] = [], blocks: FarMark[] = [];
    for (const b of p.builds) for (const f of b.parts) {
      if (f.ghost || f.soft || f.rot || Math.max(f.hx, f.hy, f.hz) < 1.5) continue;
      if (f.shade === 'floor' && f.hy < 2) floors.push({ at: [f.x, f.y, f.z], size: [f.hx * 2, f.hy * 2, f.hz * 2], tint: 0xffffff });
      else blocks.push({ at: [f.x, f.y, f.z], size: [f.hx * 2, f.hy * 2, f.hz * 2], hex: shadeHex(f.shade), drum: f.drum });
    }
    const stand = farCity(floors, blocks, shell);
    stand.name = 'place-blocks';
    stand.castShadow = stand.visible = false;
    scene.add(stand);
    await p.done?.(.45, 'Preparing the sky and reflections');
    await look.finish(new THREE.Vector3(mid.x, groundY + 30, mid.z), far ? [far, stand] : [stand]);
    scene.remove(stand);
    stand.geometry.dispose();
    me.light(1);
    lap('sky');
    // Compile both rain passes once behind the cover. Their initial
    // intensity is zero, so this cannot appear in the wet floor.
    if (look.ctx.showers) look.air.rain.visible = look.air.splashes.visible = true;
    // one frame from over the paving with nothing left out: the mirror is drawn (it is not while the eye is under its
    // plane, as at the foot of the Covered Road) and every mesh is in it, so their shaders are built now and not in play
    const was = { pos: camera.position.clone(), quat: camera.quaternion.clone() }, culled: THREE.Object3D[] = [];
    scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    const views = [[0, 30], [0, -30]];
    for (const [i, [dx, dz]] of views.entries()) {
      await p.done?.(.68 + .14 * i, `Rain and reflections · view ${i + 1} of ${views.length}`);
      camera.position.set(mid.x + dx, groundY + 14, mid.z + dz); camera.lookAt(mid.x, groundY, mid.z); camera.updateMatrixWorld(true);
      look.frame(0);
      await (p.renderer.backend as any).device?.queue?.onSubmittedWorkDone?.();
    }
    for (const o of culled) o.frustumCulled = true;
    camera.position.copy(was.pos); camera.quaternion.copy(was.quat); camera.updateMatrixWorld(true);
    lap('warm');
    me.times = times;
    // (?times=1: the same on the page, for a browser with no console to read: `from` is when dressing began)
    if (new URLSearchParams(location.search).get('times') === '1') {
      const el = document.createElement('pre');
      el.style.cssText = 'position:fixed;left:4px;top:160px;z-index:99999;font:10px/1.3 monospace;color:#fff;background:rgba(0,0,0,.7);margin:0;padding:3px;pointer-events:none';
      el.textContent = `from ${Math.round(t0)} ms\n` + Object.entries({ ...times, ...look.timings }).map(([k, v]) => `${k} ${Math.round(v)}`).join('\n');
      document.body.appendChild(el);
      const went = (): void => { if (document.body.classList.contains('playing')) el.textContent += `\nplaying ${Math.round(performance.now())}`; else setTimeout(went, 50); };
      went();
    }
    p.view.onRender = () => me.frame();
    me.count.ms = performance.now() - t0;
    await p.done?.(.97, 'Setting the skyline');
    (window as any).__placed = me;
    (window as any).__weight = WEIGHT;
    return me;
  }

  private light(ease: number): void {
    const { look, page } = this;
    const showers = look.ctx.showers, rain = showers?.amount.value ?? 0;
    if (showers) {
      look.day.gold(.2 * (1 - rain));
      look.day.haze.value = .006 + rain * .0045;
    }
    applyLight({ day: look.day, sun: page.view.sun, fill: page.view.fill, sunFrom: page.view.sunFrom, scene: page.view.scene, post: look.post, envIntensity: look.envIntensity, phone: page.tier.name === 'phone', lift: this.portrait }, this.heroAt.y, this.groundY, ease, this.dayHeld);
    if (this.street) this.adaptation = adaptStreet(look, page.view.sun, page.view.sunFrom, ease, this.adaptation);
    if (showers) {
      look.air.rain.visible = look.air.splashes.visible = rain > 0;
      if (rain > 0) {
        showers.follow();
        page.view.sun.intensity *= 1 - .62 * rain;
        look.day.sunColor.value.multiplyScalar(1 - .62 * rain);
      }
    }
    look.lamps.out = !this.street && look.day.k.value > 0.985;
  }

  private pose(m: Mover, feet: { x: number; y: number; z: number }): void {
    const now = performance.now(), dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    this.follow(feet);
    this.body!.update(dt, { pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st, sprinting: m.sprinting, hookTarget: m.zip?.a ?? m.hook ?? null });
  }

  /** once a frame, with where the hero's feet are */
  follow(feet: { x: number; y: number; z: number }): void { this.heroAt.set(feet.x, feet.y + 0.8, feet.z); }

  /** Give the two character lights to a speaker for the duration of a shot.
   * Pass the actor's root at their feet. Null follows the player again. */
  focus(body: THREE.Object3D | null, height = 1.68): void {
    this.speaker = body;
    this.speakerHeight = height;
  }

  /**
   * Write into the batch the lots that can be seen: those the eye's view or its picture in the wet paving reaches,
   * and those near the hero (they throw the sun's near shadow). A lot stays a second after it was last in sight, so
   * a turning head does not write it out and in again; nothing is made or built here, only numbers copied.
   */
  private see(now: number): void {
    if (!this.batch) return;
    const cam = this.page.view.camera;
    // The lens may cut across the district before the renderer next visits the camera.
    cam.updateMatrixWorld(true);
    const f = PlaceLook.frustum.setFromProjectionMatrix(PlaceLook.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    const origin = cam.isPerspectiveCamera ? PlaceLook.eye.setFromMatrixPosition(cam.matrixWorld) : undefined;
    const under = PlaceLook.box, y0 = this.paving?.follow(this.heroAt) ?? this.groundY;
    this.look.ground.target.position.y = y0 + .03;
    const sun = this.page.view.sun;
    const shadows = this.street && !this.phone;
    if (shadows) { sun.updateMatrixWorld(); sun.shadow.updateMatrices(sun); }
    const shadow = shadows ? sun.shadow.getFrustum() : null;
    const mirrorY = this.look.ground.target.position.y;
    const flip = PlaceLook.flip.makeScale(1, -1, 1).setPosition(0, mirrorY * 2, 0);
    const reflected = origin && PlaceLook.reflection.copy(origin).applyMatrix4(flip);
    const wet = PlaceLook.mirror.setFromProjectionMatrix(PlaceLook.m4.multiply(flip), cam.coordinateSystem, cam.reversedDepth);
    // The reflected frustum above lacks the oblique near plane the renderer puts at the water surface.
    const mirrorFloor = !cam.reversedDepth && cam.position.y > mirrorY + .1 ? mirrorY : undefined;
    let key = '';
    for (let i = 0; i < this.lots.length; i++) {
      const l = this.lots[i];
      under.min.set(l.box.min.x, 2 * y0 - l.box.max.y, l.box.min.z); under.max.set(l.box.max.x, 2 * y0 - l.box.min.y, l.box.max.z);
      const d = l.box.distanceToPoint(this.heroAt);
      if (f.intersectsBox(l.box) || f.intersectsBox(under) || d < 60) l.seen = now;
      // on the phone a square of homes far from the hero is its flat stand-ins
      if (l.flat) l.near = d < this.flatFrom + (l.near ? 15 : 0);
      if (l.statics) {
        l.statics.visible = now - l.seen < 1000;
        // the phone's mirror is rough and small: of a place's fixed parts it shows those of the place one is in or beside
        // (the desktop's is sharp and whole: there the places within a long street's length)
        const reach = this.phone ? 32 : 120, mirror = l.mid ? Math.hypot(this.heroAt.x - l.mid.x, this.heroAt.z - l.mid.z) < l.mid.r + reach + (l.mirror ? 13 : 0) : d < 85;
        if (l.ranges) {
          l.mirror = mirror;
          if (l.statics.visible) for (const range of l.ranges) range.update(f, shadow,
            mirror && (!l.statics.userData.low || y0 < this.groundY - 8) ? wet : null, mirrorFloor, origin, reflected);
        } else if (mirror !== l.mirror) { l.mirror = mirror; l.statics.traverse((o) => { if (o.layers.mask & 1 && !o.userData.low) { if (mirror) o.layers.enable(MIRROR); else o.layers.disable(MIRROR); } }); }
      }
      if (now - l.seen < 1000) key += i + (l.near ? ',' : 'f,');
    }
    if (key !== this.shown) {
      this.shown = key;
      this.batch.set(this.lots.filter((l) => now - l.seen < 1000).map((l) => (l.near || !l.flat ? l.chunk : l.flat)));
    }
    if (this.street) this.batch.cull(f, shadow, now);
    this.reflected?.cull(wet, null, now);
  }
  private static mirror = new THREE.Frustum();
  private static flip = new THREE.Matrix4();
  private static frustum = new THREE.Frustum();
  private static m4 = new THREE.Matrix4();
  private static box = new THREE.Box3();
  private static eye = new THREE.Vector3();
  private static reflection = new THREE.Vector3();

  /** One frame, in place of the page's own. */
  frame(fixedTime?: number): void {
    const now = performance.now(), info = this.page.renderer.info, t = fixedTime ?? (now - this.t0) / 1000;
    // (the game brings its own Courier after the look is made)
    const body = (this.page.view as unknown as { body?: THREE.Object3D | null }).body;
    if (body && body !== this.hero) {
      this.hero = body;
      body.traverse((o) => {
        o.layers.enable(SHADOW);
        if (this.street) o.layers.enable(MIRROR);
      });
    }
    this.light(fixedTime === undefined ? 0.04 : 1);
    if (this.street) {
      const actor = this.speaker ?? this.hero;
      this.look.lightActor(actor?.visible ? actor.getWorldPosition(this.speakerFeet) : null,
        { power: 18 - this.adaptation * 14, height: this.speaker ? this.speakerHeight : 1.7 });
      if (this.look.post) {
        const cam = this.page.view.camera;
        this.speakerFeet.y += this.speakerHeight - 0.12;
        const d = this.speaker?.visible ? -this.speakerFeet.applyMatrix4(cam.matrixWorldInverse).z : 0;
        this.look.post.focus.value = d > 0 && d < 4.6 ? d : 0;
        if (d > 0 && d < 3.2) {
          const close = 1 - THREE.MathUtils.smoothstep(d, 1.2, 3.2);
          this.look.post.exposure.value *= 1 - 0.22 * close;
          this.look.post.vignette.value += 0.13 * close;
        }
      }
    }
    this.look.day.far(this.page.renderer, this.heroAt, this.blocks, this.veils);
    this.street?.update(t);
    this.trains?.(t);
    for (const g of this.turning) { g.rotation.y = t * 0.16; g.updateMatrixWorld(true); }
    this.see(now);
    info.autoReset = false;
    info.reset();
    this.look.frame(t);
    this.stats = { draws: info.render.drawCalls, tris: info.render.triangles };
  }
}
