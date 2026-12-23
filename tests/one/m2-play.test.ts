// Mission 2 from its first beat to its last, by a bot and without a picture: its real beats, places, foes and train (src/one/m2-play.ts). Only the market is a bare floor,
// and the crowds, the signs and the talk box are left out. What the page does around a beat (pages/one/page.ts, game.ts) is done here in the same order.
import * as THREE from 'three/webgpu';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Cue, Game, Host, Mark, PlaceParts, PlayedGame, Playing } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { Bot, Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { FightControls } from '../../src/combat/fighter';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Carrier } from '../../src/kit/carry';
import { rooms } from '../../src/kit/rooms/climb';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { mission } from '../../src/one/m2-play';
import type { TrainGame } from '../../src/one/m2/train';
import { climbOf } from '../../src/one/m2/wall';
import { Run, type RunEvent, type Starts } from '../../src/one/run';
import { Rider } from '../../src/rides/run';
import { HeroBody } from '../../src/yard/bodies';
import { City, Visit } from '../../src/zone/visit';
import { noCanvas } from './no-canvas';

vi.mock('../../src/one/m2/crowd', () => ({ platformCrowd: async () => ({ stop() {} }) }));
vi.mock('../../src/one/fong', () => ({ marketOf: async () => null }));
vi.mock('../../src/look/catalogue/luggage', async (real) => ({ ...await real<object>(), layLuggage: async () => ({ mesh: new (await import('three/webgpu')).Object3D(), ties: [], triangles: 0 }) }));
vi.mock('../../src/look/catalogue/market-props', async () => { const { PROPS } = await vi.importActual<typeof import('../../src/look/catalogue/catalogue')>('../../src/look/catalogue/catalogue'), { Object3D } = await import('three/webgpu'); return { marketProps: async (all: { name: keyof typeof PROPS; at: number[]; turn: number; small?: boolean }[]) => ({ mesh: new Object3D(), triangles: 0, solids: all.filter((q) => !q.small).map(({ name, at, turn }) => { const [w, h, d] = PROPS[name].size; return { x: at[0], y: at[1] + h / 2, z: at[2], hx: w / 2, hy: h / 2, hz: d / 2, yaw: turn * Math.PI / 180 }; }) }) }; });
vi.mock('../../src/one/m2/screens', () => ({ stationScreens: async () => ({ stop() {} }) }));
vi.mock('../../src/look/catalogue/station', async (real) => ({ ...await real<object>(), openStation: async () => { const { Object3D } = await import('three/webgpu'); return { put() {}, mesh: () => new Object3D() }; } }));
vi.mock('../../src/look/catalogue/roofs', () => ({ openRoofs: async () => { const { Object3D } = await import('three/webgpu'); return { put() {}, mesh: () => new Object3D() }; } }));
vi.mock('../../src/one/m2/station-dress', async (real) => { const { Object3D } = await import('three/webgpu'); return { ...await real<object>(), torn: async () => new Object3D(), steams: () => ({ mesh: new Object3D(), tick() {} }) }; });
vi.mock('../../src/one/stills', async () => { const { Object3D } = await import('three/webgpu'); return { stillPeople: async () => ({ group: new Object3D(), triangles: 0, stop() {} }) }; });
vi.mock('../../src/one/m2/prints', () => ({ signs: async () => [] }));
vi.mock('../../src/one/m2/heads', () => ({ head: async () => {} }));
vi.mock('../../src/faces/worn', () => ({ Worn: { on: async () => null } }));

const NONE = new Hand(), DRIFT = { gone: 0, speed: 0, to: 0 };
/** whoever holds the buttons just now */
class Desk {
  hand: Hand = NONE; look = { yaw: 0, pitch: 0 }; talks = 0; t = 0; game: PlayedGame | null = null; playing: Playing | null = null; readonly events: RunEvent[] = []; readonly run: Run<PlayedGame>; readonly visit = new Visit(new City(null), null); private readonly bots = new WeakMap<Playing, { think(): void }>(); private way = 0; private of: Playing | null = null;
  readonly told = { level: 2, phone: false, line: null, cue() {}, sound() {}, audio: { play() {}, loop() {}, setListener() {}, update() {} }, talk: (id: string): Playing => { this.talks++; expect(typeof id).toBe('string'); let n = 0; return { hands: 'none', tick: () => (++n > 20 ? 'done' : 'on'), stop() {} }; } } as unknown as Host['told'];
  constructor() {
    const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: PlayedGame; fresh: boolean; other(id: string): PlayedGame | null; tries: number }) => {
      const g = c.place; if (c.fresh) g.clean(); mission.before?.(b.id, c.fresh, DRIFT); const p = await mission.starts[b.id]({ ...c, game: g } as unknown as Cue); this.game = g; this.playing = p; const tick = p.tick.bind(p); return Object.assign(p, { tick: (dt: number) => { const is = tick(dt); return is === 'on' && g.lost ? 'lost' as const : is; } });
    }])) as unknown as Starts<PlayedGame>;
    this.run = new Run<PlayedGame>('m2', mission.beats, { visit: this.visit, starts, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, () => this.opens(id)])) }); this.run.on((e) => { this.events.push(e); if (e.type === 'broken') throw e.error; });
  }
  private async opens(id: string): Promise<PlayedGame> {
    const is = mission.places[id]; let g: PlayedGame;
    if ('open' in is) {
      const { hand: _ } = this, self = this, input = { rangedMode: false, device: 'desktop', get move() { return self.hand.move; }, consumeLook() {}, isHeld: (a: never) => self.hand.isHeld(a), heldFor: (a: never) => self.hand.heldFor(a), consume: (a: never, b?: number) => self.hand.consume(a, b) }; void _;
      g = await is.open({ screen: { camera: new THREE.PerspectiveCamera(52, 16 / 9), renderer: { render() {}, toneMapping: 0, toneMappingExposure: 1 } }, input, told: this.told, drift: DRIFT } as unknown as Host);
    } else {
      const at = (x: number, z: number): Mark => ({ at: { x, y: 0.05, z }, facing: 0 }), floor = { tone: 'floor' as const, x: 0, y: -0.5, z: 0, hx: 12, hy: 0.5, hz: 12 };
      const parts: PlaceParts = id === 'market' ? { ground: { solids: [floor] }, solids: [], lamps: [], marks: { lies: at(0, 0), stair: at(9, 0), pillar: at(-3, 2), lamp: at(2, 2) }, box: { min: { x: -9, y: -1, z: -9 }, max: { x: 9, y: 2, z: 9 } } } : await is.build(DRIFT);
      g = await bare(id, parts, parts.marks[is.mark ?? 'start'], this);
    }
    await mission.opened?.(g as Game); return g;
  }
  /** one tick of the page */
  tick(): void {
    const { run, game: g } = this, p = run.phase === 'on' ? this.playing : null; this.t += M.tick; if (!g) { run.tick(M.tick); return; } if (p) this.thinks(g, p); this.hand.now = this.t;
    g.tick(p, run.phase !== 'on'); const u = p?.use?.(); if (u) u.press(); const was = run.beat.id; run.tick(M.tick); if (run.beat.id !== was && run.phase !== 'on') this.playing = null;
    if (Math.round(this.t * 60) % 15 === 0) { if (run.phase === 'on' && this.playing && this.game) this.draws(this.game, this.playing); }
  }
  /** where the screen's mark stands, as src/mmo/page.ts asks for it */
  get marked(): { x: number; y: number; z: number } | null { type At = { x: number; y: number; z: number } | null; const p = this.playing as (Playing & { to?: At; todo?: { at?: At } }) | null; return p?.to ?? p?.todo?.at ?? p?.use?.()?.at ?? null; }
  /** what a picture asks of a beat: nothing of it may break */
  private draws(g: PlayedGame, p: Playing): void {
    if (g.id === 'roof') return g.draw(0.25, 1, p); p.draw?.(0.25, 1); const lens = p.lens?.(0.25); if (lens) for (const v of [lens.eye.x, lens.eye.y, lens.eye.z, lens.look.yaw, lens.look.pitch, lens.fov]) expect(Number.isFinite(v)).toBe(true); const own = p.body?.(0.25); if (own) g.him.update(0.25, own); for (const e of g.extras) e.draw?.(0.25); void p.black; void p.offer;
  }
  private thinks(g: PlayedGame, p: Playing): void {
    const id = this.run.beat.id, { cam } = g; if (p !== this.of) { this.of = p; this.way = 0; this.hand = new Hand(); }
    const walks = (all: readonly (readonly [number, number])[]): void => { const h = g.hero.pos, [x, z] = all[Math.min(this.way, all.length - 1)], dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); if (d < 0.45 && this.way < all.length - 1) this.way++; const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), k = d < 0.25 ? 0 : 1 / d; this.hand.move = { x: (c * dx - s * dz) * k, y: (-s * dx - c * dz) * k }; };
    if (['carried', 'burnt', 'fair', 'alone'].includes(id)) { let b = this.bots.get(p) as { think(): void } | undefined; if (!b) { const own = rooms[0].bot!(climbOf(g as Game).pair, g.hero, 'well'); own.pad.now = this.t; b = { think: () => { own.pad.now = this.t; own.think(cam); this.hand = own.pad as unknown as Hand; } }; this.bots.set(p, b); } b.think(); return; }
    if (id === 'thieves' || id === 'king') { let b = this.bots.get(p); if (!b) { const bot = id === 'king' ? new Rider((g as unknown as TrainGame).run) : new Bot(g.fight, undefined, 'm2', { ranged: false, hook: false, heavy: true }); bot.look.yaw = cam.yaw; bot.hand.now = this.t; this.hand = bot.hand; b = { think() { bot.think(); cam.yaw = bot.look.yaw; cam.pitch = bot.look.pitch; } }; this.bots.set(p, b); } b.think(); return; }
    if (id === 'platform') walks([[5, 8.8], [-7.6, 9.4], [-8.2, 5]]); else if (id === 'bridge') walks([[-5, 5], [-4.6, 2.6], [5.6, 2.6], [5.7, 0], [5.4, -2]]); else if (id === 'drop') walks([[5.7, -1.2], [6.1, -1.95]]); else if (id === 'bag') walks([[-0.3, 6]]); else if (id === 'home') walks([[2, 2]]);
  }
  /** until it is there; the longest it may take (s) */
  async until(is: () => boolean, secs: number): Promise<boolean> { const end = this.t + secs; for (let i = 0; !is(); i++) { if (this.t > end) return false; this.tick(); if (this.run.phase === 'opens' || i % 200 === 0) await new Promise((r) => setTimeout(r)); } return true; }
}
async function bare(id: string, parts: PlaceParts, start: Mark, desk: Desk): Promise<PlayedGame> {
  const phys = await Physics.create(), { ground, marks } = parts, place = new Place(phys, { solids: ground.solids, anchors: ground.anchors ?? [], updrafts: [], labels: [], spawn: { ...start.at } }), hero = new Carrier(place, { ...start.at }, start.facing, ground.catches); hero.umbrella = false;
  const ways = new Ways(phys); ways.look(parts.box); const cam = new SpringCamera(phys), fight = new Fight({ place, hero, level: 2, seed: id, nav: ways as never, aboard: () => false, moved: () => {} }), f = fight.fighter; hero.vital = { get hp() { return f.hp; }, set hp(v: number) { f.hp = v; }, get max() { return f.maxHp; } } as Carrier['vital']; f.drawn = 'melee';
  const body = new HeroBody(fight), back = new Back(hero, () => start), scene = new THREE.Scene(); scene.add(body.body.group); cam.yaw = start.facing + Math.PI;
  const whole = (m: Mark): void => { hero.revive(m.at, m.facing, f.maxHp); f.revive(); }, g = {
    id, scene, place, marks, hero, fight, cam, drift: DRIFT, camera: new THREE.PerspectiveCamera(), light: { dusk() {}, blackout() {}, back() {}, reset() {} }, rides: null, deck: null, him: body.body, armed: true, line: null, extras: new Set(), feet: hero.pos, kit: null,
    get hand(): FightControls { return desk.hand; }, get lost() { return f.down && !hero.dead; }, talk: desk.told.talk, said: () => true, saying: null, enter() {}, cue() {}, sound() {}, show: () => false, wears() {}, stop() {}, draw() {},
    put(m: string | Mark) { const at = typeof m === 'string' ? marks[m] : m; if (!at) throw new Error(`${id} has no place called ${String(m)}`); if (hero.dead || f.down) whole(at); hero.teleport(at.at, at.facing); back.placed(); cam.yaw = at.facing + Math.PI; cam.pitch = -0.1; },
    clean() { const at = { at: { ...hero.pos }, facing: hero.facing }; for (const x of [...fight.foes]) fight.remove(x); fight.revive(at.at); whole(at); },
    tick(p: Playing | null, still: boolean) { const hands = still ? 'none' : p?.hands ?? 'all'; fight.shield = hands !== 'all'; const h = desk.hand, HITS = new Set(['attack', 'heavy']), c: FightControls = hands === 'none' ? NONE : hands === 'walk' ? { move: h.move, isHeld: (a) => !HITS.has(a) && h.isHeld(a), heldFor: (a) => (HITS.has(a) ? 0 : h.heldFor(a)), consume: (a, b) => !HITS.has(a) && h.consume(a, b) } : h; fight.tick(c, cam); f.drawn = 'melee'; back.tick(M.tick / hero.pace); parts.tick?.(M.tick); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); },
  };
  return g as unknown as PlayedGame;
}
const LONGEST: Partial<Record<string, number>> = { king: 420 }, order = mission.beats.map((b) => b.id);

describe('mission 2, played', () => {
  beforeAll(noCanvas);
  it('goes from the foot of the wall to the talk with Mrs Fong, and opens mission 3', async () => {
    const d = new Desk(), took: string[] = []; d.run.begin();
    for (const id of order) { const t = d.t; expect(d.run.beat.id).toBe(id); const on = await d.until(() => d.run.over || d.run.beat.id !== id && d.run.phase === 'on', LONGEST[id] ?? 100), p = d.game?.hero.pos; took.push(`${id} ${(d.t - t).toFixed(0)} s`); expect(on, `${took.join(', ')}; he stands at ${p && [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', ')}, ${d.run.phase}`).toBe(true); }
    console.log(took.join(', '), 'lost:', d.events.filter((e) => e.type === 'lost').map((e) => (e as { id: string }).id).join() || 'never');
    expect(d.run.over).toBe(true); expect(d.visit.quests.done('m2')).toBe(true); expect(d.talks).toBe(6); d.visit.quests.start('m3'); expect(d.visit.quests.step('m3')?.id).toBe('climb');
  });
  it('puts him back at the same step when he is beaten, and it can still be done', async () => {
    for (const id of ['carried', 'fair', 'alone', 'thieves', 'king']) {
      const d = new Desk(); d.run.begin(id); expect(await d.until(() => d.run.phase === 'on', 5), id).toBe(true); await d.until(() => false, 1.5); const step = d.visit.quests.step('m2')?.id, f = d.game!.fight.fighter;
      if (id === 'thieves' || id === 'king') { f.hp = 0; f.alive = false; } else (climbOf(d.game as Game).pair as { ended: string }).ended = 'failed';
      expect(await d.until(() => d.events.some((e) => e.type === 'again'), 8), `${id} is lost`).toBe(true); expect(await d.until(() => d.run.phase === 'on', 5)).toBe(true); expect(d.run.beat.id).toBe(id); expect(d.visit.quests.step('m2')?.id).toBe(step); expect(d.game!.lost).toBe(false); expect(f.hp).toBeGreaterThan(0);
    }
  });
  // (in two halves: on a busy machine all of them in one took longer than a test may)
  it.each([['the wall and the station', 0, 7], ['the train and what follows', 7, order.length]] as const)('can be gone on with from every beat, as after a reload: %s', async (_, from, to) => {
    for (const id of order.slice(from, to)) { const d = new Desk(); d.run.begin(id); expect(await d.until(() => d.run.phase === 'on', 5), id).toBe(true); 
      // (whoever has to walk sees where: a mark that is a real place, and not where he stands already. Asked at once: whoever begins beside the bag has it open a tick later)
      if (['carried', 'burnt', 'fair', 'alone', 'platform', 'bridge', 'drop', 'bag', 'home'].includes(id)) { const to = d.marked, h = d.game!.hero.pos; expect(to && [to.x, to.y, to.z].every(Number.isFinite), `${id} has a mark`).toBe(true); expect(Math.hypot(to!.x - h.x, to!.y - h.y, to!.z - h.z), `${id}: how far`).toBeGreaterThan(0.5); }
      await d.until(() => false, 0.6); expect(d.run.phase, id).not.toBe('broken');
      d.run.stop(); }
  }, 240000);
});
