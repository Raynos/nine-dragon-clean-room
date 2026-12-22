// The new game's page: Ren Tao, a ground under him, and nothing of the old city. It loads the ground in cells round him, moves
// him in fixed ticks, draws him between two of them, and times every part of the frame.
//
// For another page or another lane: `Page.open(canvas, ground, options)`, then hang your own work on `ticks` and `frames`, or
// bring your own mover (`mover`) or body (`body`). Everything it holds is public.
import { HisSounds } from '../audio/his-sounds';
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import type { Anchor, Vec } from '../core/hook';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rescue } from '../core/rescue';
import { RoomStream } from '../core/rooms';
import { damp } from '../core/rng';
import type { CellId } from '../core/space';
import { CellStream } from '../core/stream';
import { M } from '../metrics';
import { Back } from '../move/back';
import { Climber } from '../move/climber';
import { FallCam } from '../move/fall-cam';
import { hookPicture, Sight } from '../move/sight';
import { FarView, showsFar } from '../far/far';
import type { Seen } from '../far/seen';
import { FrameGovernor, TickClock } from '../render/frames';
import { fullRatio, pickTier, type Tier } from '../render/tier';
import { touchControls, type ThumbKit } from '../ui/touch';
import type { Ways } from '../ways/bundle';
import { TileNav } from '../ways/nav';
import { Body } from './body';
import { Cells, type Mesh, type PageCell } from './cells';
import { Drawing, type MakeLook } from './draw';
import type { Built, Station } from './ground';
import { Parts } from './parts';

export interface Options {
  query?: URLSearchParams; tier?: Tier;
  /** another mover for this ground than the hero of src/move */
  mover?: (place: Place, at: Vec, facing: number, built: Built) => Climber;
  /** the camera of a long fall, and the marks on his landing, on ledges and on hook points (src/move). Left out: on, unless the page brings its own mover and so its own camera */
  helps?: boolean;
  /** his steps, landings, hook and umbrella, and the page's audio with them. Only when asked for, until every page that had its own has moved over (S8) */
  sounds?: boolean;
  /** another material, light and last step than the plain ones (draw.ts, Look) */
  look?: MakeLook;
  /** false for a look whose last step smooths the edges itself (src/look/dark.ts): it cannot read a picture that has four samples a dot. Else true */
  antialias?: boolean;
  /** this ground's routes, made beforehand (tools/ways.mjs): a tile is in `page.nav` while its cell is in */
  ways?: Ways;
  /** which cells show from where, made beforehand (tools/seen.mjs). Without it every far cell in view is drawn */
  seen?: Seen;
}

export class Page {
  readonly stream: CellStream;
  readonly rooms: RoomStream;
  /** the city beyond the cells that are in */
  readonly far: FarView<Mesh>;
  readonly hero: Climber;
  /** dying, and standing again */
  readonly back: Back;
  readonly body: Body;
  readonly cam: SpringCamera;
  /** leans over on a long way down until his landing is in the picture; and the marks. Null: the page has its own */
  readonly fall: FallCam | null;
  readonly sight: Sight | null;
  /** what he sounds like, and the page's audio (`sounds.audio`). Null: the page is silent, or has its own */
  readonly sounds: HisSounds | null;
  readonly input: Input;
  readonly rescue: Rescue;
  readonly parts = new Parts();
  /** the way over the ground that is in; empty without `ways` */
  readonly nav = new TileNav();
  /** called after he moved, once a tick; and once a frame before it is drawn */
  readonly ticks: ((dt: number) => void)[] = [];
  readonly frames: ((dt: number, feet: Vec) => void)[] = [];
  /** where he is drawn: between two ticks */
  readonly feet: Vec;
  time = 0;
  held = false;
  paused = false;
  /** what is to be drawn again, because something in it has come or gone: one a tick, in this order. A house's rooms are drawn
   *  before the block they replace goes, and the block again before they go */
  private readonly stale = new Set<`cell ${CellId}` | `house ${string}`>();
  private readonly was: Vec;
  private readonly looked = { x: 0, y: 0 };
  private readonly clock = new TickClock();
  private readonly drawTouch: ReturnType<typeof touchControls>;
  /** which discs a thumb has, where that is not the usual three */
  thumbs: ThumbKit | undefined;
  private last = 0;
  private readonly marked: Anchor[] = [];

  private constructor(readonly canvas: HTMLCanvasElement, readonly built: Built, readonly cells: Cells, readonly phys: Physics, readonly place: Place, readonly drawing: Drawing, readonly tier: Tier, start: Station, o: Options) {
    const cost = this.parts;
    this.stream = new CellStream(place, { has: (id) => cells.has(id), load: async (id) => cost.time('load', () => cells.make(id, (b) => phys.absent(b))) }, {
      add: (id, data) => { drawing.add(id, data as PageCell); this.far.isNear(id, true); const t = o.ways?.tile(id); if (t) this.nav.put(id, t); },
      remove: (id) => { this.far.isNear(id, false); drawing.remove(id); this.nav.drop(id); this.drawn(`cell ${id}`); },
    });
    this.far = new FarView({ ids: cells.ids, make: (id) => cells.make(id, (b) => phys.isGone(b.of ?? '') || !showsFar(b)).mesh }, drawing.far, o.seen ?? null);
    this.rooms = new RoomStream(phys, built.rooms ?? [], {
      add: (r) => { this.stale.add(`house ${r.of}`); for (const c of cells.holding('room', r.id)) this.stale.add(`cell ${c}`); },
      remove: (r) => { for (const c of cells.holding('room', r.id)) this.stale.add(`cell ${c}`); this.stale.add(`house ${r.of}`); },
    });
    for (const id of o.ways?.ids ?? []) this.nav.gates(id, o.ways!.gates(id));
    this.hero = (o.mover ?? ((p, at, facing) => new Climber(p, at, facing, built.catches)))(place, start.at, start.facing, built);
    this.sounds = o.sounds ? HisSounds.open(this.hero, tier.name, o.query) : null;
    this.feet = { ...start.at }; this.was = { ...start.at };
    this.back = new Back(this.hero, () => start);
    this.rescue = new Rescue(this.hero, () => start.at);
    this.cam = new SpringCamera(phys); this.cam.yaw = start.facing + Math.PI;
    const helps = o.helps ?? !o.mover; this.fall = helps ? new FallCam(this.hero, this.cam) : null; this.sight = helps ? new Sight(hookPicture()) : null;
    if (this.sight) drawing.scene.add(this.sight.group);
    this.input = new Input(canvas);
    this.body = new Body(tier.name === 'phone');
    drawing.scene.add(this.body.group);
    this.drawTouch = touchControls(this.input, matchMedia('(pointer: coarse)').matches);
    const resize = () => drawing.size(innerWidth, innerHeight, fullRatio(tier, innerWidth, innerHeight, devicePixelRatio));
    addEventListener('resize', resize); resize();
  }

  static async open(canvas: HTMLCanvasElement, built: Built, o: Options = {}): Promise<Page> {
    const q = o.query ?? new URLSearchParams(), tier = o.tier ?? pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: screen.width, height: screen.height });
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: o.antialias ?? true, forceWebGL: q.get('gl') === '1' });
    const [phys] = await Promise.all([Physics.create(), renderer.init()]);
    const start = built.stations.find((s) => s.id === q.get('at')) ?? built.stations[0];
    const drawing = new Drawing(renderer, tier);
    if (o.look) await drawing.use(o.look, tier);
    const page = new Page(canvas, built, new Cells(built), phys, new Place(phys), drawing, tier, start, o);
    for (const l of built.geo.labels) page.drawing.label(l);
    return page;
  }
  get backend(): string { return (this.drawing.renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU'; }

  go(at: Vec, facing = this.hero.facing): void {
    this.hero.teleport(at, facing); this.rescue.placed(); this.back.placed(); Object.assign(this.was, at); this.cam.yaw = facing + Math.PI;
  }

  /** A building is gone, or has come loose and is somebody else's to draw. In this very tick: its blocks, its rooms and its hook points.
   *  Its floors are shut one building a tick. The promise is kept when it is out of the picture too, one cell a tick: until then draw your own over it. It
   *  stays gone when its cells unload and load again. (Marked holds and awnings, src/move/catches.ts, do not say whose they are.) */
  dropBuilding(of: string): Promise<void> {
    for (const r of this.rooms.of(of)) this.stale.add(`house ${r.of}`);
    this.place.removeBuilding(of); this.rooms.removeBuilding(of);
    this.floors.push(() => { for (const c of this.cells.holding('of', of)) for (const b of this.cells.solid(c).boxes) if (b.of === of) { const r = b.rot ? Math.hypot(b.hx, b.hy, b.hz) : 0, x = r || b.hx, y = r || b.hy, z = r || b.hz; this.nav.close({ x: b.x - x, y: b.y - y, z: b.z - z }, { x: b.x + x, y: b.y + y + 0.15, z: b.z + z }, of); } });
    return this.changed(of);
  }
  /** all of that undone */
  restoreBuilding(of: string): Promise<void> {
    this.place.restoreBuilding(of, [...this.cells.holding('of', of)].map((c) => [c, this.cells.solid(c)])); this.rooms.restoreBuilding(of); this.floors.push(() => this.nav.open(of));
    return this.changed(of);
  }
  private readonly floors: (() => void)[] = [];
  private readonly waits: { left: Set<string>; done: () => void }[] = [];
  private changed(of: string): Promise<void> {
    const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const c of this.cells.holding('of', of)) { this.far.again(c); for (const b of this.cells.solid(c).boxes) if (b.of === of) { const r = b.rot ? Math.hypot(b.hx, b.hy, b.hz) : 0; for (const [a, h] of [['x', b.hx], ['y', b.hy], ['z', b.hz]] as const) { min[a] = Math.min(min[a], b[a] - (r || h)); max[a] = Math.max(max[a], b[a] + (r || h)); } } }
    if (max.x > min.x) this.far.gap(min, max);
    const left = new Set<string>(); for (const c of this.cells.holding('of', of)) if (this.drawing.has(c)) { this.stale.add(`cell ${c}`); left.add(`cell ${c}`); }
    if (this.stale.has(`house ${of}`)) left.add(`house ${of}`);
    return left.size ? new Promise((done) => { this.waits.push({ left, done }); }) : Promise.resolve();
  }
  private drawn(k: string): void { for (let i = this.waits.length; i--;) { const w = this.waits[i]; if (w.left.delete(k) && !w.left.size) { this.waits.splice(i, 1); w.done(); } } }
  private redraw(all: boolean): void {
    for (const k of this.stale) {
      const name = k.slice(k.indexOf(' ') + 1);
      if (k.startsWith('house')) this.drawing.rooms(name, this.rooms.of(name)); else if (this.drawing.has(name as CellId)) this.drawing.again(name as CellId, this.cells.make(name as CellId, (b) => this.phys.absent(b))); else continue; // (it is drawn as it is now when it comes in)
      this.stale.delete(k); this.drawn(k); if (!all) return;
    }
  }

  /** one tick of the game */
  tick(): void {
    const { hero, stream, phys, parts } = this;
    this.time += M.tick;
    this.input.update(this.time);
    Object.assign(this.was, hero.pos);
    parts.time('cells', () => stream.tick(hero.pos, hero.vel, hero));
    const late = parts.time('rooms', () => this.rooms.tick(hero.pos));
    if (this.stale.size) parts.time('load', () => this.redraw(late));
    // (the ground he could touch is not in yet: time stands still)
    this.held = stream.holds(hero.pos, hero.vel) || late;
    if (!this.held) {
      parts.time('hero', () => { 
        hero.tick(this.input, this.cam); this.back.tick(M.tick / hero.pace);
        // (put somewhere else: nothing to draw between there and here)
        if (this.rescue.tick(hero.dead) || Math.hypot(hero.pos.x - this.was.x, hero.pos.y - this.was.y, hero.pos.z - this.was.z) > 3) Object.assign(this.was, hero.pos);
      });
      parts.time('logic', () => { this.floors.shift()?.(); this.nav.work(); for (const f of this.ticks) f(M.tick); });
    }
    parts.time('physics', () => phys.step());
  }

  /** one frame, `now` in ms */
  frame(now: number): void {
    const { hero, cam, parts, feet, drawing } = this, dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    parts.begin(now);
    this.input.consumeLook(this.looked); cam.turn(this.looked.x, this.looked.y);
    // (his last moment before a deadly landing is slower than the player's)
    const slow = hero.pace;
    if (!this.paused) for (let n = this.clock.advance(dt * slow); n > 0; n--) this.tick();
    const k = this.clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = this.was[a] + (hero.pos[a] - this.was[a]) * k;
    parts.time('camera', () => {
      const { fall } = this, aspect = innerWidth / innerHeight, wide = cam.speedFov, level = { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) };
      fall?.update(dt, aspect);
      // (while it falls the picture is as wide as the fall camera wants it, else as wide as he is fast)
      if (!fall?.k) cam.speedFov = damp(wide, Math.max(0, (hero.speed - M.sprintSpeed) / (M.topSpeed - M.sprintSpeed)) * 12, 5, dt);
      // (in a fall it does not turn after him: the stick steers as the picture looks)
      cam.update(dt, feet, aspect, !fall || hero.grounded || hero.st === 'wallrun' || hero.st === 'glide' ? level : undefined, fall ? fall.steers(this.input.move) : this.input.move); fall?.over();
    });
    parts.time('body', () => this.body.draw(hero, feet, dt * slow, cam.heroShown));
    if (this.sight) parts.time('body', () => {
      const near = this.marked; near.length = 0; near.push(...this.place.anchors.near(hero.eye, hero.hookReach + 9).slice(0, 12)); if (hero.hook && !near.includes(hero.hook)) near[0] = hero.hook;
      this.sight!.update(dt, hero, cam, innerWidth / innerHeight, hero.zip ? this.body.hand(feet) : feet, near);
    });
    parts.time('logic', () => { for (const f of this.frames) f(dt, feet); });
    parts.time('logic', () => this.sounds?.update(dt, cam));
    parts.time('load', () => this.far.look(cam.eye));
    drawing.look(cam.eye, cam.look.yaw, cam.look.pitch, cam.roll, cam.fov, cam.near); drawing.light(feet);
    parts.time('draw', () => drawing.draw());
    this.drawTouch(hero.hook !== null, this.thumbs);
    parts.end(drawing.renderer.info.render as unknown as { drawCalls: number; triangles: number });
  }

  run(): void {
    const governor = new FrameGovernor(this.tier.fps);
    this.drawing.renderer.setAnimationLoop((now: number) => { if (governor.due(now)) this.frame(now); });
  }
}
