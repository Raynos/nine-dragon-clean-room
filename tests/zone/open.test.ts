import { Scene } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { GROUND } from './a-street';
import { groundAt } from '../../src/look/terrace/stair';
import { Haul } from '../../src/zone/haul';
import { CHASED, KINDER, SAID, Open, partsOf, type Base, type Part, type Zone } from '../../src/zone/open';
import camps from '../../src/zone/open/camps';
import { ALONE, inStreet, ROOM, Trouble, TROUBLE } from '../../src/zone/open/trouble';
import { trouble as lane } from '../../src/districts/dragon-gate/trouble';
import { jobs } from '../../src/districts/dragon-gate/work';
import { BRIDGE } from '../../src/zone/city/bridge';
import beatPart from '../../src/zone/parts/beat';
import jobsPart from '../../src/zone/parts/jobs';
import { street } from '../../src/zone/people';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

afterEach(() => { street.event = null; });

async function zone(parts?: readonly Part[], { level = 1, played = ALONE, ...more }: Partial<Base> & { level?: number; /** s of the city's time that he has behind him */ played?: number } = {}) {
  const visit = new Visit(new City(null), null); visit.city.clock.tick(played); Object.assign(visit.earner.person, { level, told: level }); const haul = new Haul(visit, visit.quests.book.get('m1')!), mmo = new Mmo(), r = await ring({ level: 1 }), went: string[] = []; let held = false; haul.free = true; haul.joins(r.fight);
  const game = { hero: r.hero, scene: new Scene(), light: {}, extras: new Set(), marks: { 'west/stall': { at: { x: 7, y: 0, z: 0 }, facing: 0 } }, hand: { isHeld: () => held } }, base = { place: 'stair-street', game, ground: GROUND, visit, fight: r.fight, input: null, clock: visit.city.clock, mmo, haul, soon() {}, menu() {}, window() {}, mission: (id: string) => went.push(id), missions: ['m1', 'm2'], goes() {}, ...more } as unknown as Base;
  const open = await Open.begin(base, parts); return { open, mmo, visit, haul, r, went, hold: (on: boolean) => { held = on; } };
}

/** (the heads for whoever is in trouble come from elsewhere) */
const heads = (): Promise<void> => new Promise((done) => setTimeout(done, 20));
describe('the open zone', () => {
  it('finds its parts by folder, and shows a new hero the camps with the levels they have', async () => {
    expect((await partsOf()).map((p) => p.id)).toEqual(expect.arrayContaining(['camps', 'stories'])); const { open, mmo, haul } = await zone(); open.tick(1 / 60);
    expect(haul.level).toBe(1); expect(mmo.marks.filter((m) => m.kind === 'camp').map((m) => m.level)).toEqual(GROUND.camps.filter((c) => !c.hard).map((c) => c.level)); expect(mmo.marks.some((m) => m.kind === 'elite'), 'the hard ones stay away yet').toBe(false);
    expect(mmo.tasks.length).toBe(1); expect(mmo.zone).toBe('Stair street');
  });
  it('knows where the loser of a fight gets up, and forgets it when he is beaten in the street the next time', async () => {
    let o!: Zone; const { open, r } = await zone([{ id: 'a', begin(z) { o = z; } }]), rises = { at: { ...r.hero.pos }, facing: 1 }; o.plays({ hands: 'all', tick: () => 'on', stop() {}, rises }); open.falls(); expect(open.rises).toBe(rises); open.falls(); expect(open.rises).toBeNull();
  });
  it('is kinder each time to whoever has lost in the same beat of a mission, and no longer in the next one', async () => {
    let o!: Zone, beat = 'pit'; const { open, r } = await zone([{ id: 'a', begin(z) { o = z; } }]), { fight } = r, plays = (): void => { o.plays({ hands: 'all', tick: () => (fight.fighter.down ? 'lost' : 'on'), stop() {}, get beat() { return beat; } }); open.tick(1 / 60); }, lies = (on: boolean): void => { Object.defineProperty(fight.fighter, 'down', { value: on, configurable: true }); }, worth: number[] = [];
    for (let i = 0; i < 5; i++) { plays(); worth.push(fight.kinder); lies(true); if (i % 2) open.falls(); else open.tick(1 / 60); lies(false); open.tick(1 / 60); expect(fight.kinder, 'and nowhere else').toBe(1); } expect(worth).toEqual([...KINDER, KINDER.at(-1)]);
    plays(); beat = 'rope'; open.tick(1 / 60); expect(fight.kinder).toBe(1); beat = 'pit'; open.tick(1 / 60); expect(fight.kinder).toBe(1);
  });
  it('shows the nearest offer, lets it be held, and plays what a part asks for until that is over', async () => {
    const done: string[] = []; let o!: Zone, left = 3; const { open, r, hold } = await zone([{ id: 'a', begin(z) { o = z; } }]), at = { ...r.hero.pos }, p: Playing = { hands: 'none', tick: () => (--left ? 'on' : 'done'), stop: () => { done.push('stop'); } };
    o.offers([{ id: 'far', at: { ...at, x: at.x + 1.5 }, word: 'Far', press() {} }, { id: 'near', at, word: 'Near', press: () => { o.plays(p, (how) => done.push(how)); } }]);
    const u = open.playing.use!()!; expect(u.word).toBe('Near'); u.press(); expect(open.playing).toBe(p); expect(o.calm).toBe(false); expect(o.plays(p)).toBe(false); for (let i = 0; i < 3; i++) open.tick(1 / 60); expect(done).toEqual(['stop', 'done']); expect(o.calm).toBe(true);
    o.offers([{ id: 'lift', at, word: 'Lift', hold: 0.5, press: () => done.push('lift') }]); expect(open.playing.use!()).toBe(null); expect(open.playing.prompt).toMatchObject({ text: 'Lift', far: 0 }); hold(true); for (let i = 0; i < 60; i++) open.tick(1 / 60); expect(done.filter((x) => x === 'lift').length).toBe(1);
  });
  it('lets a fight that is played have its own buttons, and nobody else\'s', async () => {
    const all: Record<string, Zone> = {}, did: string[] = []; const { open, r, hold } = await zone(['a', 'b'].map((id) => ({ id, begin(z) { all[id] = z; } }))), at = r.hero.pos, p = (): Playing => ({ hands: 'all', duel: true, tick: () => 'on', stop() {} });
    all.b!.offers([{ id: 'other', at, word: 'Other', always: true, press() {} }]); all.a!.plays(p(), undefined, 'offers'); all.a!.offers([{ id: 'plain', at, word: 'Plain', press() {} }]); expect(open.playing.use!()).toBeNull();
    all.a!.offers([{ id: 'lamp', at, reach: 99, word: 'Lamp', always: true, press: () => did.push('lamp') }]); open.playing.use!()!.press(); all.a!.offers([{ id: 'window', at, word: 'Window', hold: 0.5, always: true, press: () => did.push('window') }]); expect(open.playing.prompt).toMatchObject({ text: 'Window' }); hold(true); for (let i = 0; i < 60; i++) open.tick(1 / 60); expect(did).toEqual(['lamp', 'window']); open.falls();
    all.a!.plays(p()); expect(open.playing.use).toBeUndefined();
  });
  it('puts what he is in the middle of before all else, and lets no mission offer to begin beside it', async () => {
    let o!: Zone; const { open, r } = await zone([{ id: 'a', begin(z) { o = z; } }]), p = { ...r.hero.pos }, word = () => open.playing.use!()?.word, begin = { id: 'm', at: p, word: 'Begin', waits: 6, press() {} }, step = { id: 's', at: { ...p, x: p.x + 1.5 }, word: 'Step', first: true, press() {} };
    o.offers([begin, step]); expect(word()).toBe('Step'); o.offers([step, begin]); expect(word()).toBe('Step'); o.offers([begin]); expect(word()).toBe('Begin');
    o.middle({ ...p, x: p.x + 5 }); expect(word()).toBeUndefined(); o.middle({ ...p, x: p.x + 7 }); expect(word()).toBe('Begin'); o.middle(null); expect(word()).toBe('Begin');
  });
  it('has nobody in trouble for whoever is far under that street or over it, and nobody waits for one who has gone', async () => {
    for (const [y, is] of [[250, true], [244, true], [65, false], [450, false]] as const) expect(inStreet(BRIDGE, { x: -100, y, z: 142 }), `${y}`).toBe(is);
    let t!: Trouble; const { open, mmo, r } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, BRIDGE)) }], { level: 2 }); Object.defineProperty(r.fight, 'fighting', { value: false }); r.fight.seesAt = () => false; const run = (s: number, till: () => boolean): void => { for (let i = 0; i < s * 60 && !till(); i++) open.tick(1 / 60); };
    Object.assign(r.hero.pos, { x: -112, y: 65, z: 142 }); run(90, () => !!t.now); expect(t.now, 'in the street under it').toBeNull();
    r.hero.pos.y = 250; run(60, () => !!t.now); expect(t.now?.what).toBe('two'); expect(mmo.marks).toHaveLength(1); r.hero.pos.y = 65; run(5, () => t.now?.what === 'over'); expect(t.now?.what, 'he went down').toBe('over'); expect(mmo.marks).toHaveLength(0);
  });
  it('has somebody in trouble in a quiet minute: two who fall upon one, then a thief, and each pays once', async () => {
    let t!: Trouble; const { open, mmo, r, visit } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, GROUND.trouble!)) }], { level: 2 }), xp = () => visit.earner.person.xp; r.fight.seesAt = () => false; r.hero.pos.y = 0; const all = (): object => (t as unknown as { made: object }).made, run = (s: number, till: () => boolean): void => { for (let i = 0; i < s * 60 && !till(); i++) open.tick(1 / 60); };
    run(TROUBLE.first - 1, () => !!t.now); expect(t.now).toBe(null); expect(all(), 'nobody is made before he is needed').toEqual({}); await heads(); run(3, () => !!t.now); expect(t.now!.what).toBe('two'); expect(mmo.tasks[0].name).toBe('Two against one'); let was = xp(); r.fight.dens.cleared = () => true; open.tick(1 / 60); expect(xp()).toBeGreaterThan(was); expect(mmo.marks).toEqual([]);
    run(TROUBLE.pause + 30, () => t.now?.what === 'thief'); Object.assign(r.hero.pos, { y: groundAt(24), z: 24 }); run(5, () => t.now?.what === 'thief'); expect(t.now?.what).toBe('thief'); was = xp(); run(12, () => !!open.playing.use!()); const u = open.playing.use!()!; expect(u.word).toBe('Stop him'); u.press(); expect(xp()).toBeGreaterThan(was); expect(open.playing.use!()).toBe(null);
  });
  it('gives a new player one goal at a time: nobody is in trouble for three minutes, or until he has begun the main story', async () => {
    const first = async (begun: number): Promise<number> => { let t!: Trouble; const { open, r, visit } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, lane)) }], { played: 0 }); r.fight.seesAt = () => false; Object.assign(r.hero.pos, { x: -10, y: 250, z: 120 }); let s = 0; for (; s < 400 && !t.now; s += 1 / 60) { if (s >= begun) visit.file.mine.get(beatPart).at.a = 'b'; open.tick(1 / 60); } open.end(); return s; };
    const alone = await first(Infinity); expect(alone).toBeGreaterThan(ALONE); expect(alone, 'whoever leaves the story alone meets them too').toBeLessThan(ALONE + 60); const begun = await first(30); expect(begun).toBeGreaterThan(30); expect(begun).toBeLessThan(90);
  });
  it('sends the pickpocket at once to whoever has the contract for him, in his first minute too', async () => {
    let t!: Trouble; const { open, r, visit } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, lane)) }], { played: 0, place: 'dragon-gate', ground: { ...GROUND, id: 'dragon-gate', jobs } }); r.fight.seesAt = () => false; Object.assign(r.hero.pos, { x: -10, y: 250, z: 120 });
    for (let i = 0; i < 20 * 60; i++) open.tick(1 / 60); expect(t.now).toBe(null); visit.file.hero.get(jobsPart).on['dragon-gate'] = { id: 'dragon-gate.pickpocket', have: 0 };
    let s = 0; for (; s < 60 && !t.now; s += 1 / 60) open.tick(1 / 60); expect(t.now?.what).toBe('thief'); expect(s).toBeLessThan(TROUBLE.sent + TROUBLE.waits + 2); open.end();
  });
  it('knows a street that runs another way, as the bridge to the west, and begins nothing for somebody far from it', async () => {
    let t!: Trouble; const { open, mmo, r } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, BRIDGE)) }], { level: 2 }), run = (s: number): void => { for (let i = 0; i < s * 60 && !t.now; i++) open.tick(1 / 60); }; Object.defineProperty(r.fight, 'fighting', { value: false });
    Object.assign(r.hero.pos, { x: 0, y: 250, z: 100 }); run(40); expect(t.now).toBe(null); Object.assign(r.hero.pos, { x: -44, y: 250, z: 141 }); run(1); await heads(); run(3); expect(t.now!.what).toBe('two');
    const { x, y, z } = mmo.marks[0].at; expect([x, y, z].map(Math.round)).toEqual([-100, 250, 142]); const { box, foes } = (r.fight.dens as unknown as { live: Map<string, { den: { box: { min: { x: number; z: number }; max: { x: number; z: number } }; foes: { at: { x: number; z: number } }[] } }> }).live.get('stair-street.trouble.0')!.den; for (const f of foes) { expect(f.at.x).toBeGreaterThan(box.min.x); expect(f.at.x).toBeLessThan(box.max.x); expect(Math.abs(f.at.z - 141.6)).toBeLessThan(2); } expect(box.max.x - box.min.x).toBeCloseTo(10, 0);
  });
  it('sends only a pickpocket over the square that is his home', async () => {
    let t!: Trouble; const { open, r } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, lane)) }]); r.fight.seesAt = () => false; Object.assign(r.hero.pos, { x: -10, y: 250, z: 120 }); for (let i = 0; i < 40 * 60 && !t.now; i++) open.tick(1 / 60);
    expect(t.now!.what).toBe('thief'); const { pos } = (t as unknown as { thief: { pos: { x: number; z: number } } }).thief; for (let i = 0; i < 20 * 60; i++) { open.tick(1 / 60); expect(pos.x).toBeGreaterThan(-11.9); expect(pos.x).toBeLessThan(-10.7); expect(pos.z).toBeGreaterThan(99); expect(pos.z).toBeLessThan(147.5); }
  });
  it('lets the thief come although he stands at the end of the lane and looks down it', async () => {
    for (const z of [101.5, 145, 111]) { let t!: Trouble; const { open, r } = await zone([{ id: 'trouble', begin: (o) => (t = new Trouble(o, lane)) }]); r.fight.seesAt = () => true; Object.assign(r.hero.pos, { x: -10, y: 250, z }); let s = 0; for (; s < 60 && !t.now; s += 1 / 60) open.tick(1 / 60); expect(t.now?.what, `from ${z}`).toBe('thief'); expect(s).toBeLessThan(TROUBLE.first + 22); const { pos } = (t as unknown as { thief: { pos: { z: number } } }).thief; expect(Math.abs(pos.z - z)).toBeGreaterThan(15); open.end(); }
  });
  it('has room for the two while every camp stands, and none beside a man who fights', () => {
    const men = GROUND.camps.flatMap((c) => c.bands.flat()).map((f) => f.at); for (const z of GROUND.trouble!.spots) expect(Math.min(...men.map((m) => Math.hypot(m.x, m.y - groundAt(z), m.z - z))) > ROOM, `z ${z}`).toBe(true);
  });
  it('leaves nothing of a district behind that was still beginning when he left', async () => {
    const said: string[] = []; let goesOn!: () => void; const slow = new Promise<void>((yes) => { goesOn = yes; }), places = ['hall'], hall = { id: 'hall' } as unknown as Base['ground'], breath = (): Promise<void> => new Promise((yes) => setTimeout(yes, 5));
    const { open } = await zone([{ id: 'first', places, begin: () => ({ end: () => { said.push('first ends'); } }) }, { id: 'slow', places, async begin() { await slow; said.push('slow begins'); return { end: () => { said.push('slow ends'); } }; } }, { id: 'next', places, begin() { said.push('next begins'); } }]);
    open.enters(hall); open.tick(1 / 60); await breath(); open.end(); expect(said).toEqual(['first ends']); goesOn(); await breath(); expect(said).toEqual(['first ends', 'slow begins', 'slow ends']);
  });
  it('says the same at everything he could use, and nothing at what is there in a fight or wants to be silent', async () => {
    let press = 0; const at = { x: 0, y: 0, z: 0, ...GROUND.missions }, all = (more: object) => zone([{ id: 'one', begin: (o) => { o.offers([{ id: 'x', at, word: 'Open', press: () => { press++; }, ...more }]); } }]), use = async (more: object) => { const { open, r } = await all(more); Object.defineProperty(r.fight, 'fighting', { value: true }); Object.assign(r.hero.pos, at); return open.playing.use!(); };
    for (const more of [{}, { hold: 1.2 }, { shut: 'Something else' }]) { const u = (await use(more))!; expect([u.word, u.mute]).toEqual([CHASED, true]); u.press(); } expect(press).toBe(0);
    const { open, r } = await all({}); Object.defineProperty(r.fight, 'fighting', { value: true, configurable: true }); Object.assign(r.hero.pos, at); const from = r.fight.time; let t = from; Object.defineProperty(r.fight, 'time', { get: () => t }); expect(open.playing.use!()!.word).toBe(CHASED); t = from + SAID + .1; expect(open.playing.use!(), 'once, not for the whole fight').toBe(null);
    Object.defineProperty(r.fight, 'fighting', { value: false, configurable: true }); expect(open.playing.use!()!.word).toBe('Open'); Object.defineProperty(r.fight, 'fighting', { value: true, configurable: true }); expect(open.playing.use!()!.word, 'and in the next one again').toBe(CHASED);
    expect(await use({ shut: false })).toBe(null); expect(await use({ by: 'grapple' })).toBe(null); expect((await use({ always: true }))!.word).toBe('Open');
  });
  it('runs a district of the city for as long as he is in it, and not before a fight is over', async () => {
    const log: string[] = [], { open, mmo, r, visit } = await zone([{ id: 'a', begin: (o) => { log.push(`+${o.place}`); expect(!!o.inside).toBe(o.place !== 'city'); o.marks([{ id: `a ${o.place}`, kind: 'shop', at: o.game.marks.stall?.at ?? { x: 0, y: 0, z: 0 } }]); return { end: () => { log.push(`-${o.place}`); } }; } }, camps, { id: 'b', places: ['city'], begin: (o) => { log.push(`b ${o.place}`); } }],
      { place: 'city', ground: { ...GROUND, id: 'city', camps: [], rares: [], jobs: [] } }); const west = { ...GROUND, id: 'west' }, steps = async (): Promise<void> => { for (let i = 0; i < 5; i++) { open.tick(1 / 60); await new Promise((ok) => setTimeout(ok)); } };
    await steps(); expect(log).toEqual(['+city', 'b city']); Object.defineProperty(r.fight, 'fighting', { value: true, configurable: true }); open.enters(west); await steps(); expect(log.length, 'in a fight').toBe(2);
    Object.defineProperty(r.fight, 'fighting', { value: false, configurable: true }); await steps(); open.enters(west); await steps(); expect(log.slice(2)).toEqual(['+west']); expect(mmo.marks.filter((m) => m.kind === 'camp').length).toBe(3); expect(mmo.marks.find((m) => m.id === 'a west')!.at.x, 'its own mark').toBe(7); expect(r.fight.dens.has('stair-street.dice')).toBe(true);
    const n = visit.before.length; open.enters(null); await steps(); expect(log.slice(3)).toEqual(['-west']); expect(mmo.marks.map((m) => m.id)).toEqual(['a city']); expect(r.fight.dens.has('stair-street.dice')).toBe(false); expect(visit.before.length).toBeLessThan(n); open.enters(west); await steps(); expect(visit.before.length).toBe(n); expect(r.fight.dens.has('stair-street.dice')).toBe(true);
  });
  it('knows whether he walks into a district or is set down in it', async () => {
    const feet: unknown[] = [], { open, r } = await zone([{ id: 'a', begin: (o) => { if (o.inside) feet.push([o.place, !!o.foot]); } }], { place: 'city', ground: { ...GROUND, id: 'city', camps: [], rares: [], jobs: [] } });
    const steps = async (n: number): Promise<void> => { for (let i = 0; i < n; i++) { r.hero.pos.x += 0.05; open.tick(1 / 60); if (i < 5 || i > n - 5) await new Promise((ok) => setTimeout(ok)); } };
    open.enters({ ...GROUND, id: 'west' }); await steps(120); open.enters({ ...GROUND, id: 'east' }); await steps(120); r.hero.pos.x += 80; open.enters({ ...GROUND, id: 'south' }); await steps(5); expect(feet).toEqual([['west', false], ['east', true], ['south', false]]);
  });
  it('goes on without a part that breaks', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); let ticks = 0;
    const { open, mmo } = await zone([{ id: 'bad', begin(o) { o.marks([{ id: 'x', kind: 'shop', at: { x: 0, y: 0, z: 0 } }]); return { tick() { throw new Error('no'); } }; } }, { id: 'worse', begin() { throw new Error('no'); } }, { id: 'good', begin: () => ({ tick() { ticks++; } }) }]);
    open.tick(1 / 60); open.tick(1 / 60); expect(ticks).toBe(2); expect(mmo.marks).toEqual([]); expect(warn).toHaveBeenCalledTimes(2); warn.mockRestore();
  });
});
