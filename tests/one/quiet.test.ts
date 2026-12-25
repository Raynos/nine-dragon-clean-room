// Quiet in the city, as far as it can be said without a page: its steps are done in their order; its landings lie where the New Tower's ring is, with nothing of the city left in them; the
// two men and the people stand on the bridge; and the bot of the old level plays the gate, the way up, the loud men and Zhen there, in the city's metres. How it looks is for the walk.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Beat, Cue, Game, Playing } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { type BoxCol, Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { solids as gateSolids } from '../../src/districts/new-tower/foot';
import { M18, type M18Beat } from '../../src/one/m18/beats';
import { AT, cleared, GATE_AT, GATE_MARKS, GATE_STANDS, Landing18, type Landings } from '../../src/one/m18/city';
import { climb, lift } from '../../src/one/m18/climb';
import { door, folk, gateIs } from '../../src/one/m18/front';
import { doorTalk } from '../../src/one/m18/knock';
import { loud } from '../../src/one/m18/loud';
import { softly } from '../../src/one/m18/quiet';
import { doorAt, HOME, RING, beside, lies, up } from '../../src/one/m18/where';
import { AtDoor } from '../../src/one/m3/where';
import { sits } from '../../src/one/m6/where';
import { Lit } from '../../src/one/roof/lit';
import { parts, story } from '../../src/one/stories/city/quiet';
import { builtCity, type Packed } from '../../src/page/city-file';
import { story as book } from '../../src/zone/book';
import { inside, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { Beats } from '../../src/zone/stories/beats';
import { finishes } from '../../src/zone/stories/ticks';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';
import { now as nowIs } from './by-keys';
import { hands18 } from './m18-hands';

const ID = 'm18', begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 18; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };
describe('its steps', () => {
  it('are done one after the other, each once, and the quest is over', () => {
    const visit = begun(), { quests } = visit, done: string[] = [], list = parts({ o: { visit, game: {} }, scene() {} } as unknown as Tools, {} as never); expect(list.map((p) => p.id)).toEqual(M18.map((b) => b.id));
    const b = new Beats(list.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(quests.came(ID, s), s).toBe(true); done.push(s); } });
    let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
  });
  it('are done all the same for whoever comes in at its end; and it is open', () => { const visit = begun(); expect(finishes(visit, ID)).toBe(true); expect(visit.quests.done(ID)).toBe(true); expect(Object.keys(story.acts!).sort()).toEqual(book().get(ID)!.steps.map((s) => s.id).sort()); expect(story.untried).toBeFalsy(); });
});

const path = `.vite/films/${now.file.split('/').pop()!}`; let kept: Solid[] | null = null;
const city = (): Solid[] => { if (!kept) { const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); kept = builtCity(file, places as never).geo.solids as Solid[]; } return kept; };
/** what of it stands within `r` of there and is not out */
const around = (at: Vec, r: number, high: number, out?: Landings): Solid[] => city().filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(b.hx, b.hz) + r && Math.abs(b.y - at.y) < b.hy + high && !(out && inside(spread(b), cleared(out))));

class Bare {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(); readonly extras = new Set<{ tick?(dt: number): void }>(); readonly him = { group: new THREE.Group(), sword: null, sockets: { gripR: new THREE.Object3D(), gripL: new THREE.Object3D() }, update() { /* not drawn */ } }; readonly pad = new KitPad(); hand: KitPad = this.pad; armed = true; line: string | null = null; id = 'city'; readonly marks = {}; ways = null; rides = { get: () => null };
  readonly look = { yaw: 0, pitch: -0.1 }; readonly cam = { yaw: 0, pitch: 0, cut() {}, ease() {}, shake() {}, shot: {} }; moves: (() => void) | null = null; aboard: (() => boolean) | null = null; readonly light = { reset() {}, blackout() {}, back() {}, film: false };
  private constructor(readonly hero: Carrier, readonly fight: Fight) {}
  static async open(boxes: readonly BoxCol[], at: { at: Vec; facing: number }): Promise<Bare> {
    const phys = await Physics.create(), place = new Place(phys, { solids: boxes as never, anchors: [], updrafts: [], labels: [], spawn: { ...at.at } }), hero = new Carrier(place, { ...at.at }, at.facing); hero.umbrella = false;
    let g!: Bare; const none = { nearest: () => null, path: () => null, lineClear: () => false }, fight = new Fight({ place, hero, level: 18, seed: 'm18 in the city', nav: none as never, moved: () => g.moves?.(), aboard: () => !!g.aboard?.() });
    hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Carrier['vital']; fight.fighter.drawn = 'melee'; fight.fighter.grow(18, 3); return (g = new Bare(hero, fight));
  }
  put(to: { at: Vec; facing: number }): void { if (this.fight.fighter.down) this.fight.fighter.revive(); this.hero.teleport(to.at, to.facing); this.look.yaw = to.facing + Math.PI; }
  cue(): void {} sound(): void {} says(): () => void { return () => undefined; } said(): boolean { return true; } wears(): void {} talk(): Playing { let t = 0; return { hands: 'none', tick: (dt: number) => ((t += dt) > 1 ? 'done' : 'on'), stop() {} } as Playing; }
}
const NONE = new KitPad();
/** that beat by the old level's bot, until it is over; lost, he tries again */
async function plays(g: Bare, id: M18Beat, start: (tries: number) => Promise<Playing>, secs: number, tries = 1, each?: () => void): Promise<{ is: string; t: number; tries: number }> {
  let is = 'on', t = 0, n = 0; for (; n < tries && is !== 'done'; n++) {
    const p = await start(n), who = nowIs(id, g as never, p, n, g.look); is = 'on'; hands18.begins(who);
    for (t = 0; is === 'on' && t < secs; t += M.tick) { hands18.acts(who); who.t += M.tick; const hands = p.hands ?? 'all'; g.hand = who.hand as unknown as KitPad; g.fight.shield = hands !== 'all'; g.fight.tick((hands === 'none' ? NONE : who.hand) as never, who.look); for (const e of [...g.extras]) e.tick?.(M.tick); each?.(); is = p.tick(M.tick); if (is === 'on' && g.fight.fighter.down) is = 'lost'; if (!(Math.floor(t * 60) % 600)) await new Promise((r) => { setTimeout(r); }); } p.stop();
  } return { is, t, tries: n };
}
const cue = (game: Game, tries = 0, fresh = true): Cue => ({ game, place: game, other: () => null, tries, fresh });
/** the landings as the story makes them, over a page that only does what it is told */
async function tower(g: Bare): Promise<Landing18> {
  const group = (): THREE.Group => new THREE.Group(), t = { o: { game: g, fight: g.fight, covered: async (work: () => unknown) => { await work(); } }, props: { add: () => group(), readies: async () => undefined } }; const land = new Landing18(t as unknown as Tools, g as unknown as Game); await land.makes(); return land;
}
const NEAR = (at: Vec): BoxCol[] => [{ x: at.x, y: at.y - 200, z: at.z, hx: 1, hy: 1, hz: 1 }];

describe('on its landings, in the city\'s metres', () => {
  it('up the crates and with the weight to floor thirty-one, let the loud men down, and to the sixth door', async () => {
    const g = await Bare.open(NEAR(AT.well), { at: { ...AT.well, y: AT.well.y + 0.1 }, facing: 0 }), land = await tower(g), h = g.hero, beat = (b: Beat) => async (tries: number): Promise<Playing> => b(cue(land.game, tries)), each = (): void => land.tick();
    await land.goes('well'); expect(up()).toBeCloseTo(AT.well.y); { const r = await plays(g, 'climb', beat(climb), 60, 1, each); expect(r.is, JSON.stringify(h.pos)).toBe('done'); expect(h.pos.y).toBeGreaterThan(AT.well.y + RING.storey - 0.2); }
    { const r = await plays(g, 'lift', beat(lift), 90, 3, each); expect(r.is, JSON.stringify(h.pos)).toBe('done'); expect(h.pos.y, 'the floor of the loud men').toBeCloseTo(AT['thirty-one'].y, 0); }
    await land.goes('thirty-one'); expect(land.at).toBe('thirty-one'); expect(h.pos.y).toBeCloseTo(AT['thirty-one'].y, 0); { const r = await plays(g, 'loud', beat(loud), 150, 4, each); expect(r.is, JSON.stringify(h.pos)).toBe('done'); }
    await land.goes('forty'); { const r = await plays(g, 'door-talk', beat(doorTalk), 40, 1, each); expect(r.is, JSON.stringify(h.pos)).toBe('done'); } land.stop(); expect(up()).toBe(0);
  }, 110_000);
  it('Zhen is fought outside the sixth door, and whoever goes over the rail is dead and not lost in the hollow', async () => {
    const g = await Bare.open(NEAR(AT.forty), { at: { ...AT.forty, y: AT.forty.y + 0.1 }, facing: 0 }), land = await tower(g); await land.goes('forty'); const r = await plays(g, 'softly', async (n) => softly(cue(land.game, n)), 120, 5, () => land.tick()); expect(r.is).toBe('done');
    g.hero.teleport({ x: AT.forty.x, y: AT.forty.y + 1, z: AT.forty.z }, 0); for (let i = 0; i < 240 && !g.hero.dead; i++) { g.fight.tick(NONE as never, g.look); land.tick(); } expect(g.hero.dead).toBe(true); expect(land.on).toBe(true); land.stop();
  }, 110_000);
  it('and she stays when the ground of floor forty was felt before anybody could see it', async () => {
    // (24 December 2026: one time in six its floors came out empty. She touched down, counted as lost and was gone, and he stood there alone for 200 s)
    const g = await Bare.open(NEAR(AT.forty), { at: { ...AT.forty, y: AT.forty.y + 0.1 }, facing: 0 }), land = await tower(g), { phys } = g.fight, feels = Ways.prototype.look; let blind = 0;
    const spy = vi.spyOn(Ways.prototype, 'look').mockImplementation(function (this: Ways, box) { const none = [vi.spyOn(phys, 'cast').mockReturnValue(null), vi.spyOn(phys, 'below').mockReturnValue(null)]; feels.call(this, box); blind++; for (const n of none) n.mockRestore(); });
    await land.goes('forty'); spy.mockRestore(); expect(blind).toBeGreaterThan(0); const lost: string[] = []; g.fight.on((e) => { if (e.type === 'kill' && !e.credited) lost.push(`${e.foe.name}: ${e.cause}`); });
    const r = await plays(g, 'softly', async (n) => softly(cue(land.game, n)), 120, 5, () => land.tick()); expect(lost).toEqual([]); expect(r.is).toBe('done'); land.stop();
  }, 110_000);
  it('a door is shut until it opens, and shut again for whoever begins anew', async () => {
    const g = await Bare.open(NEAR(AT.forty), { at: { ...AT.forty, y: AT.forty.y + 0.1 }, facing: 0 }), land = await tower(g); await land.goes('forty'); const { swings } = await import('../../src/one/m18/landings'), through = (): boolean => { const a = beside(doorAt(6), 0, -0.8, 1), b = beside(doorAt(6), 0, 1, 1), d = Math.hypot(b.x - a.x, b.z - a.z); /* (what has just come in is felt from the next step on) */ for (let i = 0; i < 2; i++) g.fight.phys.step(); return !g.fight.phys.cast(a.x, a.y, a.z, (b.x - a.x) / d, 0, (b.z - a.z) / d, d); };
    expect(through()).toBe(false); swings(land.game, 6, 1); expect(through()).toBe(true); swings(land.game, 6, 0); expect(through()).toBe(false); land.stop();
  }, 60_000);
});

describe.skipIf(!existsSync(path))('in the city\'s own plan', () => {
  it('nothing of the city is left on a landing, or in the homes behind it', async () => {
    const g = await Bare.open(NEAR(AT.forty), { at: { ...AT.forty }, facing: 0 }), land = await tower(g);
    for (const id of ['well', 'thirty-one', 'forty'] as const) { const at = AT[id], high = id === 'well' ? RING.storey * 12 + 3 : 3, left = around({ ...at, y: at.y + high / 2 }, RING.wall + HOME.z1 + 0.2, high / 2, id).filter((b) => { const s = spread(b); return Math.hypot(Math.max(0, Math.abs(s.x - at.x) - s.hx), Math.max(0, Math.abs(s.z - at.z) - s.hz)) < RING.wall + HOME.z1; }); expect(left.map((b) => [b.x, b.y, b.z, b.hx, b.hy, b.hz].map((v) => +v.toFixed(1)).join(' ')).slice(0, 6), id).toEqual([]); } land.stop(); lies(null);
  }, 60_000);
  it('the two men and the people have the bridge under their feet, and nobody of them stands in a wall', () => {
    const near = [...around(GATE_AT.to(0, 1, 10), 20, 4), ...gateSolids(true) as Solid[]], spots = [...GATE_STANDS.men.flat(), ...GATE_STANDS.crowd.map(({ x, z }) => ({ x, y: 0, z })), ...Object.values(GATE_MARKS).map((m) => m.at)];
    const has = (p: Vec, y0: number, y1: number, r: number): Solid[] => near.filter((b) => { const s = spread(b); return !(b as { edge?: number }).edge && Math.abs(s.x - p.x) < s.hx + r && Math.abs(s.z - p.z) < s.hz + r && s.y + s.hy > p.y + y0 && s.y - s.hy < p.y + y1; });
    for (const q of spots) { const p = GATE_AT.to(q.x, 0, q.z); expect(has(p, -0.4, -0.02, 0).length, `a floor at ${q.x}, ${q.z}`).toBeGreaterThan(0); expect(has(p, 0.4, 1.7, 0.25).map((b) => [b.x, b.y, b.z, b.hx, b.hy, b.hz].map((v) => +v.toFixed(1)).join(' ')), `free at ${q.x}, ${q.z}`).toEqual([]); }
  }, 60_000);
  it('both men at the gate go down from behind, and the lock opens', async () => {
    const m = GATE_MARKS.start!, g = await Bare.open([...around(GATE_AT.to(0, 1, 10), 24, 4), ...gateSolids(true)] as never, { at: GATE_AT.to(m.at.x, m.at.y, m.at.z), facing: m.facing + GATE_AT.out }), real = g as unknown as Game, at = new AtDoor(real, GATE_AT, GATE_MARKS, { id: 'm18 gate' }); sits(at.game, real, GATE_AT); const shown: (number | null)[] = []; gateIs('m18 gate', GATE_STANDS, { lit: new Lit(), one: null, shows: (f) => { shown.push(f); } }); folk(at.game);
    const r = await plays(g, 'door', async (n) => { const p = await at.tells(door)(cue(at.game, n)); return Object.create(p, { fight: { value: Object.create(p, { door: { value: GATE_AT }, at: { value: null } }) } }) as Playing; }, 120, 4); expect(r.is, JSON.stringify(GATE_AT.from(g.hero.pos))).toBe('done'); expect(shown[0]).toBe(null);
  }, 110_000);
});
