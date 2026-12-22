// The new game's page: Ren Tao, a ground under him, and nothing of the old city. It loads the ground in cells round him, moves
// him in fixed ticks, draws him between two of them, and times every part of the frame.
//
// For another page or another lane: `Page.open(canvas, ground, options)`, then hang your own work on `ticks` and `frames`, or
// bring your own mover (`mover`) or body (`body`). Everything it holds is public.
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rescue } from '../core/rescue';
import { damp } from '../core/rng';
import { CellStream } from '../core/stream';
import { M } from '../metrics';
import { Back } from '../move/back';
import { Climber } from '../move/climber';
import { FrameGovernor, TickClock } from '../render/frames';
import { fullRatio, pickTier, type Tier } from '../render/tier';
import { touchControls } from '../ui/touch';
import type { Ways } from '../ways/bundle';
import { TileNav } from '../ways/nav';
import { Body } from './body';
import { Cells, type PageCell } from './cells';
import { Drawing, type MakeLook } from './draw';
import type { Built, Station } from './ground';
import { Parts } from './parts';

export interface Options {
  query?: URLSearchParams; tier?: Tier;
  /** another mover for this ground than the hero of src/move */
  mover?: (place: Place, at: Vec, facing: number, built: Built) => Climber;
  /** another material, light and last step than the plain ones (draw.ts, Look) */
  look?: MakeLook;
  /** this ground's routes, made beforehand (tools/ways.mjs): a tile is in `page.nav` while its cell is in */
  ways?: Ways;
}

export class Page {
  readonly stream: CellStream;
  readonly hero: Climber;
  /** dying, and standing again */
  readonly back: Back;
  readonly body: Body;
  readonly cam: SpringCamera;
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
  private readonly was: Vec;
  private readonly looked = { x: 0, y: 0 };
  private readonly clock = new TickClock();
  private readonly drawTouch: ReturnType<typeof touchControls>;
  private last = 0;

  private constructor(readonly canvas: HTMLCanvasElement, readonly built: Built, readonly cells: Cells, readonly phys: Physics, readonly place: Place, readonly drawing: Drawing, readonly tier: Tier, start: Station, o: Options) {
    const cost = this.parts;
    this.stream = new CellStream(place, { has: (id) => cells.has(id), load: async (id) => cost.time('load', () => cells.make(id)) }, {
      add: (id, data) => { drawing.add(id, data as PageCell); const t = o.ways?.tile(id); if (t) this.nav.put(id, t); },
      remove: (id) => { drawing.remove(id); this.nav.drop(id); },
    });
    for (const id of o.ways?.ids ?? []) this.nav.gates(id, o.ways!.gates(id));
    this.hero = (o.mover ?? ((p, at, facing) => new Climber(p, at, facing, built.catches)))(place, start.at, start.facing, built);
    this.feet = { ...start.at }; this.was = { ...start.at };
    this.back = new Back(this.hero, () => start);
    this.rescue = new Rescue(this.hero, () => start.at);
    this.cam = new SpringCamera(phys); this.cam.yaw = start.facing + Math.PI;
    this.input = new Input(canvas);
    this.body = new Body(tier.name === 'phone');
    drawing.scene.add(this.body.group);
    this.drawTouch = touchControls(this.input, matchMedia('(pointer: coarse)').matches);
    const resize = () => drawing.size(innerWidth, innerHeight, fullRatio(tier, innerWidth, innerHeight, devicePixelRatio));
    addEventListener('resize', resize); resize();
  }

  static async open(canvas: HTMLCanvasElement, built: Built, o: Options = {}): Promise<Page> {
    const q = o.query ?? new URLSearchParams(), tier = o.tier ?? pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: screen.width, height: screen.height });
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' });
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

  /** one tick of the game */
  tick(): void {
    const { hero, stream, phys, parts } = this;
    this.time += M.tick;
    this.input.update(this.time);
    Object.assign(this.was, hero.pos);
    parts.time('cells', () => stream.tick(hero.pos, hero.vel, !hero.grounded));
    // (the ground he could touch is not in yet: time stands still)
    this.held = stream.holds(hero.pos, hero.vel);
    if (!this.held) {
      parts.time('hero', () => { 
        hero.tick(this.input, this.cam); this.back.tick(M.tick / hero.pace);
        // (put somewhere else: nothing to draw between there and here)
        if (this.rescue.tick(hero.dead) || Math.hypot(hero.pos.x - this.was.x, hero.pos.y - this.was.y, hero.pos.z - this.was.z) > 3) Object.assign(this.was, hero.pos);
      });
      parts.time('logic', () => { this.nav.work(); for (const f of this.ticks) f(M.tick); });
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
      cam.speedFov = damp(cam.speedFov, Math.max(0, (hero.speed - M.sprintSpeed) / (M.topSpeed - M.sprintSpeed)) * 12, 5, dt);
      cam.update(dt, feet, innerWidth / innerHeight, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, this.input.move);
    });
    parts.time('body', () => this.body.draw(hero, feet, dt * slow, cam.heroShown));
    parts.time('logic', () => { for (const f of this.frames) f(dt, feet); });
    drawing.look(cam.eye, cam.look.yaw, cam.look.pitch, cam.roll, cam.fov); drawing.light(feet);
    parts.time('draw', () => drawing.draw());
    this.drawTouch(hero.hook !== null);
    parts.end(drawing.renderer.info.render as unknown as { drawCalls: number; triangles: number });
  }

  run(): void {
    const governor = new FrameGovernor(this.tier.fps);
    this.drawing.renderer.setAnimationLoop((now: number) => { if (governor.due(now)) this.frame(now); });
  }
}
