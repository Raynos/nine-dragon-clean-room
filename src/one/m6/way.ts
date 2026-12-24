// Mission 6, everything round the roof and the fall: the red door, the race up the wall with Yun as the clock, the hoist, supper, the wall again, the
// theatre with a child on each arm, and the street. The first ones are as short as they can be for now (index.ts, `plain`).
import * as THREE from 'three/webgpu';
import { float, sin, smoothstep, time, uniform, uv, vec3 } from 'three/tsl';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import { across } from './across';
import { BY_THE_HEAP, survivors } from './after';
import type { Vec } from '../../core/hook';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { rooms, Theatre } from '../../kit/rooms/seats';
import type { View } from '../../kit/room';
import { black, talk, waits } from '../plain';
import { painted } from '../../look/terrace/furnish';
import { BLOCK, CLIMB, HOIST, POLE, strayed } from './ground';
import { AtWork } from './her';
import { COUNT } from './more';
import { Laden } from './laden';
import { children, shutter, STEEL } from './shutter';
import { Stands, tells, told, type Told } from './talks';
import { puts, seat } from './where';

const near = (a: Vec, b: Vec, r: number, up = 1.6): boolean => Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < up;
/** it says where he has to go: the round map, the metres and the marker follow it */
type Going = Playing & { to: Vec | null };
/** Step 1. He walks up to the door, and Kang has opened before he can knock */
export const door: Beat = (c) => {
  const { game } = c; if (c.fresh) game.put('start'); const at = game.marks.door.at, kang = new Stands(game, 'kang', game.marks.kang); let t: Playing | null = null;
  const opens = (): Playing => (t ??= tells(game, FIST, [kang]));
  return { get to() { return t ? null : at; }, get hands() { return t ? 'none' as const : 'walk' as const; }, tick(dt) { if (!t) { if (near(game.hero.pos, at, 1.7)) opens(); return 'on'; } return t.tick(dt); }, skip() { opens().skip?.(); }, draw: (dt, k) => t?.draw?.(dt, k), lens: (dt) => t?.lens?.(dt) ?? null, body: (dt) => t?.body?.(dt) ?? null, stop() { t?.stop(); kang.stop(); } } as Going;
};
/** the first line over Kang's shoulder, with the evening behind the one who wanted to knock */
const FIST: Told = { id: 'fist-up', who: [['kang', 'kang']] };

/** up the outside of the block. `race`: Yun is on the stair, and whoever is slower pays ten coins; it goes on either way */
export const RACE = { yun: 75 } as const;
const UP: readonly (readonly [floor: number, cue: string])[] = [[7, 'floor-7'], [9, 'floor-9'], [12, 'floor-12']];
const climbs = (o: { from: string; race?: boolean }): Beat => ({ game, fresh }) => {
  if (fresh || game.hero.pos.y > BLOCK.down + 3) game.put(o.from); const said = new Set<string>(), yun = o.race ? new Stands(game, 'yun', game.marks.yun) : null; let t = 0;
  const cue = (c: string): void => { if (o.race && !said.has(c)) { said.add(c); game.cue(c); } };
  return {
    // (fifty metres straight up told nobody where to begin: the marker goes from one washing pole to the next, as the hook does, and to the roof last)
    hands: 'walk', get to() { const { y } = game.hero.pos, i = CLIMB.findIndex((c) => c.y > y + 0.8), c = CLIMB[i]; return !c ? game.marks.edge.at : i === CLIMB.length - 1 ? { x: c.x, y: 1.1, z: BLOCK.front + 0.1 } : { x: c.x, y: c.y + 1.5, z: BLOCK.front + POLE }; }, offer: { press: 'grapple', text: 'Hook' },
    tick(dt) {
      t += dt; const p = game.hero.pos; for (const [f, c] of UP) if (p.y > BLOCK.down + (f - 1) * BLOCK.floor) cue(c); if (yun && t > 4) yun.stop();
      if (p.y < -0.4 || !game.hero.grounded || p.z > BLOCK.front) return 'on'; cue('roof-edge'); return 'done';
    }, stop() { yun?.stop(); },
  } as Going;
};
export const race = climbs({ from: 'foot', race: true }), wall = climbs({ from: 'table' });

/** Step 3. On to it, and the brake off */
export const hoist: Beat = ({ game, fresh }) => {
  if (fresh) game.put('edge'); let go = false, stood: Vec = { ...game.marks.edge.at }; const at = { x: HOIST.x, y: 0.12, z: HOIST.z };
  // (whoever leaps over the edge has a moment for his hook; then he is back where he last stood well. From the street, fifty metres down, nothing led him up again)
  const edge = (): void => { const { hero } = game, h = hero.pos; if (hero.grounded && h.y > -0.5 && Math.abs(h.x) < BLOCK.side - 1.5 && h.z < BLOCK.front - 1.2 && h.z > 0) stood = { ...h }; else if ((h.y < -12 && hero.st !== 'zip') || strayed(h, hero.grounded)) { puts(game, { ...stood, y: stood.y + 0.05 }); game.sound('wall_crack', stood); } };
  return { hands: 'walk', to: at, /* (not while he hangs on the wall 20 m below it) */ get offer() { return near(game.hero.pos, at, 5) ? { press: 'interact' as const, text: 'Let the brake off' } : undefined; }, tick: () => { edge(); return go ? 'done' : 'on'; }, use: () => (near(game.hero.pos, at, 1.5) ? { at, word: 'Let the brake off', press() { go = true; game.sound('lever', at); game.cue('platform'); } } : null), stop() {} } as Going;
};
/** the show's last two lines, through the wood, one after the other */
const after = (...all: Beat[]): Beat => (c) => {
  // (each of them is there at once: nothing is loaded for it)
  let i = 0, on = all[0](c) as Playing;
  return {
    hands: 'none', get black() { return on.black; }, skip() { i = all.length; }, stop() { on.stop(); },
    tick(dt) { if (i >= all.length) return 'done'; if (on.tick(dt) !== 'done') return 'on'; on.stop(); if (++i >= all.length) return 'done'; on = all[i]({ ...c, fresh: false }) as Playing; return 'on'; },
  };
};
export const lastScene = after(black('Who is it?'), black('Su Wan.'));
/** Four bowls on the table. When Kang has said that he stood about, they begin to creep across it */
const bowls = (): Told['line'] => { let how = ''; return (game, line) => { const now = how === 'creeps' || line === 'stood' || line === 'warm' ? 'creeps' : 'out'; if (now !== how) { how = now; game.show('supper', now); } }; };
export const hisPlay = told('door', () => ({ id: 'his-play', who: [['kang', 'kang']], cuts: { play: { eye: 'house-eye', at: 'house-at', up: [1.5, 1.7], fov: 46 } } }));
export const supper = told('table', () => ({ id: 'supper', who: [['kang', 'kang'], ['yun', 'supper'], ['fei', 'fei']], sits: ['tao', 'yun', 'fei'], round: 'middle', cuts: { paid: { eye: 'supper-eye', at: 'middle', up: [1.65, 0.95], fov: 44 }, warm: { eye: 'bowls-eye', at: 'bowls-at', up: [1.62, 0.84], fov: 46 } }, line: bowls() }));

// ---------------------------------------------------------------- the way out
/** She runs up the aisle before him, between the seats' lanes, and waits when he does not come: where she is, is out (step 14: "Zhen runs ahead"). m, m/s */
const AHEAD = { x: -1.7, first: -1.6, by: 5.5, pace: 6.2 } as const;
class RunsAhead {
  private z: number = AHEAD.first; private v = 0; private st: HeroState | null = null;
  constructor(private readonly game: Game) { if (game.zhen) { game.scene.add(game.zhen.group); game.zhen.group.visible = true; } }
  draw(dt: number): void {
    const { game: { hero, zhen } } = this; if (!zhen) return; const last = STEEL.z + 0.75, to = Math.max(last, Math.min(AHEAD.first, hero.pos.z - AHEAD.by)), gap = this.z - to; this.v = gap > 0.05 ? Math.min(AHEAD.pace, 3 + gap * 2) : 0; this.z -= Math.min(gap > 0 ? gap : 0, this.v * dt);
    const there = this.z < last + 0.1, p = hero.pos, st = (this.st ??= { pos: { x: AHEAD.x, y: 0, z: this.z }, facing: Math.PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, tied: true }); st.pos.z = this.z; st.pos.y = Math.min(STEEL.y, Math.max(0, -this.z * 0.2131)); st.vel.z = -this.v; st.sprinting = this.v > 4;
    // (as soon as she stands she turns round to him)
    const want = this.v > 0.2 ? Math.PI : Math.atan2(p.x - AHEAD.x, p.z - this.z), turn = Math.atan2(Math.sin(want - st.facing), Math.cos(want - st.facing)); st.facing += turn * (1 - Math.exp(-7 * dt)); st.lookAt = this.v > 0.2 ? null : { x: p.x, y: p.y + 1.4, z: p.z }; st.action = !this.v && !there && this.waits > 1.5 && this.waits % 3.2 < 1.6 ? { name: 'beckon', t: this.waits % 3.2 } : null; this.waits = this.v ? 0 : this.waits + dt; zhen.update(dt, st);
  }
  private waits = 0;
  stop(): void { this.game.zhen?.group.removeFromParent(); }
}
/** what he has up the theatre's aisle: three blows from the seats, and the seconds the bar holds */
const AISLE = { hits: 3, secs: 34, /** s on the black, with why */ said: 2.4 } as const;
/** The lane nothing comes down, as light from under the shutter on the floor before him: Fei's word all through this house is to follow the orange */
class FreeLane {
  readonly mesh: THREE.Mesh; private lane = -1; private x = 0; private lit = 0;
  constructor(private readonly g: Theatre) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), { x, y } = uv(); m.colorNode = vec3(1, 0.36, 0.06).mul(smoothstep(0, 0.09, x).mul(smoothstep(0, 0.09, float(1).sub(x)))).mul(smoothstep(0, 0.05, y)).mul(float(1).sub(y).pow(0.8)).mul(this.power).mul(smoothstep(-0.2, 0.5, sin(y.mul(38).sub(time.mul(7)))).mul(0.45).add(0.55));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2), m); this.mesh.frustumCulled = false; this.mesh.visible = true;
  }
  private readonly power = uniform(0);
  /** how far it is up that lane to the next seat that comes down it, or that shakes (m) */
  private room(i: number, z: number): number { return Math.min(16, ...this.g.seats.list.filter((s) => s.lane === i && s.z < z + 0.8).map((s) => z - s.z)); }
  draw(dt: number, him: Vec, on: boolean): void {
    const { slope } = this.g.seats, best = slope.lanes.map((x, i) => this.room(i, him.z) - 0.6 * Math.abs(x - him.x)), first = best.indexOf(Math.max(...best)); if (this.lane < 0 || best[first]! > best[this.lane]! + 2.5) { if (this.lane < 0) this.x = slope.lanes[first]!; this.lane = first; }
    this.x += (slope.lanes[this.lane]! - this.x) * Math.min(1, dt * 9); const near = him.z - 0.4, far = Math.max(slope.top - 3.6, near - 8), long = near - far; this.lit += ((on && long > 1.5 ? 1 : 0) - this.lit) * Math.min(1, dt * 4); this.power.value = 0.5 * this.lit;
    const a = slope.y(near) + 0.05, b = slope.y(far) + 0.05; this.mesh.position.set(this.x, a, near); this.mesh.rotation.x = Math.atan2(b - a, Math.max(0.1, long)); this.mesh.scale.set(1, 1, Math.max(0.1, Math.hypot(long, b - a)));
  }
}
/** Step 14. Lok and his sister on his arms, the sword on his back, and the shutter at his knees */
export const out: Beat = ({ game, fresh }) => {
  shutter.open = STEEL.knees; void children(game); if (painted()) void across(game).then((a) => a?.makes()); game.put('start'); game.hero.empty(); const g = new Theatre(game.fight.place, game.hero, 1), was = game.armed, own = new THREE.Group(); let view: View | null = null; game.armed = false; game.scene.add(own); const her = painted() ? new RunsAhead(game) : null; let began = false; game.cam.yaw = 0; game.cam.pitch = -0.1; game.cam.cut();
  const out: Vec = { x: 0, y: STEEL.y, z: STEEL.z }, lane = painted() ? new FreeLane(g) : null; let why: string | null = null, gone = 0; if (lane) own.add(lane.mesh);
  return {
    // (it was lost with a nearly full bar, and nothing said that three seats are enough, or that the bar does not hold for ever)
    get todo() { const secs = Math.max(0, Math.ceil(g.left)), { hits } = g.seats; return { text: `Get out: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}  ${'●'.repeat(Math.max(0, AISLE.hits - hits))}${'○'.repeat(Math.min(AISLE.hits, hits))}`, at: out, share: Math.max(0, Math.min(1, g.left / AISLE.secs)) }; },
    get black() { return why ?? undefined; },
    /** the round map and the goal say how far it is, and which way */ to: out, /** and nothing else stands there to be done */ only: true,
    // (his arms are full: the kit's carrying keeps his sword and his hook from him)
    /** the kit's own, for a bot */ theatre: g,
    get hands() { return why ? 'none' as const : 'walk' as const; }, count: String(COUNT.all - COUNT.short), /** only where there is something to slide under */ get prompt() { return game.hero.pos.z < STEEL.z + 5 && !game.hero.low ? { press: 'dodge' as const, text: 'Slide' } : null; },
    /** The lens comes low behind him before the steel, or it stays on the wrong side of it; and on the stage it keeps off the curtain at its back */
    get shot() { const { rise = 0, tilt = 0, boom } = g.shot; /* (lower than this, the row of seats behind him hid his head and shoulders) */ if (rise < 0) return { rise: -0.45, tilt: 0.04, boom: 0.6 }; return game.hero.pos.z > -1 ? { rise: 0, tilt: 0.04, boom: 0.72 } : { rise, tilt, ...(boom ? { boom } : {}) }; }, body: () => Laden.of(game)?.body() ?? null,
    tick() {
      if (why) return (gone += M.tick) > AISLE.said ? 'lost' : 'on';
      // (nothing comes down, and the bar's time does not run, until he is on the aisle: he stood on the stage and looked for the way, three seats hit him there, and it was lost)
      const stage = game.hero.pos.z > -1; if (stage && !began) return 'on'; began = true; if (stage) g.t = Math.max(0, g.t - M.tick); g.tick(); if (g.ended === 'failed') { why = g.seats.hits >= AISLE.hits ? 'The seats hit him three times' : 'The bar gave way'; return 'on'; } return g.ended === 'done' ? 'done' : 'on'; },
    draw(dt: number) { view ??= rooms[0].view(g, game.hero, { drawing: { scene: own } } as never); view.draw(dt, game.hero.pos); her?.draw(dt); lane?.draw(dt, game.hero.pos, began && !why && game.hero.pos.z > STEEL.z + 4); },
    stop() { game.hero.empty(); her?.stop(); game.armed = was; own.removeFromParent(); },
  } as Playing & { to: Vec; only: true; todo: { text: string; at: Vec; share: number } };
};
/** Step 15. She stands ten metres off and looks at her left hand. There is nothing to press but talk */
export const hand: Beat = ({ game }) => {
  game.put('start'); const over = survivors(game, seat(game).city === game ? undefined : BY_THE_HEAP); const her = game.marks.zhen; let t: Playing | null = null, body: AtWork | null = null, wait = 0, up = false;
  const opens = (): void => { t ??= tells(game, { id: 'another-hand', who: [['zhen', 'zhen']], /* (she doesn't turn round to him: her face is seen from her other side, unless he stands there) */ ...(near(game.hero.pos, game.marks['zhen-eye'].at, 1) ? {} : { cuts: { know: { eye: 'zhen-eye', at: 'zhen', up: [1.42, 1.38], fov: 36 } } }) }, []); };
  return {
    get to() { return t ? null : her.at; }, get hands() { return t ? 'none' as const : 'walk' as const; }, tick(dt) { up = true; wait += dt; if (t) return t.tick(dt); if (near(game.hero.pos, her.at, 2.6)) opens(); return 'on'; }, use: () => (!t && near(game.hero.pos, her.at, 4) && wait > 1 ? { at: her.at, word: 'Talk', press() { opens(); } } : null),
    draw(dt) { if (!game.zhen || !up) return; if (!body) { game.scene.add(game.zhen.group); body = new AtWork(game.zhen, { pos: her.at, facing: her.facing }); } body.draw(dt); }, lens: (dt) => t?.lens?.(dt) ?? null, body: (dt) => t?.body?.(dt) ?? null, stop() { t?.stop(); over(); },
  } as Going;
};
export { talk, waits };
