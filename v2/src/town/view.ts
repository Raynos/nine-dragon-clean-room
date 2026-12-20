// Draws the people. The nearest few are real bodies from the hero kit, handed from one passer-by to the next and dyed in their
// colours; everybody else is a figure made from the same body (figures.ts), one draw for each of the street's few looks. The
// quests' own people come first and keep a body of their own. What a body is made of comes from a worker (tailoring.ts).
import * as THREE from 'three/webgpu';
import { givesWay } from './clearing';
import { CUTTERS, feedCloth } from './silk-work';
import { Workshops } from './service';
import { AlleyCats } from './animals/cats';
import type { Street } from './animals/footing';
import type { Vec } from '../core/hook';
import { angDiff, hash2, hashStr } from '../core/rng';
import type { FacePose } from '../hero/anim/face';
import type { Hero } from '../hero/hero';
import type { HeroState } from '../hero/state';
import { headsUrl } from '../heads/urls';
import { SQUARE_HEADS } from '../heads/parts';
import { GANG } from '../hero/gang';
import { NAMED, storyTier } from '../hero/trades';
import { kites, Wings } from './air';
import { Bikes } from './bikes';
import { Birds } from './birds';
import { Drones } from './drones';
import { Freight } from './freight';
import { Body } from './body';
import { dyeOf, type Dye, type RGB } from './clothes';
import { support } from './support';
import type { Live } from './crowd';
import { eyesOf, partner } from './eye-line';
import { Figures, clipOf } from './figures';
import { GEAR, LOOP, SEAT, rides, ROUNDS, type Job } from './jobs';
import { inLight, shadows, type Shadows, type Sunlight } from './light';
import { Lion } from './lion';
import { LOOKS, like, likest, lookOf, type LookId, type LookSpec } from './looks';
import { furniture, type Piece } from './props';
import type { Flock, Kite, Lane } from './spots';
import { Shared } from './shared';
import type { Made, Order } from './tailor';
import { dressStreet, kitOf, tailoring } from './tailoring';

/** a body goes no farther off than this (m) */
const REACH = { phone: 22, desktop: 34 } as const;
/** a quest person's own body is begun when they are this near, long before it is seen (m) */
const AHEAD = { phone: 44, desktop: 90 } as const;
/** the layer that mirrors skip: look/kit.ts's, by value, so that the street does not bring the look's code with it */
export const LAYER_SMALL = 1;
/** who has a body keeps it until somebody else is this much nearer (m) */
const KEEP = 4;
/** with every body like them taken, somebody this near gets one that is nearly right (m) */
const ANY = 9;
/** bodies farther off than these move on every second frame, and on every third (m) */
const HALF = 9, THIRD = 17;
/** nobody is drawn beyond this (m) */
const FAR = 140;

/** the top of a head, in metres: over the feet, and in front of them (an old back bends) */
export interface Crown { up: number; out: number }
const _c = new THREE.Vector3();
export function crownOf(h: Hero): Crown { const p = h.sockets.head.getWorldPosition(_c).sub(h.group.position), a = h.group.rotation.y; return { up: p.y, out: p.x * Math.sin(a) + p.z * Math.cos(a) }; }

/** Somebody to draw. `key` is who they are: the same body every time. */
export interface Figure {
  /** Story actors with a precise floor mark, including the moving train. */
  acted?: boolean;
  freeHands?: boolean;
  key: string; pos: Vec; facing: number;
  /** m/s along `facing` */
  pace: number;
  /** what they look at */
  look?: Vec | null;
  gaze?: Vec | null;
  /** HeroState's */
  talk?: number; face?: FacePose | null; action?: HeroState['action'];
  /** over 0: they are the one speaking, a line with a voice or without; somebody is speaking to them (hero/state.ts) */
  speak?: number; listen?: number;
  /** over 0: something has stopped them, and `look` is where it is: they turn to it and stare (hero/state.ts) */
  stare?: number;
  /** what their hands are at */
  job?: Job | null;
  /** what they sit on, over the floor (m) */
  seat?: number;
  down?: HeroState['down'];
  contact?: HeroState['contact'];
  /** who they are, when the street may not choose: 0 man to 1 woman, and years */
  sex?: number; age?: number; /** m */ height?: number;
  /** the pose of what carries them, if something does: they and their feet go along with it */
  on?: Vec & { yaw: number };
  /** one of many: dressed from the street's own pool, and never given a body made for them */
  plain?: boolean;
}

interface Shown { pos: Vec; on?: Figure['on'] | null; facing: number; vel: Vec; /** how often round its clip a figure has been */ round: number }
interface One { f: Figure; look: LookId; dye: Dye; seed: number; ours: boolean; near: number; far: number }
const FIGURE = 1.72, STILL: Vec = { x: 0, y: 0, z: 0 };
/** soft shadows at most: people, and pigeons on the ground */
const SHADES = 320;
/** farther than this from its lanes a place's drones are not drawn (m) */
const FLIES = 110;
const FRAMES: readonly RGB[] = [0x2f6fc0, 0x1f8a5a, 0xc22c22, 0x23232a, 0xe0b030].map((c) => new THREE.Color(c).toArray() as RGB);

export class TownView {
  readonly group = new THREE.Group();
  /** The playable courier shares the residents' contact-shadow pass. */
  courier: Hero | null = null;
  /** ms the last body held the frame while it was put together, and the most any did */
  made = 0; slowest = 0;
  /** how many bodies there are, and how many figures and bodies were drawn last */
  get bodies(): number { return this.pool.length + this.own.size; }
  /** The story body or nearest live stand-in for this role. A distant figure
   * has no skeleton or attachment points. */
  actor(id: string): Hero | null {
    return this.own.get(id)?.hero ?? this.pool.find(b => b.who === id && b.hero.group.visible)?.hero ?? null;
  }
  readonly seen = { bodies: 0, figures: 0 };
  private readonly pool: Body[] = [];
  private readonly own = new Map<string, Body>();
  private readonly figures = new Map<LookId, Figures>();
  /** the street's shaders: who else is a person on this street wears them too (combat/bodies.ts) */
  readonly shared = new Shared();
  private readonly shown = new Map<string, Shown>();
  private readonly who = new Map<string, Pick<One, 'look' | 'dye' | 'seed'>>();
  private readonly tall = new Map<string, number>();
  private readonly shade: Shadows;
  private readonly bikes = new Bikes();
  private readonly workshops: Workshops;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly frustum = new THREE.Frustum();
  private readonly ball = new THREE.Sphere();
  private frame = 0;

  constructor(scene: THREE.Scene, private readonly tier: 'phone' | 'desktop', private readonly camera: THREE.Camera | null = null, private readonly sun: Sunlight | null = null) {
    this.shade = shadows(SHADES, sun);
    this.workshops = new Workshops(tier === 'phone');
    this.group.add(this.workshops.group); this.fit(this.workshops.group);
    this.bikes.add(0, -50, 0, 0, 0, 0, true, FRAMES[0]); this.bikes.end(); this.group.add(this.bikes.mesh); this.fit(this.bikes.mesh);
    this.group.add(this.shade); this.fit(this.shade);
    scene.add(this.group);
  }
  /** where the top of somebody's head is, for a name to hang over: their own body's, or the figure's */
  crown(key: string): Crown {
    const b = this.own.get(key) ?? this.pool.find((x) => x.who === key);
    return b && b.hero.group.visible ? crownOf(b.hero) : { up: this.tall.get(key) ?? FIGURE, out: 0 };
  }

  // ---------------------------------------------------------------- making them
  /**
   * Asks for everybody, and waits for what the first picture needs: the figures, and the bodies of the quests' people who
   * are near. The street's own bodies come as the worker has them, and until then their people are figures.
   */
  async make(yours: readonly Figure[]): Promise<void> {
    const pool: Promise<void>[] = [], figures: Promise<void>[] = [], street = dressStreet(this.tier), own = yours.map((f) => this.theirs(f));
    for (const { look, o, done } of street) {
      if (o.figure) figures.push(done.then((m) => { const f = new Figures(m.figure!); this.figures.set(look, f); this.group.add(f.mesh); this.fit(f.mesh); f.begin(); f.add(0, -50, 0, 0, 1, 'idle', 0, dyeOf(1, 'shop')); f.end(); }));
      pool.push(done.then(async (m) => { await this.turn(); const b = this.body(o, m, look, LOOKS[look].props); this.pool.push(b); }));
    }
    this.shade.count = 1;
    await Promise.all([...own, ...figures, pool[0]]);
  }
  /**
   * Draws each of them once behind the loading screen, one a frame, so that the street's few shaders are built there: they
   * are all it will ever need, whoever comes later. `drawn`: when the next frame has been (View.drawn).
   */
  async rehearse(drawn: () => Promise<void>): Promise<void> {
    for (const o of this.group.children) o.visible = false;
    for (const b of this.pool) b.laden(true);
    // The phone uploads the opening's actor, a street body with props, and
    // one instance of the shared crowd shader. Other bodies upload in view.
    const cast = this.tier === 'phone'
      ? [this.own.get('shan')?.hero.group, this.pool[0]?.hero.group, this.figures.values().next().value?.mesh, this.shade]
        .filter(o => o !== undefined)
      : [...this.group.children];
    this.rehearsal.total = cast.length;
    for (const o of cast) {
      const cull = o.frustumCulled;
      o.frustumCulled = false; o.visible = true;
      await drawn();
      o.visible = false; o.frustumCulled = cull;
      this.rehearsal.done++;
    }
    for (const o of this.group.children) o.visible = true;
    for (const b of this.pool) b.laden(false);
  }
  readonly rehearsal = { done: 0, total: 0 };
  ready(): void { for (const b of [...this.pool, ...this.own.values()]) this.show(b, false); this.playing = true; }
  /** A body nobody sees is out of the scene altogether: three.js works out every bone of what is in it, hidden or not */
  private show(b: Body, on: boolean): void {
    const { group } = b.hero;
    group.visible = on;
    if (on && !group.parent) this.group.add(group); else if (!on && group.parent) this.group.remove(group);
  }
  private playing = false;
  /** one at a time, each in a frame of its own: what is left to do here takes a few ms */
  private queue: Promise<void> = Promise.resolve();
  private turn(): Promise<void> { return (this.queue = this.queue.then(() => new Promise((go) => { if (this.playing) requestAnimationFrame(() => requestAnimationFrame(() => go())); else setTimeout(go); }))); }
  private readonly asked = new Set<string>();
  prepare(cast: readonly Figure[]): void {
    for (const f of cast) if (!this.asked.has(f.key)) void this.theirs(f);
  }
  /** somebody of the quests' gets a body of their own */
  private async theirs(f: Figure): Promise<void> {
    if (this.asked.has(f.key)) return;
    this.asked.add(f.key);
    const { seed, dye } = this.is(f, true, null), age = f.age ?? 35, params = Object.fromEntries(Object.entries({ sex: f.sex, age, height: f.height }).filter(([, v]) => v !== undefined));
    // (who the story has drawn as themselves comes as drawn, in their own colours: hero/trades.ts)
    const named = f.key === 'visor' ? GANG.visor_blade[0] : f.key === 'pole' ? GANG.red_pole[0] : f.key === 'hawk' ? GANG.neon_hawk[0] : f.key === 'mask' ? GANG.red_mask[0] : (NAMED as Readonly<Record<string, (typeof NAMED)[keyof typeof NAMED] | undefined>>)[f.key];
    const headPart = this.tier === 'phone' && SQUARE_HEADS.some(id => id === f.key) ? 'square' : 'rest';
    const o: Order = named ? { key: f.key, seed: named.seed, tier: storyTier(f.key, this.tier), params: named.params as Order['params'], outfit: f.freeHands ? { ...named.outfit, held: null } : named.outfit, heads: headsUrl(this.tier, headPart) } : { key: f.key, seed, params, ...support(f.key, seed, age, this.tier, kitOf(this.tier)) }, m = await tailoring().make(o);
    await this.turn();
    const b = this.body(o, m, null, []);
    if (!named) b.dye(dye);
    this.own.set(f.key, b);
  }
  private body(o: Order, m: Made, look: LookId | null, props: LookSpec['props']): Body {
    const from = performance.now(), face = new THREE.Texture(m.face as unknown as HTMLImageElement);
    face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.generateMipmaps = true; face.needsUpdate = !!m.face;
    const b = new Body(o, m, face, this.shared, look, props);
    // (a phone has one shadow map, for the hero and the near walls)
    if (this.tier === 'phone') b.hero.group.traverse((x) => { x.castShadow = false; });
    this.fit(b.hero.group);
    b.hero.group.visible = false;
    this.group.add(b.hero.group);
    this.made = performance.now() - from;
    this.slowest = Math.max(this.slowest, this.made);
    return b;
  }
  /** Puts something of the street's into the look's light. A phone's wet ground does not mirror people: it would draw each of them twice, and build their shaders twice */
  private fit(o: THREE.Object3D): void { if (this.sun) inLight(o, this.sun); if (this.tier === 'phone') o.traverse((x) => x.layers.set(LAYER_SMALL)); }

  /** how wet they are, 0 to 1 */
  wet(k: number): void { this.shared.wet(k); }

  /** what stands about: stalls, stools, the drum */
  furnish(list: readonly Piece[]): void {
    if (!list.length) return;
    const m = new THREE.Mesh(furniture(list), givesWay(new THREE.MeshStandardNodeMaterial({ roughness: 0.85, vertexColors: true })));
    m.castShadow = this.tier === 'desktop'; m.receiveShadow = true; m.name = 'furniture';
    this.group.add(m); this.fit(m);
  }

  /** what is in the air over a place */
  fly(list: readonly Kite[], flocks: readonly Flock[], lanes: readonly Lane[] = []): void {
    if (list.length) { const k = kites(list); this.sails.push(k); this.group.add(k); this.fit(k); }
    if (flocks.length) { const w = new Wings(new Birds(flocks), this.tier === 'phone'); this.wings.push(w); this.group.add(w.mesh); this.fit(w.mesh); }
    if (lanes.length) { const f = new Freight(new Drones(lanes)); this.freight.push(f); this.group.add(f.mesh); this.fit(f.mesh); }
  }
  private readonly sails: ReturnType<typeof kites>[] = [];
  cats: AlleyCats | null = null;
  shopCats(city: Street, ready: (p: Vec) => boolean): void {
    this.cats = new AlleyCats(city, ready, this.tier === 'phone', p => this.inSight(p, 1.62));
    this.group.add(this.cats.mesh);
    this.fit(this.cats.mesh);
  }
  readonly wings: Wings[] = [];
  readonly freight: Freight[] = [];

  /** a lion dances here, in a ring so wide (m) */
  dance(at: Vec, wide: number): void { const l = new Lion(at, wide); if (this.tier === 'phone') l.mesh.castShadow = false; this.group.add(l.mesh); this.fit(l.mesh); this.lions.push(l); }
  private readonly lions: Lion[] = [];

  // ---------------------------------------------------------------- drawing them
  /** how somebody looks, the same every time they come by */
  private is(f: Figure, theirs: boolean, a: Live | null): Pick<One, 'look' | 'dye' | 'seed'> {
    let w = this.who.get(f.key);
    if (!w) {
      const seed = theirs ? 1 + (hashStr(f.key) % 100000) : a!.who.seed, kind = a?.who.kind;
      this.who.set(f.key, (w = { look: theirs ? likest(f.sex, f.age, f.height) : lookOf(a!.who.voice, kind), dye: dyeOf(seed, kind ?? a?.who.voice ?? 'shop'), seed }));
    }
    return w;
  }
  private inSight(p: Vec, r: number): boolean { return !this.camera || this.frustum.intersectsSphere((this.ball.center.set(p.x, p.y + 0.9, p.z), (this.ball.radius = r), this.ball)); }

  /** Once a frame. `talk`: the street's speaker, what their face does, and who listens to them; `yoursAt`: the hero */
  draw(dt: number, eye: Vec, street: Iterable<Live>, yours: readonly Figure[], talk: { speaker: Live | null; party: readonly Live[]; face: FacePose | null; loud: number }, yoursAt: Vec | null = null, go: Vec = STILL, danger: readonly Vec[] = []): void {
    if (!this.playing) return;
    this.frame++;
    this.workshops.begin(dt);
    if (this.camera) this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse), this.camera.coordinateSystem);
    // A customer at the counter needs the operator's actual hands. On a
    // phone the other person in the queue may share their only adult rig.
    const serving = (f: Figure, far: number) => far < ANY && (f.job === 'sell' || f.job === 'cook') &&
      (this.workshops.station(f.key) || CUTTERS.has(f.key)) && yoursAt && gap(f.pos, yoursAt) < 4 && this.inSight(f.pos, 2) ? 12 : 0;
    const all: One[] = yours.map((f) => {
      const far = gap(f.pos, eye);
      return { f, ...this.is(f, true, null), ours: !!f.plain, near: f.plain ? far - KEEP - serving(f, far) : -1000 + far, far };
    });
    const has = new Set(this.pool.map((b) => b.who));
    for (const a of street) {
      const other = partner(a, talk.speaker, talk.party);
      const target = other && eyesOf(other, this.actor(other.who.id));
      const key = a.who.id, far = gap(a.pos, eye), speaks = talk.speaker === a, s = talk.speaker, f: Figure = {
        key, pos: a.pos, facing: a.facing, pace: Math.hypot(a.vel.x, a.vel.z), action: a.act, job: a.job, seat: a.seat, stare: a.stare,
        look: target ?? a.look, gaze: target,
        ...(speaks && { face: talk.face, talk: talk.loud, speak: 1 }), ...(s && !speaks && talk.party.includes(a) && { listen: 1 }),
      };
      // The wheel belongs to the bench. It stays on the spindle even
      // when its operator is startled or swaps to a distant figure.
      if (CUTTERS.get(key)?.work === 'sewing') {
        const machine = this.workshops.machine;
        machine.group.visible = true;
        if (a.job === 'sell' && !f.stare) machine.set(this.workshops.seconds);
      }
      all.push({ f, ...this.is(f, false, a), ours: true, far, near: far - serving(f, far) - (has.has(key) ? KEEP : 0) - (speaks ? 8 : target ? 5 : 0) + (this.inSight(a.pos, 2) ? 0 : 12) });
    }
    all.sort((a, b) => a.near - b.near);
    const seen = new Set(all.map((x) => x.f.key));
    for (const k of this.shown.keys()) if (!seen.has(k)) this.shown.delete(k);

    // ---- who gets a body: the nearest, theirs before ours
    const reach = REACH[this.tier], got = new Map<string, Body>(), free = new Set(this.pool);
    for (const f of yours) if (this.playing && !f.plain && !this.asked.has(f.key)
      && (f.acted || gap(f.pos, eye) < AHEAD[this.tier])) void this.theirs(f);
    const want = all.filter((x) => x.far < reach);
    // Reserve exact matches before lending spares. A closer porter keeps
    // his pole even if a free cook of the same age could cover the part.
    for (const x of want) {
      const b = x.ours ? this.pool.find(k => k.who === x.f.key && k.look === x.look) : this.own.get(x.f.key);
      if (b) { got.set(x.f.key, b); free.delete(b); }
    }
    const assign = (x: (typeof want)[number], b: Body) => {
      free.delete(b);
      if (b.who !== x.f.key) { b.job = x.f.job ?? null; b.give(x.f.key); b.dye(x.dye); }
      got.set(x.f.key, b);
    };
    for (const x of want) {
      if (!x.ours || got.has(x.f.key)) continue;
      let b = [...free].find(k => k.look === x.look);
      if (!b) {
        for (let i = want.length - 1; i >= 0 && want[i].near > x.near; i--) {
          const y = want[i], held = got.get(y.f.key);
          if (y.ours && held?.look === x.look) { b = held; got.delete(y.f.key); break; }
        }
      }
      if (b) assign(x, b);
    }
    if (free.size) for (const x of want) {
      if (!x.ours || got.has(x.f.key) || x.far >= ANY) continue;
      const accepts = (k: Body) => k.look && like(k.look, x.look) &&
        (!x.f.job || LOOKS[x.look].props.every(p => (LOOKS[k.look!].props as readonly string[]).includes(p)));
      const b = [...free].find(k => k.who === x.f.key && accepts(k)) ?? [...free].find(accepts);
      if (b) assign(x, b);
    }
    for (const b of free) b.who = null;

    // ---- everybody, where they are now
    for (const f of this.figures.values()) f.begin();
    this.bikes.begin();
    this.shade.begin();
    let n = this.courier ? this.shade.feet(0, this.courier, true) : 0, bodies = 0, figures = 0;
    for (const x of all) {
      const { f, far } = x, s = this.place(f, dt), b = got.get(f.key), look = x.look, kit = this.figures.get(look) ?? this.figures.values().next().value;
      const clip = clipOf({ pace: f.pace, job: f.job, nod: f.action?.name === 'nod' }), riding = rides(f.job), tall = riding ? 1 : x.ours ? 0.97 + 0.06 * hash2(x.seed, 5) : (f.height ?? LOOKS[look as 'child'].height ?? 1.7) / (kit?.tall ?? FIGURE);
      s.round += riding ? (f.pace * dt) / (GEAR * ROUNDS) : f.pace > 0.25 ? (f.pace * dt) / ((kit?.stride(clip) ?? 1) * tall) : dt / (clip === 'nod' ? 0.7 : LOOP);
      const sight = far < FAR && this.inSight(s.pos, this.tier === 'phone' ? 1.4 : 4);
      if (b && riding) b.beat((s.round + hash2(x.seed, 8)) * LOOP);
      if (b) this.move(b, s, f, dt, far, sight, yoursAt);
      if (b && b.age > 1) this.show(b, sight);
      if (!sight) continue;
      if (b && b.age > 1) bodies++;
      else if (kit) { kit.add(s.pos.x, s.pos.y + (clip === 'sit' && f.seat ? f.seat - SEAT : 0), s.pos.z, s.facing, tall, clip, s.round + hash2(x.seed, 8), x.dye); figures++; }
      if (riding) {
        const sin = Math.sin(s.facing), cos = Math.cos(s.facing), turns = (s.round + hash2(x.seed, 8)) * ROUNDS;
        this.bikes.add(s.pos.x, s.pos.y, s.pos.z, s.facing, turns * GEAR, turns, hash2(x.seed, 31) < 0.55, FRAMES[x.seed % FRAMES.length]);
        for (const k of [-0.5, 0.6]) if (n < SHADES) this.shade.setMatrixAt(n++, this.m.compose(this.p.set(s.pos.x + sin * k, s.pos.y, s.pos.z + cos * k), this.q.identity(), this.s.set(0.4, 1, 0.4)));
      }
      this.tall.set(f.key, tall * (kit?.tall ?? FIGURE));
      if (n < SHADES) this.shade.setMatrixAt(n++, this.m.compose(this.p.set(s.pos.x, s.pos.y, s.pos.z), this.q.identity(), this.s.setScalar(tall)));
      if (b && !riding && far < 13 && b.age > 1) n = this.shade.feet(n, b.hero);
    }
    for (const l of this.lions) if ((l.mesh.visible = gap(l.where, eye) < FAR && this.inSight(l.where, 2.5))) l.draw(dt, yoursAt ?? eye, 0.6);
    for (const k of this.sails) k.userData.time.value += dt;
    for (const f of this.freight) { f.drones.tick(Math.min(dt, 0.05), yoursAt ?? eye); if ((f.mesh.visible = f.drones.far(eye) < FLIES)) f.draw(dt); }
    if (this.cats?.frame(dt, eye, yoursAt ?? eye, go, danger, all)) n = this.cats.shadows(this.shade, n);
    for (const w of this.wings) {
      w.birds.tick(Math.min(dt, 0.05), yoursAt ?? eye, go, danger);
      // From under a roof only a flying bird can clear its edge. Allow
      // enough margin in the frustum for a full wingspan and the next beat.
      w.mesh.visible = w.birds.all.some(b => (b.up || b.pos.y < eye.y + 4) && gap(b.pos, eye) < 50 && this.inSight(b.pos, 1.45));
      if (!w.mesh.visible) continue;
      w.draw();
      for (const b of w.birds.all) {
        const { x, y, z } = b.pos;
        if (!b.up && gap(b.pos, eye) < 45) {
          n = b.perched
            ? this.shade.patch(n, x, y - 0.047, z + 0.018, 0, 0.24, 0.15, 0.72)
            : this.shade.patch(n, x, y - 0.036, z, b.facing, 0.28, 0.46, 0.62);
        }
      }
    }
    for (const f of this.figures.values()) f.end();
    this.bikes.end();
    const used = new Set(got.values());
    for (const b of [...this.pool, ...this.own.values()]) if (!used.has(b)) this.show(b, false);
    this.shade.end(n);
    this.seen.bodies = bodies; this.seen.figures = figures;
  }

  /** between ticks they go on as they were going; the far ones are thought about only now and then */
  private place(f: Figure, dt: number): Shown {
    let s = this.shown.get(f.key);
    if (!s || gap(s.pos, f.pos) > 4) this.shown.set(f.key, (s = { pos: { ...f.pos }, facing: f.facing, vel: { x: 0, y: 0, z: 0 }, round: s?.round ?? 0 }));
    if (f.on && s.on) for (const a of ['x', 'y', 'z'] as const) s.pos[a] += f.on[a] - s.on[a];
    s.on = f.on ?? null;
    if (f.acted || f.on && f.job === 'sit') {
      Object.assign(s.pos, f.pos);
      s.facing = f.facing;
      s.vel.x = Math.sin(f.facing) * f.pace; s.vel.z = Math.cos(f.facing) * f.pace;
      return s;
    }
    const k = 1 - Math.exp(-11 * dt), x = s.pos.x, z = s.pos.z;
    s.pos.x += Math.sin(f.facing) * f.pace * dt * 0.92; s.pos.z += Math.cos(f.facing) * f.pace * dt * 0.92;
    for (const a of ['x', 'y', 'z'] as const) s.pos[a] += (f.pos[a] - s.pos[a]) * k;
    // (who turns to stare at something turns as somebody would who has just heard it)
    s.facing += angDiff(s.facing, f.facing) * (f.stare ? 1 - Math.exp(-4 * dt) : k);
    if (dt > 0) { const e = 1 - Math.exp(-14 * dt); s.vel.x += ((s.pos.x - x) / dt - s.vel.x) * e; s.vel.z += ((s.pos.z - z) / dt - s.vel.z) * e; }
    return s;
  }
  private move(b: Body, s: Shown, f: Figure, dt: number, far: number, sight: boolean, customer?: Vec | null): void {
    const { st } = b, { group } = b.hero, riding = rides(f.job), walks = f.pace > 0.2 && b.age > 1 && !riding, every = !sight ? 12 : far > THIRD ? 3 : far > HALF ? 2 : 1;
    const station = this.workshops.station(f.key);
    const tailor = f.job === 'sell' && !f.stare && !f.contact && f.pace < .05 && CUTTERS.get(f.key);
    if (station) this.workshops.wear(station, b.hero, sight && b.age > 0);
    const bench = (f.job === 'sell' || f.job === 'cook') && !f.stare && !f.contact && f.pace < .05 && station;
    if (bench) bench.root.visible = sight && b.age > 0;
    b.due += dt;
    Object.assign(st.pos, s.pos);
    if (f.on && b.on) b.hero.carried(b.on, f.on);
    b.on = f.on ?? null;
    st.facing = s.facing;
    // (a body two frames old has to have been drawn up once: the cloth and the pose come from there)
    if (b.age++ > 1 && (this.frame + b.hero.group.id) % every) { group.position.set(s.pos.x, s.pos.y, s.pos.z); group.rotation.y = s.facing; return; }
    st.vel.x = walks ? s.vel.x : 0; st.vel.z = walks ? s.vel.z : 0;
    st.lookAt = f.look ?? null;
    st.action = f.action ?? null; st.talk = f.talk ?? 0; st.face = f.face ?? null; st.speak = f.speak ?? 0; st.listen = f.listen ?? 0; st.stare = f.stare ?? 0; st.gaze = f.gaze ?? (f.stare ? st.lookAt : null);
    // (sitting still over a moving saddle: only the wind says that they go)
    st.wind = riding ? { x: -s.vel.x, y: 0, z: -s.vel.z } : null;
    b.job = riding ? f.job! : f.pace > 2.6 ? (f.job === 'parcel' ? 'parcel' : null) : f.pace > 0.25 && f.job !== 'carry' && f.job !== 'parcel' ? null : (f.job ?? null);
    st.seat = f.seat;
    st.down = f.down ?? null;
    st.contact = f.contact;
    if (bench) { b.job = null; this.workshops.move(bench, st, customer); }
    if (tailor) { b.job = null; feedCloth(tailor, st, this.workshops.seconds); }
    b.update(Math.min(0.1, b.due), far < 14);
    b.due = 0;
  }
}

const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
