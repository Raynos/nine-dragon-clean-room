// Draws a street full of people in three rings: whoever is near in a body of their own, one draw each; everybody else out to
// 140 m as a figure, one draw for all who look alike; and shapes in the windows and on the bridges, one draw for all of them.
// The shadows of all of them, those with a body too, are the figures'. Who they are and what they do is town/crowd.ts's.
import { FREES, frees } from '../core/frees';
import * as THREE from 'three/webgpu';
import { angDiff, hash2 } from '../core/rng';
import { ends } from '../draw/ends';
import { wornIn } from '../look/light/wet-clothes';
import type { Vec } from '../core/hook';
import type { GroundProbe } from '../hero/state';
import type { FacePose } from '../hero/anim/face';
import type { GangRole } from '../hero/gang';
import type { Outfit } from '../hero/garments';
import type { CreateOptions } from '../hero/hero';
import { dyeOf, inDye, type Dye, type RGB } from '../town/clothes';
import type { Live as Lives } from '../town/crowd';
import { Figures, clipOf, material as figureMaterial } from '../town/figures';
import { LOOP, SEAT } from '../town/jobs';
import { like, lookOf, type LookId } from '../town/looks';
import { ornaments } from '../town/portrait';
import { FOLK } from '../render/behind';
import { handsShown } from '../town/clearing';
import { Body, Bones, skinOf, THIN } from './body';
import { ROSTER, wanted, type Wanted } from './cut';
import { cast } from './making';
import type { FloorShade } from './floor-shade';
import type { Bend, Pose } from './poses';
import { Shapes, type Shape } from './shapes';
import { Specks } from './specks';
import { dayAir, skyLight } from './sky';
import { pressed, type SunShade } from './sun-shade';
import { hung, onHead, type Thing, type Things } from './things';
import { Baskets } from './loads';

/** What counts is how tall somebody is in the picture, not how far off they are: a close-up through a long lens brings the whole street near. So nearness is
 * counted in metres before a common lens (46 degrees, 941 pixels high), where somebody is 1900 pixels tall at one metre. Below 60 pixels they are figures,
 * above 190 they are cut finer; and nobody is seen beyond the last (that one in real metres) */
export const REACH = 32, FINE = 10, FAR = 140;
/** With `far` (ViewOptions): from so near on (counted as REACH is: some 29 pixels tall) they are specks, all of them one draw; how far they are seen (m); and how many at most */
export const SPECK = 65, AFAR = 260, SPECKS = 1500;
/** m: and never nearer than this, however low the window is. The page waits under its cover for whatever is within 40 m of him: in a window 58 pixels high (tools/draw.mjs) everybody from 4 m on was a speck,
 * no figure's shader was asked for, and when the window grew the square stood empty (25 December 2026) */
export const NEVER = 40;
const COMMON = 941 / Math.tan((23 * Math.PI) / 180);
/** in the picture and nearer than this, somebody has a body whoever's it is: a figure so tall is a doll */
const CLOSE = 22;
/** who has a body counts as nearer than they are, so that it does not go to and fro; and nobody nearer than that is a figure, if anybody farther off has a body like them (m) */
const KEEP = 0.8, ANY = 12; /** the looks that wear an apron: whoever sells is given a body with one, if any can be had */ const APRONS: ReadonlySet<LookId> = new Set<LookId>(['bun', 'skewer']);
/** m: keep a visible body this close. In a full market, leave the last metre
 *  outside speaking distance as a margin before lending it to someone nearer. */
const HELD = 12, SPEAK = 3;
/** bodies farther off than these move on every second frame, and on every third (m) */
const HALF = 9, THIRD = 17;
/** Whoever stands or sits gets a pose only once in so many seconds, near, farther than HALF and farther than THIRD, and goes from one to the next in the pictures between (Body.glides). Whose hands
 * are quick just then (Body.quick) is posed as often as whoever walks. In a slow picture that is every one, as it was; and bodies farther off go smoothly, where they went by every second or third picture */
const POSED = [0.042, 0.085, 0.13] as const, MOST = 8;
/** m: one of many has a body only this near (Live.many) */
const MANY = 15;
/** how many are cut finer at most: the budget's six */
const FINEST = 6;
const SOLES = ['footL', 'footR'] as const;
/** what only fingers can hold: a figure far off, whose arms hang, goes without */
/** px of a painted face on a phone, where a head two metres off is some 86 pixels tall: forty-nine of twice that were 68 MB of its graphics chip in the Night Market (24 December 2026) */
const FACE = 256, PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** On a phone: bodies move from this near on in the plainer form (m before a common lens), figures are drawn no farther off than this (m), and no more of them than this. The Night Market's 256 lay under the first square and were drawn there, 237,000 triangles of 1.6 million (25 December 2026) */
const PLAIN = 8, NEARER = 70, FEWER = 25, /** m: nearer than this somebody is there, whatever stands before them; and so many pictures in a row behind something until they are left out */ CLEAR = 10, SURE = 12; if (PHONE) THIN.from = PLAIN;
const HANDS = new Set<Thing>(['compress', 'mandarin', 'bowl', 'sticks', 'phone', 'crate', 'pan', 'ladle']);

/** somebody of the street; and, when somebody has placed them there, what they do, hold and wear */
export interface Live extends Lives { pose?: Pose | Bend | null; holds?: readonly Thing[]; /** the colour of what they hold */ own?: RGB; /** in place of what their seed would wear */ wears?: Dye; /** the one body that is theirs alone (cut.ts, Wanted.key) */ body?: string; /** so many times as tall as they would be: 1 if it is left out */ tall?: number; /** one of many: farther off than MANY they are a figure, even if a body is free */ many?: boolean;
  /** A prop drawn by the district itself, only while its holder has visible hands. */
  inHands?(body: Body): void;
  /** The eyes can turn before the head, with both hands still at work. */
  gaze?: Vec | null;
  /** A reaction to someone else. Absent or null, their pose sets it. */
  expression?: FacePose | null;
  /** A second motion over their own stance, job and grip. */
  afterPose?: Bend;
}
/** Bodies past six metres have the light shader (lite.ts): five judges saw no loss (22 December). Off only to measure what it saves; set it before anybody is made */
export const LITE = { on: true };
export interface ViewOptions {
  /** Follow people within speaking distance as well as close to the camera. */
  player?: () => Vec;
  /** a finished head (src/faces) for whoever is cut under that name */ heads?: Readonly<Record<string, string>>; /** how many of the roster */ bodies?: number; /** figures of one look, at most */ most?: number;
  roster?: readonly Wanted[]; dye?: (seed: number, kind: string) => Dye;
  /** dark cloth, and no shadows in the lamps' own pictures: the floor's shade does that */ night?: boolean;
  shade?: FloorShade; things?: Things; /** hard shadows, where a sun shines */ sun?: SunShade;
  /** Keep a full body's luggage on a phone even when it needs no figure for a mirror. */ heldOnPhone?: boolean;
  /** a mirror shows the figures and not the bodies: those are on this layer, and the lens has to see it */ layer?: number;
  /** whoever is farther off than FAR is drawn too, and whoever is small is a speck (specks.ts) */ far?: boolean;
}
/** a hat goes on nobody who has something on their head */
const covered = (o: Outfit | undefined): boolean => !o || !!(o.hat || o.cap);
const WORN: RGB = [0.02, 0.02, 0.022];
interface One { a: Live; key: string; look: LookId; dye: Dye; tall: number; beat: number; /** m */ far: number; /** m before a common lens */ near: number; /** m to the player or the lens */ reach: number; rank: number; /** in the picture, or no more than 4 m beside it */ inSight: boolean; seen: boolean }
interface Shown { x: number; y: number; z: number; facing: number; vx: number; vz: number; round: number; frame: number; baskets?: Baskets }

export class CrowdView {
  /** A named body belongs to one resident of this crowd alone. */
  private readonly reserved = new Set<string>();
  readonly group = new THREE.Group();
  /** what the last frame drew, and ms it took to say so */
  readonly seen = { bodies: 0, fine: 0, figures: 0, specks: 0, shapes: 0, ms: 0 };
  /** ms the longest of the bodies took to put together here, once cut; and how long the workers cut (ms) */
  slowest = 0; cut = 0;
  shapes: Shapes | null = null; private readonly specks: Specks | null = null;
  private readonly bones: Bones;
  private readonly pool: Body[] = []; private readonly faces: THREE.Texture[] = []; private stopped = false;
  private readonly figures = new Map<LookId, Figures>();
  /** what the figures of a look have on */ private readonly heads = new Map<LookId, Outfit>();
  /** `tall`: his own size among others of his look, `beat`: how far into a step he begins */ private readonly who = new Map<string, { look: LookId; dye: Dye; seed: number; tall: number; beat: number; row: number }>();
  private readonly shown = new Map<string, Shown>();
  private readonly frustum = new THREE.Frustum(); private readonly m = new THREE.Matrix4(); private readonly ball = new THREE.Sphere();
  private frame = 0; /** s a picture takes, over the last ten or so */ private pace = 1 / 60; private skin: THREE.Material | null = null; private light: THREE.Material | null = null; private press: THREE.Material | null = null;

  private readonly bodies: number; private readonly most: number; private readonly palm = new THREE.Vector3();
  constructor(private readonly scene: THREE.Scene, private readonly camera: THREE.Camera, private readonly o: ViewOptions = {}) {
    this.bodies = o.bodies ?? o.roster?.length ?? ROSTER.length; this.most = o.most ?? 90;
    this.bones = new Bones(64, Math.max(1, this.bodies));
    if (o.layer) camera.layers.enable(o.layer);
    if (o.shade) this.group.add(o.shade.mesh);
    if (o.sun) { const { sun } = o; this.group.add(sun.mesh); if (o.things) { const flat = o.things.flat((p) => pressed(p, sun.way)); for (const m of o.things.meshes) sun.add(m, flat); } }
    if (o.things) { this.group.add(o.things.mesh); if (o.night) skyLight(o.things.material); }
    if (o.far) { const s = this.specks = new Specks(SPECKS); if (o.night) skyLight(s.mesh.material as THREE.Material); else if (o.sun) dayAir(s.mesh.material as THREE.Material); this.group.add(s.mesh); }
    scene.add(this.group);
  }
  /** They go with their place. Whoever only takes the group out of the scene leaves the faces, bones and bodies on the graphics card. (A true head's own pictures belong to its file and stay) */
  stop(): void {
    this.stopped = true; this.scene.remove(this.group); ends(this.group); for (const f of this.faces) f.dispose(); this.bones.picture.dispose();
    const own = new Set<THREE.Material | null>([this.skin, this.light, this.press, this.shapes?.mesh.material as THREE.Material ?? null]); for (const f of this.figures.values()) f.stop(); this.specks?.stop(); for (const m of own) m?.dispose();
  }
  /** for measuring what each part costs: hides these after the frame's own work, so that all else stays as it was */
  hide(parts: ReadonlySet<string>): void {
    if (parts.has('bodies')) for (const b of this.pool) b.group.visible = false;
    if (parts.has('figures')) for (const f of this.figures.values()) f.mesh.visible = false;
    if (parts.has('things') && this.o.things) this.o.things.mesh.visible = false;
    if (parts.has('shade') && this.o.shade) this.o.shade.mesh.visible = false;
    if (parts.has('sun') && this.o.sun) this.o.sun.mesh.visible = false;
    if (parts.has('specks') && this.specks) this.specks.mesh.visible = false;
    if (parts.has('shapes') && this.shapes) this.shapes.mesh.visible = false;
  }
  /** cuts everybody. The figures come from the first of each look, so there is somebody to see before all bodies are there */
  async make(workers = 2): Promise<void> {
    // (with no bodies wanted, the first of each look is cut all the same: the figures are made from them)
    const n = Math.max(this.bodies, 7), all = this.o.roster ?? Array.from({ length: n }, (_, i) => wanted(i)), night = !!this.o.night, heads: Promise<void>[] = [];
    await cast(all.slice(0, n).map((o) => (PHONE ? { ...o, face: FACE } : o)), (c, i) => {
      const from = performance.now(), o = all[i];
      this.cut += c.ms;
      if (c.figure) { const f = new Figures(c.figure, this.most, !night); f.mesh.receiveShadow = true; if (!this.figures.size) { if (night) skyLight(f.mesh.material as THREE.Material); else if (this.o.sun) dayAir(f.mesh.material as THREE.Material); } this.figures.set(o.look, f); this.heads.set(o.look, o.outfit); this.group.add(f.mesh); const { sun } = this.o; if (sun) sun.add(f.mesh, (this.press ??= figureMaterial(f.mesh.userData.pic as THREE.DataTexture, (p) => pressed(p, sun.way)))); }
      if (i < this.bodies) {
        const face = new THREE.Texture(c.face as unknown as HTMLImageElement);
        face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.generateMipmaps = true; face.needsUpdate = !!c.face; this.faces.push(face); if (this.stopped) return;
        const hour = night ? 'night' : this.o.sun ? 'sun' : 'day';
        const b = new Body(o, c, this.bones, i, face, (this.skin ??= skinOf(this.bones, face, hour)), LITE.on ? (this.light ??= skinOf(this.bones, face, hour, true)) : undefined);
        if (this.o.layer) b.group.traverse((x) => x.layers.set(this.o.layer!));
        this.pool.push(b); this.group.add(b.group);
        /* (a phone's body has smaller lists of its own, body.ts: nobody reads these again) */ if (FREES.phone) for (const x of [c.body.nrm, c.body.weights, c.body.bones, ...(c.body.mat.length < 65536 ? [c.body.idx, c.body.far, c.body.small] : [])]) frees(x);
        const head = this.o.heads?.[o.key]; if (head) heads.push(import('./true-head').then(async ({ TrueHead }) => { b.head = await TrueHead.on(b, head); }));
      }
      this.slowest = Math.max(this.slowest, performance.now() - from);
    }, workers);
    await Promise.all(heads); for (const b of this.pool) b.settles();
  }
  fill(list: readonly Shape[]): void { if (this.shapes) { this.group.remove(this.shapes.mesh); this.shapes.mesh.geometry.dispose(); } this.shapes = new Shapes(list); if (this.o.night) skyLight(this.shapes.mesh.material as THREE.Material); this.group.add(this.shapes.mesh); }

  private is(a: Live): { look: LookId; dye: Dye; seed: number; tall: number; beat: number; /** pictures in a row in which they were behind something */ row: number } {
    let w = this.who.get(a.who.id);
    if (!w) this.who.set(a.who.id, (w = { look: lookOf(a.who.voice, a.who.kind), dye: a.wears ?? (this.o.dye ?? (dyeOf as (seed: number, kind: string) => Dye))(a.who.seed, a.who.kind ?? a.who.voice ?? 'shop'), seed: a.who.seed, tall: 0.97 + 0.06 * hash2(a.who.seed, 5), beat: hash2(a.who.seed, 8), row: 0 }));
    return w;
  }
  /** is any of that ball in the picture that is being drawn? For whoever hands over the street while `draw` goes through it */ readonly sees = (x: number, y: number, z: number, r: number): boolean => this.inSight(x, y, z, r);
  private inSight(x: number, y: number, z: number, r: number): boolean { this.ball.center.set(x, y + 0.9, z); this.ball.radius = r; return this.frustum.intersectsSphere(this.ball); }

  /** m: from so far on people are specks in the lens as it is now */ get small(): number { return Math.max(NEVER, SPECK * this.zoom); }
  private get zoom(): number { return (this.camera.projectionMatrix.elements[5] * (globalThis.innerHeight || 941)) / COMMON; }
  private speck(a: Live, seconds: number): void {
    const { look, dye, tall, beat } = this.is(a), sits = a.job === 'sit' || (a.seat !== undefined && a.doing === 'sit');
    this.specks!.add({ x: a.pos.x, y: a.pos.y, z: a.pos.z, facing: a.facing, pace: Math.hypot(a.vel.x, a.vel.z), beat, tall: (a.tall ?? 1) * tall * (this.figures.get(look)?.tall ?? 1.7) / 1.76, seat: sits ? a.seat ?? SEAT : null, busy: (!!a.job && a.job !== 'sit') || (!!a.pose && a.pose !== 'umbrella' && a.pose !== 'bag'), dye, brolly: a.holds?.includes('umbrella') ? a.own ?? WORN : null }, seconds);
  }
  /** Once a frame. `eye`: where nearness is counted from. `tiny`: with `far` (ViewOptions), whoever is beyond `small` and not in `street`; null as long as they stay where they were given last */
  draw(dt: number, seconds: number, eye: Vec, street: Iterable<Live>, ground: GroundProbe | null = null, tiny?: () => Iterable<Live> | null): void {
    const from = performance.now(), { pool, seen } = this;
    this.frame++; this.bones.turnOver(); this.pace += (Math.min(0.1, dt) - this.pace) * 0.1;
    this.shapes?.frame(seconds);
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse), this.camera.coordinateSystem);
    const player = this.o.player?.(), { zoom, small, specks } = this, has = new Set(pool.map((b) => b.who)), all: One[] = [], limit = specks ? AFAR : PHONE ? NEARER : FAR;
    if (specks) {
      const given = tiny?.(); if (given === null) specks.again(seconds); else specks.begin(seconds);
      // (they stay for a few pictures: as many round it as may come into it until then)
      if (given) { for (const a of given) if (this.inSight(a.pos.x, a.pos.y, a.pos.z, 2 + Math.hypot(a.pos.x - eye.x, a.pos.y - eye.y, a.pos.z - eye.z) * 0.105)) this.speck(a, seconds); specks.keeps(); }
    }
    for (const a of street) {
      if (a.body) this.reserved.add(a.body);
      const ox = a.pos.x - eye.x, oy = a.pos.y - eye.y, oz = a.pos.z - eye.z, far = Math.sqrt(ox * ox + oy * oy + oz * oz); // (of a market's 700, for every picture: Math.hypot takes several times as long)
      if (far > limit) continue;
      if (specks && far > small && !has.has(a.who.id)) {
        if (this.inSight(a.pos.x, a.pos.y, a.pos.z, 1)) this.speck(a, seconds); continue;
      }
      // (4 m round them: a long evening shadow comes into the picture before its owner does)
      const inSight = this.inSight(a.pos.x, a.pos.y, a.pos.z, 4), had = has.has(a.who.id);
      // In the market the lens can sit a whole aisle behind the customer.
      // Preserve the six fine places. Within three metres a face qualifies
      // for the near light (six metres in body.ts), even on a short screen.
      let near = far / zoom, reach = Infinity;
      if (player && inSight && far < HELD) {
        const dx = a.pos.x - player.x, dy = a.pos.y - player.y, dz = a.pos.z - player.z;
        reach = Math.sqrt(Math.min(dx * dx + dy * dy + dz * dz, ox * ox + (oy + 1.5) ** 2 + oz * oz));
        // Body.close switches to the whole material below 5.52 m.
        near = Math.min(near, 1.8 * reach);
      }
      // (whoever is neither in the picture nor near enough for a body is not reckoned at all: in the market that is most of its 700)
      if (!inSight && !had && ((near >= REACH && far >= FINE) || (a.many && near > MANY))) continue;
      const is = this.is(a), { look, dye, tall, beat } = is; if (PHONE && far > CLEAR && FOLK.hides) { is.row = FOLK.hides(a.pos.x, a.pos.y, a.pos.z) ? is.row + 1 : 0; if (is.row >= SURE) continue; }
      const seen = inSight && this.inSight(a.pos.x, a.pos.y, a.pos.z, 1);
      all.push({ a, key: a.who.id, look, dye, tall, beat, far, near, reach, seen, inSight, rank: near * (had ? KEEP : 1) + (seen ? 0 : inSight ? CLOSE : REACH + 10) });   // (whoever is in the picture comes first)
    }
    all.sort((p, q) => p.rank - q.rank);
    const got = this.hand(all.filter((x) => (x.near < REACH || x.far < FINE) && !(x.a.many && x.near * (has.has(x.key) ? KEEP : 1) > MANY)));

    const { shade, things } = this.o, rain = wornIn(this.scene);
    for (const f of this.figures.values()) f.begin();
    shade?.begin(this.scene); things?.begin();
    let bodies = 0, fine = 0, figures = 0;
    for (const x of all) {
      const { a } = x, s = this.place(x, dt), b = got.get(x.key), kit = this.figures.get(x.look), pace = Math.hypot(a.vel.x, a.vel.z);
      const does = clipOf({ pace, job: a.job, nod: a.act?.name === 'nod' }), clip = !a.holds?.includes('umbrella') ? does : does === 'walk' ? 'shade' : does === 'idle' || does === 'nod' ? 'shaded' : does, tall = (a.tall ?? 1) * x.tall, run = pace > 0.25;
      s.round += run ? (pace * dt) / ((kit?.stride(clip) ?? 1) * tall) : dt / (clip === 'nod' ? 0.7 : LOOP);
      if (shade && a.job !== 'sit') shade.add(x.key, s.x, s.y, s.z, (kit?.tall ?? 1.7) * tall, x.far);
      const close = !!b && x.seen && x.near < (PHONE ? PLAIN : FINE) && fine < FINEST;
      if (b) {
        b.group.visible = x.inSight;
        this.move(b, s, a, dt, x.near, x.inSight, ground);
        if (a.inHands && x.inSight && handsShown(b.group.position)) a.inHands(b);
        const umbrella = a.holds?.includes('umbrella') ?? false;
        b.close(close, x.near); b.shaded(umbrella, rain?.resident(x.key, s, b.doll.wp[b.rig.id.head].y * tall, umbrella));
        if (x.inSight) { bodies++; if (close) fine++; }
        if (shade && x.inSight && x.far < 22 && a.job !== 'sit') {
          const { wp, rig } = b.doll, c = Math.cos(s.facing), n = Math.sin(s.facing);
          // (the middle of a foot is a little ahead of its ankle)
          for (const f of SOLES) { const p = wp[rig.id[f]], z = p.z + 0.045; shade.sole(s.x + p.x * c + z * n, s.y, s.z + z * c - p.x * n, s.facing, p.y - rig.restPos[rig.id[f]].y); }
        }
      }
      if (!x.inSight || !kit || (PHONE && !b && figures >= FEWER)) continue;
      // A phone needs no duplicate figure for mirrors. Keep small props close
      // up. The shoulder pole and baskets span the porter's whole silhouette,
      // even on a distant figure, so keep them on the plainer body in between.
      const phoneBody = PHONE && b && this.o.night;
      if (!phoneBody) kit.add(s.x, s.y + (clip === 'sit' && a.seat ? a.seat - SEAT : 0), s.z, s.facing, tall, clip, s.round + x.beat, x.dye, !!b);
      if (!b) figures++;
      if (things) for (const t of a.holds ?? []) {
        if (phoneBody && !this.o.heldOnPhone && !(player && (close || t === 'pole'))) continue;
        if (onHead(t)) {
          if (t === 'helmet' || !covered(b ? b.o.outfit : this.heads.get(x.look))) things.held(t, b?.doll ?? null, s.x, s.y + (!b && clip === 'sit' && a.seat ? a.seat - SEAT : 0), s.z, s.facing, kit.tall, WORN, b ? undefined : kit.crown(clip, s.round + x.beat, tall, this.palm));
        } else if (b || !HANDS.has(t) && (t !== 'umbrella' || clip === 'shade' || clip === 'shaded')) {
          const load = t === 'pole' && b ? s.baskets ??= new Baskets() : undefined;
          things.held(t, b?.doll ?? null, s.x, s.y, s.z, s.facing, b ? kit.tall : kit.tall * tall, a.own ?? WORN, b || !hung(t) ? undefined : kit.hand(clip, s.round + x.beat, tall, this.palm), load, dt);
        }
      }
    }
    for (const f of this.figures.values()) f.end();
    specks?.end(); shade?.end(); things?.end(); this.o.sun?.draw();
    for (const b of pool) if (!b.who) b.group.visible = false;
    if (bodies) this.bones.picture.needsUpdate = true;
    if (!(this.frame % 120)) for (const [k, s] of this.shown) if (this.frame - s.frame > 60) this.shown.delete(k);
    Object.assign(seen, { bodies, fine, figures, specks: specks?.count ?? 0, shapes: this.shapes?.mesh.visible ? this.shapes.count : 0, ms: performance.now() - from });
  }

  /** Who gets which body: whoever has one keeps it, then the nearest first. Those left over go to people who are nearly right for them (town/looks.ts, like) */
  private hand(want: readonly One[]): Map<string, Body> {
    const got = new Map<string, Body>(), free = new Set(this.pool), own = this.reserved;
    const named = new Map<string, Body>(), whose = new Map<string, Body>();
    for (const b of this.pool) {
      if (own.has(b.key)) { named.set(b.key, b); free.delete(b); }
      else if (b.who) whose.set(b.who, b);
    }
    const held = (x: One): boolean => x.seen && Math.min(x.near, x.far) < HELD, sells = (x: One): boolean => x.a.who.role === 'vendor' && APRONS.has(x.look);
    // Let the distant edge of a full crowd yield to a new arrival. Keep a
    // metre between the thresholds so two neighbours never trade every frame.
    const yields = (y: One, x: One): boolean => !held(y) || (x.seen && x.reach < SPEAK && y.reach > SPEAK + 1);
    const give = (x: One, b: Body): void => { free.delete(b); b.give(x.key, x.a.job, x.dye); got.set(x.key, b); };
    const by = new Map<string, Body>();
    for (const x of want) {
      const mine = x.a.body && named.get(x.a.body);
      if (mine) {
        if (mine.who !== x.key) give(x, mine); else got.set(x.key, mine);
        named.delete(mine.key);
        continue;
      }
      const old = whose.get(x.key);
      if (!old) continue;
      // Only ask for a different apron while the seller is out of sight.
      (sells(x) && !old.o.outfit.apron && !held(x) ? by : got).set(x.key, old);
      free.delete(old);
    }
    // A reserved body off duty must leave the picture too.
    for (const b of named.values()) b.who = null;
    // (they choose first, but only those who are near enough for a body anyway: nobody nearer goes without one for it. From somebody who does not sell they take it in exchange for their own)
    for (let n = 0; n < Math.min(want.length, this.pool.length); n++) {
      const x = want[n]; if (got.has(x.key) || !sells(x)) continue;
      const old = by.get(x.key), fits = (b: Body): boolean => !!b.o.outfit.apron && like(b.look, x.look); let b = [...free].find(fits);
      if (!b) for (let i = want.length - 1; i >= 0; i--) {
        const y = want[i], h = got.get(y.key), swaps = !!old && !sells(y) && like(old.look, y.look); if (!h || !fits(h) || own.has(h.key) || held(y) || !(i > n || swaps)) continue;
        b = h; got.delete(y.key); if (swaps) { by.delete(x.key); give(y, old); } break;
      }
      if (b) give(x, b);
    }
    for (const [key, b] of by) if (got.has(key)) free.add(b); else got.set(key, b);
    for (const x of want) {
      if (got.has(x.key)) continue;
      let b = [...free].find((k) => k.look === x.look);
      if (!b) for (let i = want.length - 1; i >= 0 && want[i].rank > x.rank; i--) { const h = got.get(want[i].key); if (h?.look === x.look && !own.has(h.key) && yields(want[i], x)) { b = h; got.delete(want[i].key); break; } }
      if (b) give(x, b);
    }
    for (const x of want) {
      if (got.has(x.key)) continue;
      let b = [...free].find((k) => like(k.look, x.look));
      // (whoever is behind the camera can do without)
      if (!b) for (let i = want.length - 1; i >= 0 && want[i].rank > x.rank; i--) { const h = got.get(want[i].key); if (h && !own.has(h.key) && yields(want[i], x) && like(h.look, x.look) && (x.near < ANY || (x.seen && !want[i].seen))) { b = h; got.delete(want[i].key); break; } }
      if (b) give(x, b);
    }
    // (whoever is close in the picture and still has none takes any that is their size, from somebody farther off if need be)
    for (const x of want) {
      if (got.has(x.key) || !x.seen || x.near > CLOSE) continue;
      const fits = (b: Body): boolean => (b.look === 'child') === (x.look === 'child');
      let b = [...free].find((k) => !own.has(k.key) && fits(k));
      if (!b) for (let i = want.length - 1; i >= 0 && want[i].rank > x.rank; i--) { const h = got.get(want[i].key); if (h && !own.has(h.key) && yields(want[i], x) && fits(h)) { b = h; got.delete(want[i].key); break; } }
      if (b) give(x, b);
    }
    for (const b of free) b.who = null;
    return got;
  }
  /** Whom they are drawn as at this moment, in the colours they wear, so that somebody else can go on drawing the same person (yard/bodies.ts). Which body
   * somebody has depends on who else is near, not on their seed: ask before they leave the crowd. Null while they are a figure */
  roleOf(id: string): (GangRole & Required<Pick<CreateOptions, 'fittings'>>) | null {
    const b = this.pool.find((k) => k.who === id); if (!b?.worn) return null;
    const { params, seed, outfit, look, variation } = b.o; return { params, seed, outfit: inDye(outfit, b.worn), fittings: (w) => ornaments(w, look, variation) };
  }
  /** between two thoughts they go on as they were going: the far ones think only now and then */
  private place({ a, key }: One, dt: number): Shown {
    let s = this.shown.get(key);
    const { pos } = a, pace = Math.hypot(a.vel.x, a.vel.z);
    // (whoever was not reckoned in the last picture stands where he is by now: he does not come gliding from where he was)
    if (!s || s.frame !== this.frame - 1 || Math.hypot(s.x - pos.x, s.y - pos.y, s.z - pos.z) > 4) this.shown.set(key, (s = { x: pos.x, y: pos.y, z: pos.z, facing: a.facing, vx: 0, vz: 0, round: s?.round ?? 0, frame: 0 }));
    s.frame = this.frame;
    // (whoever stands and is there already, to a millimetre: most of a market)
    if (!pace && Math.abs(s.x - pos.x) + Math.abs(s.y - pos.y) + Math.abs(s.z - pos.z) < 1e-3 && Math.abs(angDiff(s.facing, a.facing)) < 1e-3 && Math.abs(s.vx) + Math.abs(s.vz) < 1e-3) { s.x = pos.x; s.y = pos.y; s.z = pos.z; s.facing = a.facing; s.vx = s.vz = 0; return s; }
    const k = 1 - Math.exp(-11 * dt), { x, z } = s;
    // (whoever steps back goes where their speed says, not where they look)
    if (a.vel.x * Math.sin(a.facing) + a.vel.z * Math.cos(a.facing) < 0) { s.x += a.vel.x * dt * 0.92; s.z += a.vel.z * dt * 0.92; } else { s.x += Math.sin(a.facing) * pace * dt * 0.92; s.z += Math.cos(a.facing) * pace * dt * 0.92; }
    s.x += (pos.x - s.x) * k; s.y += (pos.y - s.y) * k; s.z += (pos.z - s.z) * k;
    s.facing += angDiff(s.facing, a.facing) * (a.stare ? 1 - Math.exp(-4 * dt) : k);
    if (dt > 0) { const e = 1 - Math.exp(-14 * dt); s.vx += ((s.x - x) / dt - s.vx) * e; s.vz += ((s.z - z) / dt - s.vz) * e; }
    return s;
  }
  private move(b: Body, s: Shown, a: Live, dt: number, far: number, inSight: boolean, ground: GroundProbe | null): void {
    const { st } = b, pace = Math.hypot(a.vel.x, a.vel.z), walks = pace > 0.2 && !b.fresh, usual = !inSight ? 12 : far > THIRD ? 3 : far > HALF ? 2 : 1;
    // (a finished head has hair that swings: it goes with every picture)
    const glides = inSight && !b.head && !b.fresh && pace < 0.05, every = glides && !b.quick ? Math.min(MOST, Math.max(1, Math.round(POSED[far > THIRD ? 2 : far > HALF ? 1 : 0] / Math.max(1e-3, this.pace)))) : usual;
    b.due += dt; b.waits--;
    b.put(s.x, s.y, s.z, s.facing); b.group.scale.setScalar(a.tall ?? 1);
    if (!b.fresh && (glides ? b.waits > 0 : (this.frame + b.row) % every)) { b.glides(far > HALF); return; }
    st.pos.x = s.x; st.pos.y = s.y; st.pos.z = s.z; st.facing = s.facing;
    st.vel.x = walks ? s.vx : 0; st.vel.z = walks ? s.vz : 0;
    st.lookAt = a.look; st.stare = a.stare ?? 0; st.gaze = a.gaze ?? (a.stare ? a.look : null); st.action = a.act; st.seat = a.seat;
    st.face = a.expression ?? null;
    // A raised shoulder or a lean over the counter moves the head after
    // the animator set the eyes, even if a sitter has his hands full.
    // Resolve the common target again, preserving any separate eye cue.
    b.serving = !!this.o.player && (!!a.body || a.pose === 'pot' || a.pose === 'bowl' || a.pose === 'offers'
      || ((!!a.expression || typeof a.pose === 'function') && !!a.gaze && a.gaze === a.look));
    b.pose = a.pose ?? null;
    b.job = pace > 2.6 ? (a.job === 'parcel' ? 'parcel' : null) : pace > 0.25 && a.job !== 'carry' && a.job !== 'parcel' ? null : a.job;
    // (whoever is new begins in turn, so that not all of them come in the same picture)
    b.waits = b.fresh ? 1 + (b.row % 3) : every; b.update(Math.min(0.1, b.due), ground, glides ? every : 1, a.afterPose);
    b.due = 0;
  }
}
