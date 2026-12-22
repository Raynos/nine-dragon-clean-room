// Mission 5 from its first beat to its last, by a bot and without a picture: its real beats, places, gate, foes and Foreman Wu (src/one/m5-play.ts). The talk box and the finished
// heads are left out. What the page does around a beat (pages/one/page.ts, game.ts) is done here in the same order. And nine o'clock by itself: what goes dark, and what comes back.
import * as THREE from 'three/webgpu';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Cue, Game, Host, Lens, Mark, PlaceParts, PlayedGame, Playing } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { Bot, Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { FightControls } from '../../src/combat/fighter';
import type { Action } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { says } from '../../src/one/cabin';
import { Cast } from '../../src/one/m4/cast';
import { NINE, Show } from '../../src/one/m5-nine';
import { LEDGE, LOCK, TERRACE, TOWER, TUNNEL } from '../../src/one/m5-places';
import { mission } from '../../src/one/m5-play';
import { HALL, type WuFight } from '../../src/one/m5-wu';
import { Run, type RunEvent, type Starts } from '../../src/one/run';
import { TALKS } from '../../src/talk/book';
import { isLine } from '../../src/talk/data';
import { HeroBody } from '../../src/yard/bodies';
import storyPart from '../../src/zone/parts/story';
import { City, Visit } from '../../src/zone/visit';

// (a ball for a finished head: like one it hangs on the group, is never left out by the lens, and its bounds are those of the pose it was made in)
vi.mock('../../src/faces/worn', async () => { const { Mesh, SphereGeometry } = await import('three/webgpu'); return { Worn: { on: async (body: HeroBody['body']) => { const at = body.rig.restPos[body.rig.id.eyeL], ball = new Mesh(new SphereGeometry(0.12, 6, 4).translate(0, at.y, 0)); ball.name = 'finished'; ball.frustumCulled = false; body.group.add(ball); return null; } } }; });
vi.mock('../../src/one/fong', () => ({ marketOf: async () => null }));

/** a place is built once for all tests: that is what takes the time */
const BUILT = new Map<string, PlaceParts>(), NONE = new Hand(), DRIFT = { gone: 0, speed: 0, to: 0 };
/** whoever holds the buttons just now */
class Desk {
  hand: Hand = NONE; look = { yaw: 0, pitch: 0 }; talks = 0; /** who has spoken, in which talk, and whether he was in the picture then: with his head on */ readonly heard = new Map<string, string>(); t = 0; game: PlayedGame | null = null; playing: Playing | null = null; readonly events: RunEvent[] = []; readonly run: Run<PlayedGame>; readonly visit = new Visit(new City(null), null); private readonly bots = new WeakMap<Playing, { think(): void }>(); private way = 0; private next = 0; private asked = false; private of: Playing | null = null;
  readonly told = { level: 5, phone: false, line: null, cue() {}, sound() {}, audio: { play() {}, loop() {}, setListener() {} }, talk: (id: string): Playing => { this.talks++; expect(typeof id).toBe('string'); const lines = TALKS[`m5/${id}`].steps.filter(isLine); let n = 0; const says = (line: string | null): void => { (this.game as unknown as { line: string | null }).line = line; }; return { hands: 'none', tick: () => { const at = Math.floor(n++ / 32); says(lines[at]?.id ?? null); this.talk = at < lines.length ? id : null; return at < lines.length ? 'on' : 'done'; }, stop: () => { this.talk = null; says(null); } }; } } as unknown as Host['told'];
  constructor() {
    this.visit.file.mine.get(storyPart).over.push(...['m1', 'm2', 'm3', 'm4'].map((id) => ({ id, how: 'done' as const })));
    const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: PlayedGame; fresh: boolean; other(id: string): PlayedGame | null; tries: number }) => {
      const g = c.place; if (c.fresh) g.clean(); mission.before?.(b.id, c.fresh, DRIFT); const p = await mission.starts[b.id]({ ...c, game: g } as unknown as Cue); this.game = g; this.playing = p; const tick = p.tick.bind(p); return Object.assign(p, { tick: (dt: number) => { const is = tick(dt); return is === 'on' && g.lost ? 'lost' as const : is; } });
    }])) as unknown as Starts<PlayedGame>;
    this.run = new Run<PlayedGame>('m5', mission.beats, { visit: this.visit, starts, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, () => this.opens(id)])) }); this.run.on((e) => { this.events.push(e); if (e.type === 'broken') throw e.error; });
  }
  private async opens(id: string): Promise<PlayedGame> {
    const is = mission.places[id]; if (!('build' in is)) throw new Error(id); let parts = BUILT.get(id); if (!parts) BUILT.set(id, (parts = await is.build(DRIFT))); const g = await bare(id, parts, parts.marks[is.mark ?? 'start'], this);
    await mission.opened?.(g as Game); return g;
  }
  /** one tick of the page */
  tick(): void {
    const { run, game: g } = this, p = run.phase === 'on' ? this.playing : null; this.t += M.tick; if (!g) { run.tick(M.tick); return; } if (p) this.thinks(g, p); this.hand.now = this.t;
    g.tick(p, run.phase !== 'on'); const u = p?.use?.(); if (u) u.press(); const was = run.beat.id; run.tick(M.tick); if (run.beat.id !== was && run.phase !== 'on') this.playing = null;
    if (Math.round(this.t * 60) % 15 === 0) { if (run.phase === 'on' && this.playing && this.game) this.draws(this.game, this.playing); }
  }
  /** the talk that is going on */ private talk: string | null = null;
  /** Foreman Wu sat there without a head once, and nothing had said so: whoever has the word and is in the picture stands above the floor, is drawn, and his finished head is not left out by the lens */
  private looks(g: PlayedGame, lens: Lens, talk: string, who: string): void {
    const s = who === 'tao' ? null : Cast.in(g as Game).has(who === 'foreman-wu' ? 'wu' : who), body = s?.body ?? g.him, key = `${talk}: ${who}`; if (!this.heard.has(key)) this.heard.set(key, 'never in the picture'); if (!body || (who !== 'tao' && !s)) { this.heard.set(key, 'not there'); return; }
    const c = new THREE.PerspectiveCamera(lens.fov, 16 / 9, 0.1, 900); c.position.set(lens.eye.x, lens.eye.y, lens.eye.z); c.rotation.set(lens.look.pitch, lens.look.yaw, 0, 'YXZ'); c.updateMatrixWorld(true); const see = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    body.group.updateMatrixWorld(true); if (!see.containsPoint(body.bones[body.rig.id.head].getWorldPosition(new THREE.Vector3()))) return;
    const head = body.group.children.find((o) => o.name === 'finished') as THREE.Mesh | undefined, there = body.group.visible && !!body.group.parent && (who === 'tao' || !!head && head.visible && (!head.frustumCulled || see.intersectsObject(head)));
    expect(there, `${key} has a head in the picture (${g.line})`).toBe(true); this.heard.set(key, 'seen');
  }
  /** what a picture asks of a beat: nothing of it may break */
  private draws(g: PlayedGame, p: Playing): void {
    p.draw?.(0.25, 1); const lens = p.lens?.(0.25); if (lens) for (const v of [lens.eye.x, lens.eye.y, lens.eye.z, lens.look.yaw, lens.look.pitch, lens.fov]) expect(Number.isFinite(v)).toBe(true); const own = p.body?.(0.25); if (own) g.him.update(0.25, own); for (const e of g.extras) e.draw?.(0.25); const { talk } = this, who = talk && says(`m5/${talk}`, g.line); if (talk && who && lens) this.looks(g, lens, talk, who); void p.black; void p.offer; void p.prompt; void p.count;
  }
  private thinks(g: PlayedGame, p: Playing): void {
    const id = this.run.beat.id, { cam } = g; if (p !== this.of) { this.of = p; this.way = 0; this.hand = new Hand(); this.hand.now = this.t; this.next = 0; }
    const h = g.hero.pos, { hand } = this, go = (x: number, z: number, near = 0.25): boolean => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), k = d < near ? 0 : 1 / d; hand.move = { x: (c * dx - s * dz) * k, y: (-s * dx - c * dz) * k }; return d < near; };
    const walks = (all: readonly (readonly [number, number])[]): void => { const [x, z] = all[Math.min(this.way, all.length - 1)]; if (go(x, z, 0.45) && this.way < all.length - 1) this.way++; }, tap = (a: Action, every: number): void => { if (this.t > this.next) { hand.tap(a); this.next = this.t + every; } };
    if (id === 'gallery') walks([[0, 8.8]]); else if (id === 'lights') walks([[1.2, -50.4], [TUNNEL.x - 0.6, TUNNEL.z]]); else if (id === 'house') walks([[0, 20], [0, 8]]); else if (id === 'goodnight') walks([[0.15, g.marks.talk.at.z]]);
    else if (id === 'glide') { cam.yaw = 0; if (h.y > LEDGE - 0.5 && g.hero.grounded) go(0, -20); else go(0, -186.5, 0.6); if (h.y > LEDGE - 0.5 && g.hero.grounded && h.z < -4.2) hand.press('jump'); else if (!g.hero.grounded && h.y < LEDGE + 0.6 && h.z > TERRACE - 4) hand.press('jump'); if (g.hero.grounded && h.z < TERRACE) hand.release('jump'); else if (g.hero.st !== 'glide' && Math.round(this.t * 60) % 14 === 0) hand.release('jump'); }
    else if (id === 'gate') {
      // the one with the spear first, then the lock, held for as long as it asks; and through, when it is up
      const spear = g.fight.foes.find((f) => f.alive && f.pos.y < 2); if (spear) { let b = this.bots.get(p); if (!b) { const bot = new Bot(g.fight, undefined, 'm5', { ranged: false, hook: false, heavy: true }); bot.look.yaw = cam.yaw; bot.hand.now = this.t; b = { think: () => { bot.hand.now = this.t; bot.think(); this.hand = bot.hand; cam.yaw = bot.look.yaw; cam.pitch = bot.look.pitch; } }; this.bots.set(p, b); } b.think(); return; }
      if (this.way === 0) { this.way = 1; this.hand = new Hand(); this.hand.now = this.t; cam.yaw = 0; cam.pitch = -0.1; return; } const up = this.game!.scene.children.some((o) => (o as THREE.Mesh).isMesh && Math.abs(o.position.z + 12.2) < 0.01 && o.position.y > 3.6);
      if (this.asked && !p.prompt) { hand.release('interact'); go(0, up ? -17 : -9.6); } else if (go(LOCK.x - 0.75, LOCK.z, 0.3)) { cam.yaw = Math.atan2(h.x - LOCK.x, h.z - LOCK.z); if (p.prompt) this.asked = true; hand.press('interact'); }
    } else if (id === 'wu') {
      // (how an ordinary player fares with her is measured in m5-wu.test.ts: this one only has to get through)
      const w = g.fight.moves && (g.fight.moves as unknown as { w: WuFight }).w; if (!w) return; const act = w.foe.act; cam.yaw = Math.atan2(h.x - w.aims.x, h.z - w.aims.z);
      if (act && !act.tell.struck) { hand.move = { x: 0, y: 0 }; if (act.tell.strikeAt - g.fight.time < 0.12) tap('parry', 0.5); return; } if (w.moving) { go(0, w.frontZ + 2); return; }
      if (go(w.stage === 1 ? HALL.handle.x - 0.3 : h.x, w.frontZ + 1.15, 0.18) && (w.stage === 1 || w.open)) tap('attack', 0.4);
    } else if (id === 'collar') tap('attack', 0.7);
  }
  /** until it is there; the longest it may take (s) */
  async until(is: () => boolean, secs: number): Promise<boolean> { const end = this.t + secs; for (let i = 0; !is(); i++) { if (this.t > end) return false; this.tick(); if (this.run.phase === 'opens' || i % 200 === 0) await new Promise((r) => setTimeout(r)); } return true; }
}
async function bare(id: string, parts: PlaceParts, start: Mark, desk: Desk): Promise<PlayedGame> {
  const phys = await Physics.create(), { ground, marks } = parts, place = new Place(phys, { solids: ground.solids, anchors: ground.anchors ?? [], updrafts: ground.updrafts ?? [], labels: [], spawn: { ...start.at } }), hero = new Carrier(place, { ...start.at }, start.facing, ground.catches); hero.umbrella = false;
  const ways = new Ways(phys); ways.look(parts.box); const cam = new SpringCamera(phys), fight = new Fight({ place, hero, level: 5, seed: id, nav: ways as never, aboard: () => false, moved: () => {} }), f = fight.fighter; hero.vital = { get hp() { return f.hp; }, set hp(v: number) { f.hp = v; }, get max() { return f.maxHp; } } as Carrier['vital']; f.drawn = 'melee';
  const body = new HeroBody(fight), back = new Back(hero, () => start), scene = new THREE.Scene(); scene.add(body.body.group, ...(parts.things ?? [])); cam.yaw = start.facing + Math.PI;
  const whole = (m: Mark): void => { hero.revive(m.at, m.facing, f.maxHp); f.revive(); }, g = {
    id, scene, place, marks, hero, fight, cam, drift: DRIFT, camera: new THREE.PerspectiveCamera(), light: { dusk() {}, blackout() {}, back() {}, reset() {} }, rides: null, deck: null, him: body.body, armed: true, line: null, extras: new Set(), feet: hero.pos, kit: null,
    get hand(): FightControls { return desk.hand; }, get lost() { return f.down && !hero.dead; }, talk: desk.told.talk, cue() {}, sound() {}, show: () => false, wears() {}, stop() {}, draw() {},
    put(m: string | Mark) { const at = typeof m === 'string' ? marks[m] : m; if (!at) throw new Error(`${id} has no place called ${String(m)}`); if (hero.dead || f.down) whole(at); hero.teleport(at.at, at.facing); back.placed(); cam.yaw = at.facing + Math.PI; cam.pitch = -0.1; },
    clean() { const at = { at: { ...hero.pos }, facing: hero.facing }; for (const x of [...fight.foes]) fight.remove(x); fight.revive(at.at); whole(at); },
    tick(p: Playing | null, still: boolean) { const hands = still ? 'none' : p?.hands ?? 'all'; fight.shield = hands !== 'all'; const h = desk.hand, HITS = new Set(['attack', 'heavy']), c: FightControls = hands === 'none' ? NONE : hands === 'walk' ? { move: h.move, isHeld: (a) => !HITS.has(a) && h.isHeld(a), heldFor: (a) => (HITS.has(a) ? 0 : h.heldFor(a)), consume: (a, b) => !HITS.has(a) && h.consume(a, b) } : h; fight.tick(c, cam); f.drawn = 'melee'; back.tick(M.tick / hero.pace); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); },
  };
  return g as unknown as PlayedGame;
}
const LONGEST: Partial<Record<string, number>> = { wu: 200, gate: 140 }, order = mission.beats.map((b) => b.id);

describe('mission 5, played', () => {
  beforeAll(() => { const pen: unknown = new Proxy({}, { get: () => () => pen, set: () => true }); (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => pen, style: {} }) }; });
  it('goes from the table with the envelopes to the parapet, and opens mission 6', async () => {
    const d = new Desk(), took: string[] = []; d.run.begin();
    for (const id of order) { const t = d.t; expect(d.run.beat.id).toBe(id); const on = await d.until(() => d.run.over || d.run.beat.id !== id && d.run.phase === 'on', LONGEST[id] ?? 60), p = d.game?.hero.pos; took.push(`${id} ${(d.t - t).toFixed(0)} s`); expect(on, `${took.join(', ')}; he stands at ${p && [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(', ')}, ${d.run.phase}, lost ${d.events.filter((e) => e.type === 'lost').length}`).toBe(true); }
    console.log(took.join(', '), 'lost:', d.events.filter((e) => e.type === 'lost').map((e) => (e as { id: string }).id).join() || 'never');
    expect(d.run.over).toBe(true); expect(d.visit.quests.done('m5')).toBe(true); expect(d.talks).toBe(5); expect([...d.heard].filter(([, how]) => how !== 'seen').map((x) => x.join(', '))).toEqual([/* (her line is spoken over the picture of the window) */ 'sixth-window: fei, never in the picture']); expect(new Set([...d.heard.keys()].map((k) => k.split(':')[0])).size).toBe(5); d.visit.quests.start('m6'); expect(d.visit.quests.step('m6')).toBeTruthy();
  }, 150_000);
  it('puts him back at the same step when he is beaten', async () => {
    for (const id of ['gate', 'wu']) {
      const d = new Desk(); d.run.begin(id); expect(await d.until(() => d.run.phase === 'on', 5), id).toBe(true); await d.until(() => false, 1.5); const step = d.visit.quests.step('m5')?.id, f = d.game!.fight.fighter; f.hp = 0; f.alive = false;
      expect(await d.until(() => d.events.some((e) => e.type === 'again'), 8), `${id} is lost`).toBe(true); expect(await d.until(() => d.run.phase === 'on', 5)).toBe(true); expect(d.run.beat.id).toBe(id); expect(d.visit.quests.step('m5')?.id).toBe(step); expect(d.game!.lost).toBe(false); expect(f.hp).toBeGreaterThan(0);
    }
  }, 60_000);
  it('can be gone on with from every beat, as after a reload', async () => {
    for (const id of order) { const d = new Desk(); d.run.begin(id); expect(await d.until(() => d.run.phase === 'on', 5), id).toBe(true); await d.until(() => false, 0.6); expect(d.run.phase, id).not.toBe('broken'); d.run.stop(); }
  }, 150_000);
});
describe('nine o\'clock', () => {
  const play = (s: Show, line: string | null, secs: number, over = false): void => { for (let t = 0; t < secs; t += M.tick) s.tick(M.tick, line, over); }, lit = (s: Show): number => { let n = 0; for (let f = 1; f <= TOWER.all; f++) for (let w = 1; w <= TOWER.wide; w++) if (s.at(f, w) > 0.5) n++; return n; };
  it('goes dark from the top to the bottom in four seconds, and one window comes back', () => {
    const s = new Show(); play(s, 'brother', 6); expect(lit(s)).toBe(TOWER.lit * TOWER.wide); play(s, 'watch', NINE.waits + 0.1); const half = NINE.sweep / 2; play(s, 'watch', half); expect(s.at(TOWER.lit, 1)).toBe(0); expect(s.at(1, 1)).toBe(1); play(s, 'watch', half); expect(lit(s)).toBe(0);
    play(s, 'tell', 4); play(s, 'ten-past', 3); expect(lit(s)).toBe(0); play(s, null, NINE.window + 0.4); expect(lit(s)).toBe(1); expect(s.at(TOWER.lit, TOWER.his)).toBe(1); play(s, 'there', 2); expect(lit(s)).toBe(1);
  });
  it('is never late for "There he is", however fast one taps', () => { const s = new Show(); for (const l of ['brother', 'watch', 'tell', 'ten-past', 'there']) play(s, l, 0.1); expect(lit(s)).toBe(1); });
  it('plays by itself when the talk is skipped, and ends', () => { const s = new Show(); play(s, 'brother', 1); play(s, null, 5, true); expect(lit(s)).toBe(0); play(s, null, 4, true); expect(lit(s)).toBe(1); play(s, null, 5, true); expect(s.over).toBe(true); });
});
