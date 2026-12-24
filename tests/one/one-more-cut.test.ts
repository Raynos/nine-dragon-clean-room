// One More Cut in the city, as far as it can be said without a page: its steps are done in their order; its scaffold, its roof and its two closed places lie where the city's own plan
// leaves room; and the kit's bots play the beats that are fought and climbed there, on the city's own solids, in the city's metres. How it looks is for the walk by keys.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { INSIDE } from '../../pages/one/missions';
import type { Beat, Cue, Game, Mark, Playing } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import type { Anchor, Vec } from '../../src/core/hook';
import { type BoxCol, Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { THEATRE } from '../../src/districts/red-door/m6';
import { roofPiece } from '../../src/districts/station-road/roof';
import { DuelBot } from '../../src/duel/bots';
import { Faller } from '../../src/kit/bouts/house';
import { Keeper, type Step } from '../../src/kit/bouts/stands';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { rooms, type Theatre } from '../../src/kit/rooms/seats';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { AtDoor, Doorway } from '../../src/one/m3/where';
import { M6 } from '../../src/one/m6/beats';
import { Fall, fall, type FallBeat } from '../../src/one/m6/fall';
import { CLIMB, HOIST, POLE, house as houseOf, theatre } from '../../src/one/m6/ground';
import { CART, cart, exchange, free, Roof, waysOf } from '../../src/one/m6/roof';
import { irons, solids } from '../../src/one/m6/top';
import { hoist, out, race } from '../../src/one/m6/way';
import { AISLE_AT, CLEARED, FALL_AT, HEAP_AT, HEAP_MARKS, ROOF_AT, ROOF_MARKS, sits } from '../../src/one/m6/where';
import { finishes, parts, story } from '../../src/one/stories/city/one-more-cut';
import { builtCity, type Packed } from '../../src/page/city-file';
import { story as book } from '../../src/zone/book';
import { type Box, inside, spread } from '../../src/zone/city/district';
import { cityIs } from '../../src/zone/city/now';
import { undress } from '../../src/zone/city/undress';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm6', begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 6; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('its steps', () => {
  it('are done one after the other, each once, and the quest is over', () => {
    const visit = begun(), { quests } = visit, done: string[] = [], list = parts({ o: { visit, game: {} }, scene() {} } as unknown as Tools, {} as never); expect(list.map((p) => p.id)).toEqual(M6.map((b) => b.id));
    const b = new Beats(list.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(quests.came(ID, s) || (visit.beatCamp('cuffs-sergeant'), quests.came(ID, s)), s).toBe(true); done.push(s); } });
    let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
  });
  it('are done all the same for whoever comes in at its end', () => { const visit = begun(); finishes(visit); expect(visit.quests.done(ID)).toBe(true); });
  it('have a place each, and it is shut until the missions before it play in the city', () => { expect(Object.keys(story.acts!).sort()).toEqual(book().get(ID)!.steps.map((s) => s.id).sort()); if (!INSIDE.includes('m5')) expect(story.untried).toBe(true); });
});

const path = `.vite/films/${now.file.split('/').pop()!}`; let kept: Solid[] | null = null;
/** the plain city with nothing of the districts taken out, once for all of them */
const city = (): Solid[] => { if (!kept) { const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); kept = builtCity(file, places as never).geo.solids as Solid[]; } return kept; };
const around = (at: Vec, r: number, up: number): Solid[] => city().filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(b.hx, b.hz) + r && Math.abs(b.y - at.y) < b.hy + up);
const cleared = (b: Solid): boolean => { const s = spread(b); return CLEARED.some((k) => inside(s, k)); };
const turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/** does a box reach into that one, which stands upright in the doorway's metres? (what is turned against it, a pipe on its end too, is measured by the box round it) */
const cuts = (door: Doorway, a: { x: number; y: number; z: number; hx: number; hy: number; hz: number }, b: Solid): boolean => { const p = door.from(b), q = turn.setFromAxisAngle(UP, -door.out).multiply(new THREE.Quaternion(b.rot?.x ?? 0, b.rot?.y ?? 0, b.rot?.z ?? 0, b.rot?.w ?? 1)), s = spread({ ...p, hx: b.hx, hy: b.hy, hz: b.hz, rot: { x: q.x, y: q.y, z: q.z, w: q.w } }); return Math.abs(p.x - a.x) < a.hx + s.hx - 0.05 && Math.abs(p.y - a.y) < a.hy + s.hy - 0.05 && Math.abs(p.z - a.z) < a.hz + s.hz - 0.05; };

it('what Station Road draws on that roof goes with the city\'s own hut: while he is up there, and when it has fallen', () => {
  const piece = roofPiece(), m = new THREE.Matrix4(), size = (out: readonly Box[]): number => { cityIs({ isOut: (p: Vec) => out.some((b) => inside({ ...p, hx: 0, hy: 0, hz: 0 }, b)) } as never, {} as never); piece.at(0, m); cityIs(null); return m.elements[0]!; };
  expect(size([])).toBe(1); expect(size(CLEARED)).toBe(0); expect(size(THEATRE)).toBe(0);
});

describe.skipIf(!existsSync(path))('in the city\'s own plan', () => {
  it('its roof is the theatre\'s, and only the stair house and the tank go from it', () => {
    const gone = city().filter(cleared).map((b) => ROOF_AT.from(b)); expect(gone.length).toBe(7); for (const p of gone) { expect(Math.abs(p.x)).toBeLessThan(9.5); expect(p.y).toBeGreaterThan(0); }
    for (const [x, z] of [[0, 0], [1, 4], [-8.6, 5.6], [9, -3]] as const) expect(city().some((b) => cuts(ROOF_AT, { x, y: -0.15, z, hx: 0.2, hy: 0.25, hz: 0.2 }, b)), `a floor at ${x}, ${z}`).toBe(true);
  }, 60_000);
  it('nobody stands in a wall of the city\'s on the scaffold, and the lines his hook takes are free', () => {
    const near = around(ROOF_AT.to(0, -25, 11), 14, 32).filter((b) => !cleared(b)); expect(near.length).toBeGreaterThan(100);
    for (const { x, y } of CLIMB.slice(0, -1)) expect(near.filter((b) => cuts(ROOF_AT, { x, y: y + 1.05, z: 11.3, hx: 1.6, hy: 0.95, hz: 0.8 }, b)).map((b) => ROOF_AT.from(b)), `on the boards at ${y}`).toEqual([]);
    let at: Vec = { x: -1.5, y: -50, z: 13.5 }; for (const a of irons()) { for (let k = 0.1; k < 1; k += 0.05) { const p = { x: at.x + (a.land.x - at.x) * k, y: at.y + (a.land.y - at.y) * k + 1, z: at.z + (Math.max(a.z, a.land.z) - at.z) * k }; expect(near.filter((b) => cuts(ROOF_AT, { ...p, hx: 0.3, hy: 0.8, hz: 0.3 }, b)).length, `${a.id} ${k.toFixed(2)}`).toBe(0); } at = a.land; }
  }, 60_000);
  it('the falling house and the aisle lie in free air', async () => {
    for (const [name, at, all] of [['house', new Doorway(FALL_AT), (await houseOf({} as never)).ground.solids], ['aisle', AISLE_AT, (await theatre({} as never)).ground.solids]] as const) for (const b of all) { if (name === 'house' && b.hx > 30) continue; const p = at.to(b.x, b.y, b.z), hit = city().map(spread).filter((c) => Math.abs(c.x - p.x) < b.hx + c.hx + 1 && Math.abs(c.z - p.z) < b.hz + c.hz + 1 && Math.abs(c.y - p.y) < b.hy + c.hy + 1); expect(hit.map((c) => [c.x, c.y, c.z].map(Math.round).join()), name).toEqual([]); }
  }, 60_000);
  it('he and she stand on the terrace before the heap, inside the rail', () => { for (const m of Object.values(HEAP_MARKS)) { const p = HEAP_AT.to(m.at.x, m.at.y, m.at.z), floor = city().filter((b) => cuts(HEAP_AT, { x: m.at.x, y: -0.15, z: m.at.z, hx: 0.3, hy: 0.25, hz: 0.3 }, b)); expect(floor.length, JSON.stringify(p)).toBeGreaterThan(0); } }, 60_000);

  /** the game in the city, without a picture */
  class Bare {
    readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(); readonly extras = new Set<never>(); readonly him = undefined; readonly pad = new KitPad(); use: KitPad | null = null; look = { yaw: 0, pitch: -0.1 }; armed = true; line = null; zhen = undefined; id = 'city'; readonly marks = {};
    readonly cam = { yaw: 0, pitch: 0, cut() {}, shot: {} }; moves: (() => void) | null = null; aboard: (() => boolean) | null = null; readonly log: string[] = []; readonly chosen: Record<string, string> = {};
    private constructor(readonly hero: Carrier, readonly fight: Fight) {}
    static async open(boxes: readonly BoxCol[], hooks: readonly Anchor[], at: Mark): Promise<Bare> {
      const phys = await Physics.create(), place = new Place(phys, { solids: boxes as never, anchors: hooks as never, updrafts: [], labels: [], spawn: { ...at.at } }), hero = new Carrier(place, { ...at.at }, at.facing); hero.umbrella = false;
      let g!: Bare; /* (the city's own ways know nothing of what the story brings) */ const none = { nearest: () => null, path: () => null, lineClear: () => false }, fight = new Fight({ place, hero, level: 6, seed: 'm6 in the city', nav: none as never, moved: () => g.moves?.(), aboard: () => !!g.aboard?.() });
      hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee'; fight.fighter.grow(6, 2); return (g = new Bare(hero, fight));
    }
    get hand(): KitPad { return this.use ?? this.pad; }
    put(to: Mark): void { if (this.fight.fighter.down) this.fight.fighter.revive(); this.hero.teleport(to.at, to.facing); this.look.yaw = to.facing + Math.PI; }
    cue(n: string): void { this.log.push(n); } sound(): void {} says(): () => void { return () => undefined; } show(): boolean { return false; } wears(): void {} mark(name: string, option: string): boolean { this.chosen[name] ??= option; return true; } chose(name: string): string | null { return this.chosen[name] ?? null; } stop(): void {}
  }
  const NONE = new KitPad();
  /** that beat until it is over. Gives back how, and what it took */
  async function plays(g: Bare, p: Playing, think: () => void, secs: number, each?: () => void): Promise<{ is: string; t: number }> {
    let is: string = 'on', t = 0; for (; is === 'on' && t < secs; t += M.tick) { think(); const hands = p.hands ?? 'all'; g.fight.shield = hands !== 'all'; g.fight.tick(hands === 'none' ? NONE : g.hand, g.look); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); is = p.tick(M.tick); each?.(); if (is === 'on' && g.fight.fighter.down) is = 'lost'; if (!(Math.floor(t * 60) % 600)) await new Promise((r) => { setTimeout(r); }); }
    p.stop(); g.use = null; return { is, t };
  }
  const cue = (game: Game, fresh = true): Cue => ({ game, place: game, other: () => null, tries: 0, fresh });

  it('up the scaffold to the roof, forty seconds in the doorway, the roof with everybody on it, and the cart', async () => {
    const own = around(ROOF_AT.to(0, -25, 4), 24, 34).filter((b) => !cleared(b)), g = await Bare.open([...own, ...solids()] as never, irons().map((a) => ({ ...a, ...ROOF_AT.to(a.x, a.y, a.z), land: ROOF_AT.to(a.land.x, a.land.y, a.land.z) })), { at: ROOF_AT.to(-1.5, -49.9, 13.5), facing: Math.PI + ROOF_AT.out });
    const real = g as unknown as Game, at = new AtDoor(real, ROOF_AT, ROOF_MARKS, { id: 'block' }), roof = at.game; sits(roof, real, ROOF_AT); const { pad, hero, fight, look } = g, me = (): Vec => ROOF_AT.from(hero.pos);
    const nav = new Ways(fight.phys), all = [[-11.8, -5.9], [11.8, -5.9], [-11.8, 7.9], [11.8, 7.9]].map(([x, z]) => ROOF_AT.to(x!, 0, z!)); fight.phys.refreshQueries(); nav.look({ min: { x: Math.min(...all.map((p) => p.x)), y: ROOF_AT.at.y - 0.6, z: Math.min(...all.map((p) => p.z)) }, max: { x: Math.max(...all.map((p) => p.x)), y: ROOF_AT.at.y + 2.4, z: Math.max(...all.map((p) => p.z)) } }); waysOf(roof, nav);
    const face = (to: Vec): void => { look.yaw = Math.atan2(to.x - hero.pos.x, to.z - hero.pos.z) + Math.PI; }, go = (x: number, z: number, hard = 1): void => { const to = ROOF_AT.to(x, 0, z); pad.to(hero.pos, to.x, to.z, look, hard); }, rest = (): void => { pad.now += M.tick; pad.move.x = pad.move.y = 0; }, play = async (beat: Beat, fresh: boolean): Promise<Playing> => at.tells(beat)(cue(roof, fresh));
    let hookT = 0, cutT = 0;
    { const r = await plays(g, await play(race, true), () => {
      rest(); hookT -= M.tick; const h = me(), next = CLIMB.find((c) => c.y > h.y + 1); if (!next || hero.st === 'zip') return; const to = { x: next.x, y: next.y + (next.y === 0 ? 1.1 : 1.5), z: 8 + (next.y === 0 ? 0.1 : POLE) }, c = ROOF_AT.to(to.x, to.y, to.z);
      face(c); look.pitch = Math.atan2(c.y - hero.eye.y, flat(c, hero.pos)); if (hero.hook && Math.hypot(hero.hook.x - c.x, hero.hook.y - c.y, hero.hook.z - c.z) < 0.4 && hookT <= 0) { pad.tap('grapple'); hookT = 0.6; }
    }, 90); expect(r.is, JSON.stringify(me())).toBe('done'); expect(g.log).toContain('floor-12'); expect(me().y).toBeGreaterThan(-0.4); }
    { const p = await play(hoist, false), r = await plays(g, p, () => { rest(); look.pitch = -0.1; go(HOIST.x, HOIST.z); p.use?.()?.press(); }, 20); expect(r.is, JSON.stringify(me())).toBe('done'); }
    { const p = await play(exchange, true) as Playing & { step: Step | null }; let bot: Keeper | null = null; const r = await plays(g, p, () => { if (!p.step) return; bot ??= new Keeper(p.step, { fight, hero, place: fight.place }, 'well') as never; bot!.think(); g.use = (bot as unknown as { hand: KitPad }).hand; g.look = (bot as unknown as { look: typeof look }).look; }, 90); g.look = look; expect(r.is).toBe('done'); expect(r.t).toBeGreaterThan(40); expect(flat(me(), { x: 0, y: 0, z: 0 })).toBeLessThan(1.5); }
    // he steps out of the doorway, and after a minute without a blow the squad is there; he fights whoever comes
    { const p = await play(free, false), here = Roof.of(roof, false); let up = 0, moved = false; expect(ROOF_AT.from(here.one.foe.pos).x).toBeCloseTo(2.8, 0); const r = await plays(g, p, () => {
      rest(); cutT -= M.tick; const f = here.up[0]; up = Math.max(up, here.up.length); if (f) { moved ||= Math.abs(ROOF_AT.from(f.pos).z + 1.6) > 1.5; face(f.pos); const left = Math.min(9, ...fight.director.tells.filter((t) => !t.struck && !t.cancelled).map((t) => t.strikeAt - fight.time)); if (left < 0.3) { pad.tap('parry'); return; } if (flat(f.pos, hero.pos) > 2) pad.to(hero.pos, f.pos.x, f.pos.z, look); else if (cutT <= 0 && left > 0.7) { pad.tap('attack'); cutT = 0.35; } return; }
      const h = me(); if (h.z < 2.4 && Math.abs(h.x) < 1) go(0, 3); else if (flat(h, { x: 7, y: 0, z: 6 }) > 0.5) go(7, 6);
    }, 200); expect(r.is).toBe('done'); expect(up).toBe(4); expect(moved, 'they come out at the doorway').toBe(true); expect(here.leaving.down).toBeGreaterThan(5); expect(g.chosen.stair).toBeDefined(); }
    { const p = await play(cart, false), r = await plays(g, p, () => { rest(); const to = { x: CART.at.x + CART.long + 0.9, y: 0, z: CART.at.z }; if (flat(to, me()) > 0.5) go(to.x, to.z); p.use?.()?.press(); }, 20); expect(r.is).toBe('done'); expect(g.chosen.cart).toBe('lifted'); expect(r.t, 'he took it, and did not wait').toBeLessThan(9); }
  }, 110_000);
  it('she fights where she stands on the roof, and breaks off when he steps back', async () => {
    const own = around(ROOF_AT.to(0, -25, 4), 24, 34).filter((b) => !cleared(b)), g = await Bare.open([...own, ...solids()] as never, [], { at: ROOF_AT.to(1, 0.05, 4), facing: ROOF_AT.out }), real = g as unknown as Game, at = new AtDoor(real, ROOF_AT, ROOF_MARKS, { id: 'block' }); sits(at.game, real, ROOF_AT);
    const p = await at.tells(free)(cue(at.game)), roof = Roof.of(at.game, false), { pad, hero, fight, look } = g, me = (): Vec => ROOF_AT.from(hero.pos); let drew = 0, off = 0, bot: DuelBot | null = null;
    await plays(g, p, () => {
      if (roof.mode === 'drawn') drew += M.tick; else if (drew > 0) off++; const f = roof.one.foe; if (drew < 8) { if (roof.mode === 'works') { g.use = null; g.look = look; pad.now += M.tick; pad.move.x = pad.move.y = 0; look.yaw = Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) + Math.PI; if (flat(f.pos, hero.pos) > 2.4) pad.to(hero.pos, f.pos.x, f.pos.z, look); else pad.tap('attack'); return; } bot ??= new DuelBot(fight, f, 'learns', 3); bot.think(); g.use = bot.hand as unknown as KitPad; g.look = bot.look; return; }
      g.use = null; g.look = look; pad.now += M.tick; pad.move.x = pad.move.y = 0; if (Math.hypot(me().x + 8, me().z - 2) > 1) { const to = ROOF_AT.to(-8, 0, 2); pad.to(hero.pos, to.x, to.z, look); }
    }, 45); expect(drew).toBeGreaterThan(5); expect(off, 'she goes back to work').toBeGreaterThan(0); const her = ROOF_AT.from(roof.one.foe.pos); expect(Math.abs(her.x)).toBeLessThan(12); expect(her.y).toBeGreaterThan(-0.3); roof.stop();
  }, 60_000);
  it('down through the house as it falls, where it stands in the city, and up the aisle after it', async () => {
    const p = await houseOf({} as never), shell = p.ground.solids.map((b) => ({ ...b, x: b.x + FALL_AT.x, y: b.y + FALL_AT.y, z: b.z + FALL_AT.z })), g = await Bare.open(shell as never, [], { at: { x: FALL_AT.x + 1, y: FALL_AT.y + 50.05, z: FALL_AT.z }, facing: -Math.PI / 2 }), game = g as unknown as Game; sits(game, game, new Doorway(FALL_AT)); let bot: Faller | null = null, fresh = true;
    for (const id of ['open-room', 'well', 'corridor', 'one-stair', 'old-floors'] as FallBeat[]) { const b = await fall(id)(cue(game, fresh)); fresh = false; const { house } = Fall.of(game, id, false); bot ??= new Faller(house, { fight: g.fight, hero: g.hero, place: g.fight.place }, 'well'); const r = await plays(g, b, () => { bot!.think(); g.use = bot!.hand as unknown as KitPad; g.look = bot!.look; }, 200); expect(r.is, id).toBe('done'); }
    const t = await theatre({} as never), m = t.marks.start!, h = await Bare.open(t.ground.solids.map((b) => ({ ...b, ...AISLE_AT.to(b.x, b.y, b.z) })) as never, [], { at: AISLE_AT.to(m.at.x, m.at.y, m.at.z), facing: m.facing }), real = h as unknown as Game, at = new AtDoor(real, AISLE_AT, t.marks, { id: 'theatre' }); sits(at.game, real, AISLE_AT);
    const beat = await at.tells(out)(cue(at.game)) as Playing & { theatre: Theatre }, b = rooms[0]!.bot(beat.theatre, at.game.hero as never, 'well'); const r = await plays(h, beat, () => { b.pad.now += M.tick; b.think(h.look); h.use = b.pad; }, 120); expect(r.is).toBe('done'); expect(AISLE_AT.from(h.hero.pos).z).toBeLessThan(-25);
  }, 110_000);
  it('whoever begins a floor of the house again meets nobody of the try he lost', async () => {
    const p = await houseOf({} as never), g = await Bare.open(p.ground.solids.map((b) => ({ ...b, x: b.x + FALL_AT.x, y: b.y + FALL_AT.y, z: b.z + FALL_AT.z })) as never, [], { at: { x: FALL_AT.x + 1, y: FALL_AT.y + 50.05, z: FALL_AT.z }, facing: -Math.PI / 2 }), game = g as unknown as Game; sits(game, game, new Doorway(FALL_AT));
    const first = await fall('corridor')(cue(game)), at = { ...g.hero.pos }; g.fight.spawn('cleaver_boy', 6, { x: at.x + 2, y: at.y - 2.78, z: at.z }); g.fight.spawn('cleaver_boy', 6, { x: at.x, y: at.y, z: at.z + 90 }); expect(g.fight.foes.length).toBe(2);
    first.stop(); const again = await fall('corridor')(cue(game)); expect(g.fight.foes.length, 'only who is far off, in the city').toBe(1); again.stop(); Fall.of(game, 'corridor', false).stop();
  }, 60_000);
  it('whoever runs and leaps off the roof, on any side, stands on it again or can go on from where he came down', async () => {
    const own = around(ROOF_AT.to(0, -25, 0), 34, 40).filter((b) => !cleared(b)), g = await Bare.open([...own, ...solids()] as never, [], { at: ROOF_AT.to(1, 0.05, 4), facing: ROOF_AT.out }), real = g as unknown as Game, at = new AtDoor(real, ROOF_AT, ROOF_MARKS, { id: 'block' }); sits(at.game, real, ROOF_AT);
    const p = await at.tells(hoist)(cue(at.game)), { pad, hero, fight, look } = g, out: string[] = []; let fell = 0;
    for (const [x, z] of [[-8, 5], [0, 5], [8, 5]] as const) for (let k = 0; k < 8; k++) {
      g.put({ at: ROOF_AT.to(x, 0.05, z), facing: 0 }); look.yaw = (k * Math.PI) / 4; look.pitch = -0.1; let low = 0;
      for (let i = 0; i < 9 * 60; i++) { pad.now += M.tick; pad.move.x = 0; pad.move.y = i < 240 ? 1 : 0; if (i < 240 && i % 40 === 30) pad.tap('jump'); fight.shield = true; fight.tick(pad, look); p.tick(M.tick); low = Math.min(low, ROOF_AT.from(hero.pos).y); }
      const h = ROOF_AT.from(hero.pos); if (low < -4) fell++; if (!hero.grounded || h.y < -0.6 || h.y > 4) out.push(`from ${x},${z} at ${k * 45}: ${[h.x, h.y, h.z].map((v) => v.toFixed(1)).join(' ')} ${hero.st}`); await new Promise((r) => { setTimeout(r); });
    }
    // (with a run he gets as far as the roof across the gap, 5 m lower: no catch below it, and nothing leads back up)
    g.put({ at: { x: 170, y: 236.75, z: 62.8 }, facing: 0 }); for (let i = 0; i < 90; i++) { pad.now += M.tick; pad.move.x = pad.move.y = 0; fight.tick(pad, look); p.tick(M.tick); } expect(ROOF_AT.from(hero.pos).y, 'back from the next house').toBeGreaterThan(-0.6); expect(ROOF_AT.from(hero.pos).z).toBeLessThan(9);
    p.stop(); expect(fell, 'he did go over it').toBeGreaterThan(3); expect(out).toEqual([]);
  }, 100_000);
  it('begins before the red door', () => { expect(flat(RED_DOOR.to(0, 0, 3.5), story.places['red-door-steps']!)).toBeLessThan(3); });
});
