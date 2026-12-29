import { zone as lanterns } from '../../src/districts/lantern-terrace/zone';
import { zone as shutters } from '../../src/districts/shutter-street/zone';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OWN } from '../../src/foes/kinds';
import { quits } from '../../src/foes/mind';
import type { Vec } from '../../src/core/hook';
import type { Den, DenFoe } from '../../src/foes/dens';
import type { Foe } from '../../src/foes/foe';
import { Mmo, type Note } from '../../src/mmo/state';
import { zoneNow as redDoor } from '../../src/districts/red-door/zone';
import { GROUND } from './a-street';
import { eliteOf, Grounds, QUIET, workOf, type Ground, type Job } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import { OVER, STORY } from '../../src/zone/reach';
import { board } from '../../src/zone/haul-board';
import type { Shelf } from '../../src/zone/saves';
import jobsPart from '../../src/zone/parts/jobs';
import { City, Visit } from '../../src/zone/visit';
import { PURSE } from '../../src/zone/parts/person';
import { priceOf } from '../../src/life/meal';
import { CLOTHS } from '../../src/zone/shops/clothes';
import { board as BILLS, jobs as SQUARE } from '../../src/districts/dragon-gate/work';
import { CARDS } from '../../src/zone/city/district';
import { ORDINARY } from '../../src/combat/bot';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const man = (x: number, z: number) => ({ kind: 'cleaver_boy' as const, own: OWN.baton, at: { x, y: 0, z } });
const OPEN = CARDS.find((c) => c.open)!.id;
/** the level he comes to that street with */
const haulLevel = 3;
/** a camp of two in front of him, a rare behind him, and two contracts */
const at = (p: { x: number; y: number; z: number }): Ground => ({
  id: 'g', name: 'Somewhere', levels: [3, 4],
  camps: [{ id: 'g.camp', name: 'Camp', level: 3, respawn: 20, mark: { ...p, z: p.z - 9 }, box: { min: { x: p.x - 3, y: p.y - 1, z: p.z - 11 }, max: { x: p.x + 3, y: p.y + 2, z: p.z - 7 } }, bands: [OWN.baton, OWN.cleaver].map((own) => [man(p.x, p.z - 9), man(p.x + 1.5, p.z - 9)].map((f) => ({ ...f, own, at: { ...f.at, y: p.y } }))) }],
  rares: [{ id: 'g-rare', name: 'Rare', from: 0, to: 24, days: 10, at: ['a'], level: 4, foe: { kind: 'cleaver_boy', variant: 'night_porter' }, spots: { a: { ...p, z: p.z + 9.5 } } }],
  jobs: [{ id: 'g.two', name: 'Two', text: 'Beat two', of: 2, counts: (f) => f.den === 'g.camp', at: p }, { id: 'g.rest', name: 'More', text: 'Beat nine', of: 9, counts: () => true, at: p }],
});
async function open(s = shelf(), like: Partial<Ground> = {}) {
  const visit = new Visit(new City(s), s), haul = new Haul(visit, visit.quests.book.get('m3')!), mmo = new Mmo(), notes: Note[] = [], r = await ring({ level: 3 }), writes = board(haul, mmo); mmo.on((n) => notes.push(n));
  const g = new Grounds({ ...at({ ...r.hero.pos }), ...like }, r.fight, visit, haul, mmo); haul.joins(r.fight);
  const run = (secs: number) => r.run(secs, () => { r.fighter.hp = r.fighter.maxHp; haul.tick(1 / 60); visit.city.tick(1 / 60); g.tick(1 / 60); writes(); return false; }), camp = (): readonly Foe[] => r.fight.dens.of('g.camp');
  const falls = (f: Foe): void => { f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); };
  return { s, visit, haul, mmo, notes, r, g, run, camp, falls };
}

function accept(g: Grounds, id: string): void {
  expect(g.job, 'the last job did not enrol him in another').toBeNull();
  expect(g.choices().map(c => c.job.id)).toContain(id);
  expect(g.take(id)).toBe(true);
}

describe('the street once its mission is over', () => {
  it('pays for a camp and a contract, keeps the camp empty, and fills it again behind his back', async () => {
    const { g, visit, mmo, notes, r, run, camp, falls, haul } = await open(); run(0.5);
    expect(visit.file.hero.get(jobsPart).on).toEqual({}); expect(notes.some(n => n.type === 'task')).toBe(false);
    accept(g, 'g.two'); run(0.3);
    expect(camp().length).toBe(2); expect(mmo.zone).toBe('Somewhere'); expect(mmo.tasks[0]).toMatchObject({ name: 'Two', lines: [{ have: 0, of: 2 }, { text: '2 men, level 3' }] }); expect(mmo.marks.map((m) => m.kind)).toEqual(['camp', 'rare']);
    const had = visit.earner.total; for (const f of [...camp()]) falls(f); run(1.5);
    expect(notes.filter(n => n.type === 'task').map(n => n.what)).toEqual(['new', 'done']);
    accept(g, 'g.rest');
    expect(notes.filter((n) => n.type === 'task').map((n) => [n.name, n.what])).toEqual([['Two', 'new'], ['Two', 'done'], ['More', 'new']]); expect(notes.some((n) => n.type === 'xp' && n.from === 'Contract: Two')).toBe(true);
    expect(visit.earner.total - had).toBeGreaterThan(2 * 20); expect(haul.free).toBe(true); expect(mmo.marks[0].back).toBeGreaterThan(15);
    r.look.yaw = 0; run(25); expect(camp().length, 'he looks at the place').toBe(0); expect(mmo.tasks[0].lines[1].text, 'and is told so').toBe('They wait until you move on'); expect(mmo.marks.some((m) => m.id === 'g.camp')).toBe(false);
    r.look.yaw = Math.PI; run(1); expect(camp().map((f) => f.kind.id), 'behind his back, and others').toEqual(['cleaver', 'cleaver']); expect(mmo.marks[0].back).toBeUndefined();
  });
  it('pays in a dungeon for whichever gang he beats first, though the contract he has is on another one', async () => {
    const like = (p: { x: number; y: number; z: number }): Ground => { const g = at(p), [c] = g.camps; return { ...g, closed: true, rares: [], camps: [{ ...c!, id: 'g.first', mark: { ...p, z: p.z + 60 }, box: { min: { x: p.x - 3, y: p.y - 1, z: p.z + 58 }, max: { x: p.x + 3, y: p.y + 2, z: p.z + 62 } } }, c!], jobs: ['first', 'camp'].map((id) => ({ id: `g.${id}-job`, name: id, text: '', of: 2, counts: (f) => f.den === `g.${id}`, at: p })) }; };
    const r = await ring({ level: 3 }), { g, visit, run, camp, falls } = await open(shelf(), like({ ...r.hero.pos })); run(0.5); accept(g, 'g.first-job'); const save = () => visit.file.hero.get(jobsPart);
    expect(save().on.g?.id).toBe('g.first-job'); const [one, two] = [...camp()]; falls(one!); run(0.5); expect(save().paid).toEqual({}); expect(save().bands['g.camp-job.ahead']).toBe(1);
    falls(two!); run(0.5); expect(Object.keys(save().paid), 'paid at once').toEqual(['g.camp-job']); expect(save().bands['g.camp-job.ahead']).toBeUndefined(); expect(save().on.g?.id, 'and he keeps the one he has').toBe('g.first-job');
  });
  it('does not wait for a man who gave up and still stands there: he goes once nobody looks, and the next ones come when it says so', async () => {
    const { visit, r, run, camp, falls } = await open(); r.look.yaw = 0; run(0.5); const [one, two] = [...camp()]; falls(one); quits(two); run(0.5); expect(camp().map((f) => f.yielded), 'he sees him').toEqual([true]);
    run(4); expect(camp(), 'still in the picture').toEqual([two]); r.look.yaw = Math.PI; run(1); expect(camp(), 'he is gone').toEqual([]); run(16); expect(camp().map((f) => [f.kind.id, f.yielded])).toEqual([['cleaver', false], ['cleaver', false]]);
  });
  it('does not promise two seconds and then let him wait: from far away the hurried ones stand there, although one of the last gang gave up', async () => {
    const { visit, r, run, camp, falls } = await open(shelf(), { rares: [] }); run(0.5); const [one, two] = [...camp()]; falls(one); quits(two); run(0.5); expect(visit.city.campBack('g.camp', 20)).toBeGreaterThan(15);
    r.look.yaw = Math.PI; r.hero.pos.z += 27; visit.city.hurry('g.camp', 1, 20); run(3); expect(visit.city.campBack('g.camp', 20)).toBe(0); expect(r.fight.dens.of('g.camp').some((f) => f.yielded)).toBe(false);
  });
  it('in a dungeon keeps each gang to its own part, and brings nobody back while he is down there', async () => {
    const box = (z: number) => ({ min: { x: -4, y: 49, z: z - 9 }, max: { x: 4, y: 52, z: z + 9 } }), gang = (id: string, z: number) => ({ id, name: id, level: 3, respawn: 20, mark: { x: 0, y: 50, z }, box: box(z), bands: [[{ ...man(0, z), at: { x: 0, y: 50, z } }]] });
    const { g, mmo, r, run, falls, notes } = await open(shelf(), { closed: true, fixed: true, rares: [], camps: [gang('g.camp', -3), gang('g.next', 8)], jobs: [{ id: 'g.one', name: 'One', text: 'Beat him', of: 1, counts: (f) => f.den === 'g.camp', at: { x: 0, y: 50, z: -3 } }] });
    accept(g, 'g.one'); r.hero.pos.x += 9; run(1); r.hero.pos.x -= 9; run(1); const one = (id: string): Foe => r.fight.dens.of(id)[0]!, first = one('g.camp').awake ? 'g.camp' : 'g.next', other = first === 'g.camp' ? 'g.next' : 'g.camp'; expect([one(first).awake, one(other).awake]).toEqual([true, false]);
    falls(one(first)); run(1); expect(one(other).awake, 'then he is next').toBe(true); falls(one(other)); run(40); expect([...r.fight.dens.of('g.camp'), ...r.fight.dens.of('g.next')]).toEqual([]); expect(notes.filter((n) => n.type === 'task').map((n) => n.what)).toEqual(['new', 'done']); expect(mmo.tasks[0]?.lines[0]).toMatchObject({ text: 'No work just now' });
  });
  it('in a dungeon offers the contracts in the order of the way, whatever he has done elsewhere, also while the first gang only waits for him', async () => {
    const gang = (id: string, z: number) => ({ id, name: id, level: 3, respawn: 1800, mark: { x: 0, y: 50, z }, box: { min: { x: -4, y: 49, z: z - 2 }, max: { x: 4, y: 52, z: z + 2 } }, bands: [[{ ...man(0, z), at: { x: 0, y: 50, z } }]] }), job = (id: string, den: string, z: number): Job => ({ id, name: id, text: 'Beat him', of: 1, counts: (f) => f.den === den, at: { x: 0, y: 50, z } });
    const s = shelf(), before = await open(s); before.visit.file.hero.get(jobsPart).done = 5; before.visit.keep();
    const down = { closed: true as const, fixed: true as const, rares: [], camps: [gang('g.camp', -3), gang('g.next', 8)], jobs: [job('g.one', 'g.camp', -3), job('g.two', 'g.next', 8)] };
    const waits = await open(s, down); waits.r.fight.dens.rests.add('g.camp'); waits.run(0.5); expect(waits.g.choices()[0]?.job.id).toBe('g.one'); accept(waits.g, 'g.one'); waits.run(0.3); expect(waits.mmo.tasks[0]?.id, 'it only waits').toBe('g.one');
    const beaten = await open(s, down); beaten.visit.city.beat('g.camp'); beaten.run(0.5); expect(beaten.g.choices()[0]?.job.id).toBe('g.two'); accept(beaten.g, 'g.two'); beaten.run(0.3); expect(beaten.mmo.tasks[0]?.id, 'it lies').toBe('g.two');
  });
  it('knows on the next visit which camp is empty, how far the contract is, and that the rare is taken', async () => {
    const one = await open(); one.run(0.5); accept(one.g, 'g.two'); one.falls(one.camp()[0]); for (const f of [...one.r.fight.foes]) if (f.rare) one.falls(f); one.run(0.2); one.visit.keep();
    expect(one.visit.won.rares).toEqual(['g-rare']); const two = await open(one.s); two.run(0.5);
    expect(two.camp().length).toBe(1); expect(two.mmo.tasks[0]).toMatchObject({ name: 'Two', lines: [{ have: 1, of: 2 }, { text: '2 men, level 3' }] }); expect(two.r.fight.foes.some((f) => f.rare)).toBe(false); expect(two.mmo.marks.map((m) => m.kind)).toEqual(['camp']);
  });
  it('brings a contract far above him without its large sign, with the level in red, and the sign once he is near enough', async () => {
    const { g, mmo, notes, run, haul, visit } = await open(shelf(), { fixed: true, camps: at({ x: 0, y: 0, z: 0 }).camps.map((c) => ({ ...c, level: haulLevel + 4 })) }), news = (): string[] => notes.flatMap((n) => (n.type === 'task' && n.what === 'new' ? [n.name] : [])); accept(g, 'g.two'); run(0.5);
    expect(haul.level).toBe(haulLevel); expect(news()).toEqual([]); expect(mmo.tasks[0]).toMatchObject({ name: 'Two', lines: [{ of: 2 }, { text: `2 men, level ${haulLevel + 4}`, above: true }] });
    visit.earner.person.level++; run(0.5); expect(haul.level).toBe(haulLevel + 1); expect(news()).toEqual(['Two']); expect(mmo.tasks[0]!.lines[1]!.above).toBeUndefined(); run(1); expect(news(), 'once').toEqual(['Two']);
  });
  it('leads through a chain link by link, each once, tells where the next one waits, and pays the thing at its end', async () => {
    const s = shelf(), here = (id: string) => ({ id, name: `Place ${id}` }), link = (id: string, chain: NonNullable<Job['chain']>): Job => ({ id, name: id, text: 'Beat one', of: 1, counts: (f) => f.den === 'g.camp', at: { x: 0, y: 0, z: 0 }, chain });
    const one = link('one', { through: [OPEN], next: 'two', says: 'It goes on at the other place' }), two = link('two', { after: 'one', reward: 'pipe-jian' }), plain: Job = { ...link('plain', {}), chain: undefined };
    const early = await open(s, { ...here('b'), jobs: [two, plain] }); expect(early.g.take('two')).toBe(false); accept(early.g, 'plain'); early.run(0.5); expect(early.mmo.tasks[0]!.name, 'nobody offers the second first').toBe('plain'); early.g.end(); delete early.visit.file.hero.get(jobsPart).on.b; early.visit.keep();
    const a = await open(s, { ...here('a'), jobs: [one, plain] }); accept(a.g, 'one'); a.run(0.5); expect(a.mmo.tasks[0]!.name).toBe('one'); a.falls(a.camp()[0]!); a.run(0.5); expect(a.mmo.tasks.map((t) => [t.name, t.lines[0]!.text])).toContainEqual(['one', 'It goes on at the other place']);
    a.run(1); const now = a.visit.file.hero.get(jobsPart); expect(now.on.a?.id, 'once').not.toBe('one'); a.g.end(); a.visit.keep();
    const b = await open(s, { ...here('b'), jobs: [plain, two] }); b.visit.file.hero.get(jobsPart).done = 1; accept(b.g, 'two'); b.run(0.5); expect(b.mmo.tasks[0]!.name).toBe('two'); expect(b.visit.gear.rewards).not.toContain('pipe-jian'); b.falls(b.camp()[0]!); b.run(0.5); expect(b.visit.gear.rewards).toContain('pipe-jian');
    b.g.end(); b.visit.keep(); const locked = await open(shelf(), { ...here('a'), jobs: [link('one', { through: ['nowhere'] }), plain] }); expect(locked.g.take('one')).toBe(false); accept(locked.g, 'plain'); locked.run(0.5); expect(locked.mmo.tasks[0]!.name, 'it would lead to a locked door').toBe('plain'); const again = await open(s, { ...here('a'), jobs: [one, plain] }); expect(again.g.take('one')).toBe(false); accept(again.g, 'plain'); again.run(0.5); expect(again.mmo.tasks.map((t) => t.name)).not.toContain('one');
  });
  it('lets him decide between two who want the same thing: whoever gets it pays, and the other one asks no more', async () => {
    const s = shelf(), job = (id: string, chain: NonNullable<Job['chain']>): Job => ({ id, name: id, text: 'Beat one', of: 1, counts: (f) => f.den === 'g.camp', at: { x: 0, y: 0, z: 0 }, chain }), plain: Job = { ...job('plain', {}), chain: undefined };
    const it1 = await open(s, { id: 'a', jobs: [job('coil', { next: ['here', 'there'], says: 'Two want it' }), plain] }), save = it1.visit.file.hero.get(jobsPart); accept(it1.g, 'coil'); it1.run(0.5); it1.falls(it1.camp()[0]!); it1.run(0.5); expect(it1.mmo.tasks.some((t) => t.lines[0]!.text === 'Two want it')).toBe(true);
    save.on.b = { id: 'here', have: 0 }; it1.run(0.5); expect(it1.mmo.tasks.some((t) => t.lines[0]!.text === 'Two want it'), 'he has taken one').toBe(false); delete save.on.b; it1.g.end(); it1.visit.keep();
    const here = job('here', { after: 'coil', or: ['there'], reward: 'pipe-jian' }), there = job('there', { after: 'coil', or: ['here'], reward: 'soft-shoes' });
    const b = await open(s, { id: 'b', jobs: [here] }); accept(b.g, 'here'); b.run(0.5); expect(b.mmo.tasks[0]!.name).toBe('here'); b.falls(b.camp()[0]!); b.run(0.5); expect(b.visit.gear.rewards).toContain('pipe-jian'); b.g.end(); b.visit.keep();
    const c = await open(s, { id: 'c', jobs: [there, plain] }); expect(c.g.take('there')).toBe(false); accept(c.g, 'plain'); c.run(0.5); expect(c.mmo.tasks.map((t) => t.name)).not.toContain('there'); expect(c.visit.gear.rewards).not.toContain('soft-shoes');
  });
  it('gives a rare that stands beyond the city\'s own ways a floor of its own, and books it as taken when it gives up', async () => {
    const p = { x: 0, y: 50, z: 0 }, roof = { min: { x: -6, y: 49, z: 4 }, max: { x: 6, y: 53, z: 14 } }, { r, run, visit } = await open(shelf(), { rares: at(p).rares.map((x) => ({ ...x, roof })) }); run(0.5); const rare = r.fight.foes.find((f) => f.rare)!;
    expect((r.fight.dens as unknown as { live: Map<string, { den: Den }> }).live.get(rare.den)!.den.nav).toBeTruthy(); expect(rare.alive).toBe(true); rare.hit({ amount: 5, poise: 0, knock: 0, heavy: false, dx: 0, dz: -1 } as never); quits(rare); run(0.2); expect(visit.won.rares).toEqual(['g-rare']);
  });
  it('leaves a gang away that has no floor to stand on, and says so once', async () => {
    const { r, run, camp, mmo, visit } = await open(), warn = console.warn, said: string[] = []; console.warn = (x: string) => { said.push(x); };
    try { run(0.5); r.fight.seesAt = () => false; for (let i = 0; i < 6; i++) { for (const f of [...camp()]) (f as unknown as { die(c: string): void }).die('lost'); run(1); } } finally { console.warn = warn; }
    expect(said.filter((x) => x.includes('g.camp')).length).toBe(1); run(3); expect(camp().length).toBe(0); expect(mmo.marks.some((m) => m.id === 'g.camp')).toBe(false); expect(visit.won.camps).toEqual([]);
  });
  it('lets something fall for certain the first time that he beats the strong one of a gang, and not every time', async () => {
    const { r, haul, run, visit } = await open(); run(0.5); let prizes = 0; haul.prize = () => { prizes++; }; const kill = (den: string, rank: string): void => { r.fight.emit({ type: 'kill', foe: { den, rank, place: -1, level: 3, pos: { ...r.hero.pos }, kind: { name: 'x', family: 'gang' } } as never, cause: 'hero', credited: true, xp: 0 }); };
    kill('g.camp', 'common'); expect(prizes).toBe(0); kill('g.camp', 'elite'); expect(prizes).toBe(1); kill('g.camp', 'elite'); expect(prizes).toBe(1); kill('g.other', 'elite'); expect(prizes).toBe(2); expect(visit.file.hero.get(jobsPart).bands['g.camp.strong']).toBe(1);
  });
  it.each([1, 4, 11])('sends the leader with the first gang at level %i, if his contract is on him alone', async (level) => {
    // (three bands, he is in the last: from level 4 on one had to beat two gangs and wait twice before he came)
    for (const [asks, comes] of [['elite', true], ['common', false]] as const) {
      const one = await open(shelf(), { ...(() => { const g = at({ x: 0, y: 50, z: 0 }), c = g.camps[0]!, [a, b] = c.bands as [typeof c.bands[0], typeof c.bands[0]]; return { camps: [{ ...c, level, bands: [a, b, [{ ...b[0]!, own: { ...OWN.cleaver!, elite: true } }, b[1]!]] }], rares: [], jobs: [{ id: 'g.led', name: 'Led', text: 'Beat', of: 1, counts: (f: Foe) => f.den === 'g.camp' && f.rank === asks, at: c.mark }] }; })() } as never);
      Object.assign(one.visit.earner.person, { level, told: level }); Object.assign(one.haul, { shown: level }); one.visit.file.hero.get(jobsPart).on.g = { id: 'g.led', have: 0 }; one.g.tick(1); /* (he comes from afar: nobody stands there yet) */ one.run(0.5); const men = one.camp(); expect(men.length).toBeGreaterThan(0); expect(men.some((f) => f.rank === 'elite'), asks).toBe(comes); one.g.end();
    }
  });
  it('takes nothing on in a place of peace, and keeps what he has elsewhere', async () => {
    const one = await open(); one.run(0.5); accept(one.g, 'g.two'); one.falls(one.camp()[0]); one.run(0.1); one.visit.keep(); const visit = new Visit(new City(one.s), one.s), r = await ring({ level: 3 }), mmo = new Mmo(), notes: Note[] = []; mmo.on((n) => notes.push(n));
    const g = new Grounds({ id: 'peace', name: 'Peace', levels: [1, 1], camps: [], rares: [], jobs: [] }, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo); for (let i = 0; i < 60; i++) g.tick(1 / 60);
    expect(notes).toEqual([{ type: 'zone', name: 'Peace' }]); expect(mmo.tasks).toEqual([]); visit.keep(); const two = await open(one.s); two.run(0.5); expect(two.mmo.tasks[0].lines[0]).toMatchObject({ have: 1, of: 2 });
  });
  it('has bands of one size in the stair street, an elite in some, and contracts that can all be done there', () => {
    const { camps, jobs } = GROUND; for (const c of camps) expect(new Set(c.bands.map((b) => b.length)).size, c.name).toBe(1); expect(camps.map((c) => c.bands.map((b) => b.filter(eliteOf).length))).toEqual([[0, 0, 1], [1, 1], [0, 0], [0, 0]]);
    for (const j of jobs) expect(camps.some((c) => c.bands.every((b) => b.some((f) => j.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as unknown as Foe)))), j.name).toBe(true);
  });
  it('never leaves the street empty for long, says when they come back, and gives no new work to a hurt man', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), mmo = new Mmo(), g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo), { city } = visit, run = (s: number): void => { for (let i = 0; i < s * 60; i++) { g.tick(1 / 60); city.tick(1 / 60); } };
    let sees = true; r.fight.seesAt = () => sees; r.fighter.hp = 1; g.tick(1 / 60); expect(mmo.tasks[0].lines[0].text).toContain('You are hurt');
    expect(g.choices()).toEqual([]); expect(g.take('stair-street.sergeant')).toBe(false);
    let secs = 0; while (r.fighter.hp < r.fighter.maxHp && secs < 30) { r.tick(); g.tick(1 / 60); secs += 1 / 60; } expect(secs, 'a meal is quicker').toBeGreaterThan(10); expect(secs).toBeLessThan(15);
    accept(g, 'stair-street.sergeant'); run(0.5); expect(mmo.tasks[0].lines[1].text).toMatch(/^\d m[ae]n, level \d/);
    const back = (): number[] => GROUND.camps.map((c) => city.campBack(c.id, c.respawn)); for (const c of GROUND.camps) city.beat(c.id); run(0.5); expect(mmo.tasks[0].lines[1].text).toMatch(/^They come back in 0:[34]\d$/); expect(mmo.tasks[0].at).toBeUndefined(); expect(Math.min(...back())).toBeGreaterThan(30);
    sees = false; run(0.5); expect(back().filter((s) => s <= 8).length).toBe(1); run(9); expect(back().filter((s) => s === 0).length).toBe(1);
  });
  it('leaves the first contract and every later one for him to choose at the board', async () => {
    const BOARD = { x: -3.5, y: -7.82, z: 29.1 };
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), mmo = new Mmo(), g = new Grounds({ ...GROUND, board: BOARD }, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo), step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); };
    step(); expect([g.idle, mmo.tasks[0].id]).toEqual([true, 'board']); expect(visit.file.hero.get(jobsPart).on).toEqual({});
    accept(g, 'stair-street.toll'); step(); expect([g.idle, mmo.tasks[0].id]).toEqual([false, 'stair-street.toll']); const s = visit.file.hero.get(jobsPart); s.on = {}; s.done = 1; step(); expect(g.idle).toBe(true); expect(mmo.tasks[0]).toMatchObject({ name: 'Look for work', at: BOARD }); expect(mmo.marks.some((m) => m.kind === 'board')).toBe(true);
    visit.city.beat('stair-street.patrol'); const all = g.choices(); expect(all.length).toBe(3); expect(all.every((c) => /^\d men, level [23]/.test(c.says)), JSON.stringify(all.map((c) => c.says))).toBe(true); g.take(all[1].job.id); step(); expect([g.idle, mmo.tasks[0].id]).toEqual([false, all[1].job.id]); expect(mmo.marks.some((m) => m.kind === 'board')).toBe(false);
  });
  it('sends no strong man into a plain camp for a newcomer, and at level 4 with one man only', async () => {
    const sees = async (level: number): Promise<number[]> => { const visit = new Visit(new City(null), null); Object.assign(visit.earner.person, { level, told: level }); visit.file.hero.get(jobsPart).bands = { 'stair-street.landing': 2 }; const r = await ring({ level }); new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), new Mmo()); const men = r.fight.dens.of('stair-street.landing').length ? [] : (r.fight.dens as unknown as { live: Map<string, { den: { foes: DenFoe[] } }> }).live.get('stair-street.landing')!.den.foes; return [men.length, men.filter(eliteOf).length]; };
    expect(await sees(1)).toEqual([4, 0]); expect(await sees(3)).toEqual([4, 0]); expect(await sees(4)).toEqual([2, 1]); expect(await sees(5)).toEqual([4, 1]);
  });
  it('lets the camp go that has felled him, and the contract that led there with it', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), mmo = new Mmo(), g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo), step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); };
    accept(g, 'stair-street.toll'); step(); expect(mmo.tasks[0].id).toBe('stair-street.toll'); const { fighter } = r.fight, was = fighter.alive; expect(was).toBe(true); r.fight.emit({ type: 'hero_down', tell: { foe: { den: 'stair-street.landing' } } as never }); step();
    expect(visit.city.campBack('stair-street.landing', 40)).toBeGreaterThan(35); expect(visit.won.camps).toEqual([]); expect(mmo.tasks[0].id).not.toBe('stair-street.toll'); expect(mmo.marks.find((m) => m.id === 'stair-street.landing')!.back).toBeGreaterThan(35);
    // (the place is made anew when he gets up, and with it those who felled him: they go all the same)
    r.fight.dens.leaves('stair-street.landing', 0); const live = (r.fight.dens as unknown as { live: Map<string, { in: boolean; foes: Foe[] }> }).live.get('stair-street.landing')!, foe = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50, z: -6 }); live.in = true; live.foes = [foe];
    r.fight.emit({ type: 'hero_down', tell: { foe: { den: 'stair-street.landing' } } as never }); step(); expect(live.foes).toEqual([]); expect(r.fight.foes.includes(foe)).toBe(false); expect(r.fight.dens.returnIn('stair-street.landing')).toBeGreaterThan(35);
  });
  it('in a dungeon has the gang that felled him stand there again, whole, and leaves him his contract', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), mmo = new Mmo(), g = new Grounds({ ...GROUND, closed: true }, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo), step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); }, id = 'stair-street.landing';
    accept(g, 'stair-street.toll'); step(); const live = (r.fight.dens as unknown as { live: Map<string, { in: boolean; foes: Foe[]; dead: Set<number> }> }).live.get(id)!, foe = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50, z: -6 }); live.in = true; live.foes = [foe]; live.dead.add(1);
    r.fight.emit({ type: 'hero_down', tell: { foe: { den: id } } as never }); step(); expect(r.fight.foes.includes(foe)).toBe(false); expect(live.dead.size).toBe(0); expect(r.fight.dens.returnIn(id)).toBeCloseTo(0); expect(visit.city.campBack(id, 40)).toBe(0); expect(mmo.tasks[0].id).toBe('stair-street.toll');
  });
  it('pays nothing for a man who slipped out of the world by himself, and calls no camp beaten for it', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }), mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m3')!), g = new Grounds(GROUND, r.fight, visit, haul, mmo); haul.joins(r.fight); accept(g, 'stair-street.toll'); for (let i = 0; i < 60; i++) g.tick(1 / 60);
    const line = (): number | undefined => mmo.tasks[0]?.lines[0].have, was = visit.earner.total, { id, bands } = GROUND.camps[0], falls = (cause: 'lost' | 'fall', hit: boolean): void => { for (let place = 0; place < bands[0].length; place++) { const f = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50, z: -6 }, { den: id }); f.place = place; if (hit) f.hurtAt = r.fight.time; r.fight.emit({ type: 'kill', foe: f, cause, credited: false, xp: 0 }); r.fight.remove(f); } for (let i = 0; i < 30; i++) g.tick(1 / 60); };
    falls('fall', false); falls('lost', false); falls('lost', true); expect(line()).toBe(0); expect(visit.earner.total).toBe(was); expect(visit.won.camps).toEqual([]);
    falls('fall', true); expect(visit.earner.total).toBeGreaterThan(was); expect(visit.won.camps).toContain(id);
  });
  it('a man under whom the ground is missing is lost to nobody, struck or not; one thrown over the edge is his', async () => {
    for (const [struck, thrown, is] of [[false, false, ['lost', false]], [true, false, ['lost', false]], [true, true, ['fall', true]]] as const) {
      const r = await ring({ level: 1 }), f = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50, z: -6 }), log: unknown[] = []; r.fight.on((e) => { if (e.type === 'kill') log.push([e.cause, e.credited]); });
      if (struck) f.hurtAt = r.fight.time; Object.assign(f, { thrown, grounded: false }); f.pos.y = -5000; r.fight.phys.teleport((f as unknown as { cap: Parameters<typeof r.fight.phys.teleport>[0] }).cap, 0, -5000, -6); r.run(0.1); expect(log).toEqual([is]);
    }
  });
  it('gives a newcomer his breath back when the last man of a gang is down, even while others are on him', async () => {
    const at = async (level: number): Promise<number> => { const visit = new Visit(new City(null), null); Object.assign(visit.earner.person, { level, told: level }); const r = await ring({ level }), g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), new Mmo()); r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50, z: -6 }).wake(); Object.defineProperty(r.fight, 'fighting', { value: true }); const { fighter } = r.fight; fighter.hp = fighter.maxHp * 0.17; r.fight.emit({ type: 'kill', foe: { den: 'stair-street.patrol', rank: 'common', place: -1 } as never, cause: 'blade' as never, credited: true, xp: 0 }); for (let i = 0; i < 180; i++) g.tick(1 / 60); return fighter.hp / fighter.maxHp; };
    expect(await at(1)).toBeCloseTo(0.62, 1); expect(await at(4)).toBeCloseTo(0.17, 2);
  });
  it('keeps the levels of a place behind a gate as they are written', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }); new Grounds({ ...GROUND, fixed: true }, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), new Mmo());
    const { dens } = r.fight as unknown as { dens: { live: Map<string, { den: Den }> } }; expect(GROUND.camps.map((c) => dens.live.get(c.id)!.den.level)).toEqual(GROUND.camps.map((c) => c.level));
  });
  it('lets nobody step out of the air before whoever walks in over the border: they are there once he looks away, and at once on a journey', async () => {
    const come = async (foot: boolean, yaw: number, back = 0) => {
      const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), here = { ...r.hero.pos }; Object.assign(visit.earner.person, { level: 3, told: 3 }); r.look.yaw = yaw; r.hero.pos.z += back;
      const mmo = new Mmo(), g = new Grounds({ ...at(here), rares: [] }, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), mmo, () => {}, foot), n = (secs: number): number => { r.run(secs, () => { g.tick(1 / 60); return false; }); return r.fight.dens.of('g.camp').length; }; accept(g, 'g.two'); return { r, n, mmo };
    };
    const { r, n, mmo } = await come(true, 0); expect(n(3), '9 m before his eyes').toBe(0); expect(mmo.tasks[0]!.lines[1]!.text).toBe('They wait until you move on');
    r.hero.pos.z += 6; expect(n(1), 'farther off, and still in the picture').toBe(0); r.look.yaw = Math.PI; expect(n(1), 'he has looked away').toBe(2);
    expect(await come(true, 0).then(async (x) => { expect(x.n(1)).toBe(0); x.r.hero.pos.z += 20; return x.n(1); }), 'far enough off, though he looks').toBe(2);
    expect(await come(true, Math.PI, 4).then((x) => x.n(1)), 'behind him').toBe(2); expect(await come(true, Math.PI, -4).then((x) => x.n(1)), 'behind him, and too near').toBe(0); expect(await come(true, 0, 25).then((x) => x.n(1)), 'far off').toBe(2); expect(await come(false, 0).then((x) => x.n(1)), 'on a journey').toBe(2);
  });
  it('does not wait for ever until he looks away: after some 10 s they come in from the edge, on their feet', async () => {
    for (const early of [false, true]) {
      const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), here = { ...r.hero.pos }; Object.assign(visit.earner.person, { level: 3, told: 3 }); r.look.yaw = 0; r.hero.pos.z += early ? 6 : 16;
      const haul = new Haul(visit, visit.quests.book.get('m1')!), g = new Grounds({ ...at(here), rares: [], jobs: [] }, r.fight, visit, haul, new Mmo(), () => {}, early), men = (): readonly Foe[] => r.fight.dens.of('g.camp'), n = (secs: number): number => { r.run(secs, () => { visit.city.tick(1 / 60); g.tick(1 / 60); return false; }); return men().length; };
      if (!early) { expect(n(1), 'the first time they stand there').toBe(2); r.fighter.hp = r.fighter.maxHp; for (const f of [...men()]) f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); r.run(21, () => { visit.city.tick(1 / 60); g.tick(1 / 60); return false; }); }
      expect(n(7), `${early ? 'he walked in upon them' : 'beaten'}, and he looks`).toBe(0); let came = 0; const from: number[] = []; r.run(14, () => { visit.city.tick(1 / 60); g.tick(1 / 60); if (!came && men().length) { came = 1; from.push(...men().map((f) => Math.hypot(f.pos.x - here.x, f.pos.z - here.z + 9))); } return !!came; });
      expect(came, `${early ? 'he walked in upon them' : 'beaten'}: they come all the same`).toBe(1); expect(Math.max(...from), 'and not at their posts').toBeGreaterThan(1.6);
    }
  });
  it('leaves one plain man of a gang at home for whoever comes so early that it is held down for him, never the strong one', async () => {
    const men = async (level: number, of: number): Promise<{ n: number; elite: boolean }> => {
      const visit = new Visit(new City(null), null); Object.assign(visit.earner.person, { level, told: level }); const r = await ring({ level }), c = { ...GROUND.camps[0]!, level: of, fewer: true as const }, [a, b] = c.bands[0]!;
      new Grounds({ ...GROUND, fixed: true, rares: [], camps: [{ ...c, bands: [[a!, b!, { ...a!, own: { ...OWN.baton!, elite: true } }]] }] }, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), new Mmo());
      const { foes } = (r.fight as unknown as { dens: { live: Map<string, { den: Den }> } }).dens.live.get(c.id)!.den; return { n: foes.length, elite: foes.some((f) => !!f.own?.elite) };
    };
    /* (only what lies above the story is held down, however far that leads) */ const above = STORY + OVER; expect(await men(8, above)).toEqual({ n: 2, elite: true }); expect(await men(STORY, above)).toEqual({ n: 3, elite: true });
  });
  it('lets nobody who fights stand in the way where a mission ends', () => {
    const inside = (b: { min: { z: number }; max: { z: number } }, z: number): boolean => z > b.min.z - 1 && z < b.max.z + 1; for (const [name, { at }] of Object.entries(GROUND.spots!)) {
      expect(GROUND.camps.filter((c) => inside(c.box, at.z)).map((c) => c.id), name).toEqual([]); for (const x of GROUND.rares) for (const s of Object.values(x.spots)) expect(Math.abs(s.z - at.z), `${name} ${x.id}`).toBeGreaterThan(5.5);
    }
  });
  it('puts a plain thief in the place of a thief he cannot meet yet, and a guard only for a guard', async () => { for (const [one, two, a, b] of [['hookman', 'rifle', 'cleaver', 'baton'], ['lampbreaker', 'tollgun', 'cleaver', 'cleaver']] as const) {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }), p = { ...r.hero.pos }, G = at(p), post = (id: string, x: number) => ({ ...man(p.x + x, p.z - 9), own: OWN[id] });
    new Grounds({ ...G, rares: [], camps: [{ ...G.camps[0]!, bands: [[post(one, -1), post(two, 1)]] }] }, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), new Mmo());
    const { live } = r.fight.dens as unknown as { live: Map<string, { den: Den }> }; expect(live.get(G.camps[0]!.id)!.den.foes.map((f) => f.own!.id)).toEqual([a, b]);
  } });
  it('lets a new hero meet nobody before his level', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }), haul = new Haul(visit, visit.quests.book.get('m1')!); new Grounds(GROUND, r.fight, visit, haul, new Mmo());
    const { dens } = r.fight as unknown as { dens: { live: Map<string, { den: Den }> } }, gang = dens.live.get('stair-street.landing')!.den; expect(gang.level).toBe(1); expect(gang.foes.map((f) => f.own!.id)).toEqual(['cleaver', 'cleaver']);
  });
  it('has fifteen metres of free ground where he gets up, and nobody who fights on quiet ground', () => {
    const men = [...GROUND.camps.flatMap((c) => c.bands.flat().map((f) => f.at)), ...GROUND.rares.flatMap((r) => Object.values(r.spots))], d = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); for (const { at: s } of Object.values(GROUND.spots!)) expect(Math.min(...GROUND.quiet!.map((q) => d(q, s)))).toBeLessThan(4);
    for (const m of men) { expect(d(m, GROUND.spots!['red-door'].at), JSON.stringify(m)).toBeGreaterThan(15); for (const q of GROUND.quiet!) expect(d(m, q), `${JSON.stringify(m)} ${JSON.stringify(q)}`).toBeGreaterThan(QUIET); }
  });
  it('sends a gang two and two to whoever has just begun, the second two soon after, and nobody hard and no rare', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }), mmo = new Mmo(), g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), mmo), step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); }, den = (id: string): Den => (r.fight.dens as unknown as { live: Map<string, { den: Den }> }).live.get(id)!.den;
    accept(g, 'stair-street.toll'); step(); const { bands: [first] } = GROUND.camps[0]; expect(den('stair-street.landing').foes.map((f) => f.at)).toEqual(first.slice(0, 2).map((f) => f.at)); expect(den('stair-street.patrol').waits!()).toBe(true); expect(mmo.marks.map((m) => m.id)).not.toContain('stair-street.patrol'); expect(mmo.marks.some((m) => m.kind === 'rare')).toBe(false);
    const says = (): string => mmo.tasks.find((t) => t.id === 'stair-street.toll')!.lines[1].text; expect(says()).toBe('4 men, level 1');
    visit.city.beat('stair-street.landing'); step(); expect(den('stair-street.landing').foes.map((f) => f.at)).toEqual(first.slice(2).map((f) => f.at)); expect(visit.city.campBack('stair-street.landing', 40)).toBeLessThanOrEqual(8); expect(says()).toMatch(/^2 more come in 0:0\d$/); expect(r.fight.director.apart!()).toBe(1.5);
    g.end(); expect(r.fight.director.apart).toBe(null); expect(r.fight.dens.quiet).toBe(null); Object.assign(visit.earner.person, { level: 2, told: 2 }); new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), mmo); expect(r.fight.director.apart!()).toBe(0); expect(den('stair-street.patrol').foes.length).toBe(3); expect(den('stair-street.landing').foes.length).toBe(4);
  });
  it.each([['wide', { x: 9, back: -12, front: 6 }], ['small, and he in its middle', { x: 5.6, back: -5, front: 5 }]] as const)('the third man comes to a beginner who stays where the first two fell, in a camp that is %s: soon, from the edge, and never while one of them stands', async (_, wide) => {
    const p = { x: 0, y: 50, z: 0 }, visit = new Visit(new City(null), null), r = await ring({ level: 1 }), haul = new Haul(visit, visit.quests.book.get('m1')!), mmo = new Mmo(), post = (x: number, z: number) => ({ ...man(x, z), at: { x, y: 50.05, z } });
    const g = new Grounds({ ...at(p), levels: [1, 2], rares: [], jobs: at(p).jobs.map((j, i) => (i ? j : { ...j, of: 3 })), camps: [{ ...at(p).camps[0]!, level: 1, respawn: 60, box: { min: { x: -wide.x, y: 49, z: wide.back }, max: { x: wide.x, y: 53, z: wide.front } }, bands: [[post(0, -4), post(1.6, -4.5), post(-1.6, -4.5)]] }] }, r.fight, visit, haul, mmo); haul.joins(r.fight);
    const run = (secs: number, stop?: () => boolean): boolean => r.run(secs, () => { r.fighter.hp = r.fighter.maxHp; /* (no blow pushes him away) */ Object.assign(r.hero.pos, { x: 0, z: 0 }); visit.city.tick(1 / 60); g.tick(1 / 60); return !!stop?.(); }), men = (): readonly Foe[] => r.fight.dens.of('g.camp').filter((f) => f.alive);
    /* (he has the contract, and comes to them with it) */ visit.file.hero.get(jobsPart).on.g = { id: 'g.two', have: 0 }; run(1); expect(men().length).toBe(2); const fells = (f: Foe): void => { f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); }; fells(men()[0]!); run(9); expect(men().length, 'one of the two stands').toBe(1); fells(men()[0]!);
    run(4); expect(men().length, 'he has a breath').toBe(0); expect(mmo.tasks[0]!.lines[1]!.text).toMatch(/^1 more comes in 0:0\d$/);
    expect(run(8, () => men().length > 0), 'he has not moved').toBe(true); const [third] = men(), h = r.hero.pos; expect(men().length).toBe(1); expect(Math.hypot(third!.pos.x - h.x, third!.pos.z - h.z), 'not beside him').toBeGreaterThan(6);
    run(6); expect(Math.hypot(men()[0]!.pos.x - h.x, men()[0]!.pos.z - h.z), 'he has come to him').toBeLessThan(5); fells(men()[0]!); run(1); accept(g, 'g.rest'); run(39); expect(men().length, 'the next whole gang waits until he moves on').toBe(0); expect(mmo.tasks[0]!.lines.at(-1)!.text).toBe('They wait until you move on'); expect(run(40, () => men().length > 0), 'he only stands there: they come after a rest').toBe(true); g.end();
  });
  it('whoever becomes level 2 between the first two men and the third waits no longer for the third than a beginner', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }), haul = new Haul(visit, visit.quests.book.get('m1')!), g = new Grounds(GROUND, r.fight, visit, haul, new Mmo()), id = 'stair-street.landing', step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); }, back = (): number => visit.city.campBack(id, 40);
    const { on } = visit.file.hero.get(jobsPart); on[GROUND.id] = { id: 'stair-street.toll', have: 0 }; Object.assign(r.hero.pos, GROUND.camps[0].mark); step(); Object.assign(visit.earner.person, { level: 2, told: 2 }); Object.assign(haul, { shown: 2 }); on[GROUND.id]!.have = 2; visit.city.beat(id); step(); expect(back()).toBeGreaterThan(0); expect(back()).toBeLessThanOrEqual(8); g.end();
  });
  it('and with nothing begun a whole gang still takes its 25 s at level 2', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 2 }), haul = new Haul(visit, visit.quests.book.get('m1')!); Object.assign(visit.earner.person, { level: 2, told: 2 }); Object.assign(haul, { shown: 2 }); const g = new Grounds(GROUND, r.fight, visit, haul, new Mmo()), id = 'stair-street.landing', step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); };
    visit.file.hero.get(jobsPart).on[GROUND.id] = { id: 'stair-street.toll', have: 0 }; Object.assign(r.hero.pos, GROUND.camps[0].mark); step(); visit.city.beat(id); step(); expect(visit.city.campBack(id, 40)).toBeGreaterThan(15); g.end();
  });
  it.each([[1, 2], [2, 4]])('at level %i two gangs side by side: never more than %i awake on him, and below level 2 never two gangs', async (level, most) => {
    // (both see him from where he stands. A test player of ordinary skill fights them all)
    const p = { x: 0, y: 50, z: 0 }, two = (id: string, x: number) => ({ ...at(p).camps[0]!, id, level, mark: { x, y: 50, z: -8 }, box: { min: { x: -14, y: 49, z: -14 }, max: { x: 14, y: 53, z: 14 } }, bands: [[man(x, -6), man(x + 1.5, -6.5)].map((f) => ({ ...f, at: { ...f.at, y: 50.05 } }))] });
    let worst = 0, both = 0, won = 0; for (const seed of [1, 2, 3]) {
      const visit = new Visit(new City(null), null), r = await ring({ level, seed }), haul = new Haul(visit, visit.quests.book.get('m1')!); Object.assign(visit.earner.person, { level, told: level }); Object.assign(haul, { shown: level }); const g = new Grounds({ ...at(p), levels: [1, 2], rares: [], camps: [two('g.camp', -5), two('g.other', 5)] }, r.fight, visit, haul, new Mmo()); haul.joins(r.fight); const beaten = new Set<string>();
      r.play(ORDINARY, seed, { hook: true, heavy: true, ranged: false }); r.run(60, () => { g.tick(1 / 60); const on = r.fight.foes.filter((f) => f.awake && f.alive && !f.yielded); worst = Math.max(worst, on.length); both = Math.max(both, new Set(on.map((f) => f.den)).size); for (const id of ['g.camp', 'g.other']) if (visit.won.camps.includes(id)) beaten.add(id); return r.fighter.down || beaten.size === 2; }); if (beaten.size === 2) won++; g.end(); expect([r.fight.dens.holds, r.fight.dens.most, r.fight.dens.steps]).toEqual([null, null, null]);
    }
    expect(worst).toBe(most); expect(both).toBe(most / 2); if (level === 1) expect(won, 'and the second comes once the first is down').toBeGreaterThan(1);
  });
  it('until his first win one man steps up, the next when that one is down or after twelve seconds; then a gang comes together', async () => {
    const go = async (won: boolean) => {
      const p = { x: 0, y: 50, z: 0 }, visit = new Visit(new City(null), null), r = await ring({ level: 1 }), haul = new Haul(visit, visit.quests.book.get('m1')!), camp = at(p).camps[0]!; if (won) visit.won.camps.push('x');
      const g = new Grounds({ ...at(p), levels: [1, 2], rares: [], camps: [{ ...camp, level: 1, box: { min: { x: -14, y: 49, z: -14 }, max: { x: 14, y: 53, z: 14 } }, bands: [[man(0, -6), man(1.6, -6.5)].map((f) => ({ ...f, at: { ...f.at, y: 50.05 } }))] }] }, r.fight, visit, haul, new Mmo()); haul.joins(r.fight);
      const run = (secs: number): boolean => r.run(secs, () => { r.fighter.hp = r.fighter.maxHp; g.tick(1 / 60); return false; }), men = (): readonly Foe[] => r.fight.dens.of('g.camp').filter((f) => f.alive), up = (): number => men().filter((f) => f.awake).length; return { run, men, up };
    };
    const a = await go(false); a.run(1); expect([a.men().length, a.up()]).toEqual([2, 1]); a.run(8); expect(a.up(), 'nine seconds in').toBe(1); a.run(5); expect(a.up(), 'the first still stands').toBe(2);
    const b = await go(false); b.run(1); b.men().find((f) => f.awake)!.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); b.run(0.5); expect([b.men().length, b.up()], 'the first is down').toEqual([1, 1]);
    const c = await go(true); c.run(1); expect(c.up(), 'after his first win').toBe(2);
  });
  it.each([[-20, 2], [-8, 0]])('a gang comes back before his eyes only from afar (he looks from z 27 to z %i)', async (z, there) => {
    const den: Den = { ...at({ x: 0, y: 50, z: 0 }).camps[0]!, id: 'g.camp', level: 1, unseen: true, respawn: 1, foes: [man(0, z), man(1.5, z)].map((f) => ({ ...f, at: { ...f.at, y: 50.05 } })), box: { min: { x: -3, y: 49, z: z - 3 }, max: { x: 3, y: 53, z: z + 3 } } } as never;
    const r = await ring({ at: { x: 0, y: 50, z: 27 }, dens: [den] }), men = (): Foe[] => r.fight.dens.of('g.camp').filter((f) => f.alive); expect(men().length).toBe(2); for (const f of men()) f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never);
    r.run(6); expect(men().length).toBe(there); r.look.yaw = Math.PI; r.run(3); expect(men().length, 'and always behind his back').toBe(2);
  });
  it('a beginner strikes a second gang while the first is on him: only that man answers', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 1 }), g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), new Mmo()), den = (id: string, x: number): Foe[] => { const men = [0, 1.5].map((d) => r.fight.spawn('cleaver_boy', 1, { x: x + d, y: 50, z: -9 }, { den: id })), live = (r.fight.dens as unknown as { live: Map<string, { in: boolean; foes: Foe[] }> }).live.get(id)!; live.in = true; live.foes = men; return men; };
    visit.won.camps.push('a first win'); const one = den('stair-street.landing', -6), other = den('stair-street.dice', 6); r.fight.dens.alarm(one[0]!); expect(one.map((f) => f.awake)).toEqual([true, true]); r.fight.dens.alarm(other[0]!); expect(other.map((f) => f.awake)).toEqual([true, false]); g.end();
  });
  it('sends the gang that has felled a beginner once more, one man smaller, until he has beaten it', async () => {
    const s = shelf(), visit = new Visit(new City(s), s), r = await ring({ level: 1 }), mmo = new Mmo(), id = 'stair-street.landing', g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), mmo), step = (n = 20): void => { for (let i = 0; i < n; i++) { visit.city.tick(1 / 60); g.tick(1 / 60); } }, men = (): unknown[] => (r.fight.dens as unknown as { live: Map<string, { den: Den }> }).live.get(id)!.den.foes.map((f) => f.at), { bands: [first] } = GROUND.camps[0]!, falls = (): void => { r.fight.emit({ type: 'hero_down', tell: { foe: { den: id } } as never }); step(); };
    const back = (): number => visit.city.campBack(id, 40); step(); falls(); expect(men()).toEqual([first![0]!.at]); expect(back(), 'and soon').toBeLessThanOrEqual(8); falls(); expect(men(), 'never nobody').toEqual([first![0]!.at]); visit.keep(); expect(new Visit(new City(s), s).file.hero.get(jobsPart).less).toEqual({ [id]: 1 });
    step(600); expect(back(), 'they are there again').toBe(0); expect(men().length).toBe(1); r.fight.emit({ type: 'kill', foe: { den: id, rank: 'common', place: -1 } as never, cause: 'hero', credited: true, xp: 0 }); visit.city.beat(id); step(600); step(); expect(visit.file.hero.get(jobsPart).less).toEqual({}); expect(men(), 'then those who come after them').toEqual(first!.slice(2).map((f) => f.at));
  });
  it('they come sooner, and still do once the page has been saved', () => {
    const s = shelf(), city = new City(s), visit = new Visit(city, s); city.beat('x'); visit.keep(); expect(city.campBack('x', 60)).toBe(60); city.hurry('x', 12, 60); expect(city.campBack('x', 60)).toBe(12); visit.keep(); city.tick(2); visit.keep(); expect(city.campBack('x', 60)).toBeCloseTo(10); city.hurry('x', 30, 60); expect(city.campBack('x', 60)).toBeCloseTo(10);
    city.beat('x'); expect(city.campBack('x', 60), 'beaten again: the whole time').toBe(60); expect(new City(s).campBack('x', 60)).toBeGreaterThan(50);
  });
  it('below level 3 lets nobody walk long between empty places, whoever stands on the roof, and sends no beginner up there', async () => {
    const s = shelf(), visit = new Visit(new City(s), s), r = await ring({ level: 1 }), mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m1')!), g = new Grounds(GROUND, r.fight, visit, haul, mmo), step = (n = 20): void => { for (let i = 0; i < n; i++) { visit.city.tick(1 / 60); g.tick(1 / 60); } }, back = (id: string): number => visit.city.campBack(id, 40); r.fight.seesAt = () => false;
    Object.assign(r.hero.pos, GROUND.board); step(); visit.file.hero.get(jobsPart).done = 1; expect(g.choices().map((c) => c.job.id)).not.toContain('stair-street.up');
    visit.city.beat('stair-street.landing'); step(); expect(back('stair-street.landing')).toBeLessThanOrEqual(8); step(600); visit.city.beat('stair-street.landing'); step(); expect(back('stair-street.landing')).toBeLessThanOrEqual(25); expect(back('stair-street.landing')).toBeGreaterThan(15);
    visit.city.beat('stair-street.dice'); step(); expect(Math.min(back('stair-street.dice'), back('stair-street.landing')), 'both are empty, and the roof crew stands').toBeLessThanOrEqual(8); visit.keep(); step(600); expect(Math.min(back('stair-street.dice'), back('stair-street.landing'))).toBe(0);
  });
  it('tells him once, after his first gang, that the smith buys what he found', async () => {
    const s = shelf(), visit = new Visit(new City(s), s), r = await ring({ level: 1 }), mmo = new Mmo(), g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), mmo), step = (): void => { for (let i = 0; i < 20; i++) g.tick(1 / 60); }, line = (): boolean => mmo.tasks.some((t) => t.id === 'sell'), beaten = (): void => { r.fight.emit({ type: 'kill', foe: { den: 'stair-street.landing', rank: 'common', place: -1 } as never, cause: 'hero', credited: true, xp: 0 }); step(); };
    beaten(); expect(line(), 'he has nothing yet').toBe(false); visit.gear.bag.push({ id: 1, base: 'reed-hat', grade: 0, level: 1 }); beaten(); expect(line()).toBe(true); expect(mmo.tasks[0].id).not.toBe('sell'); Object.assign(r.hero.pos, GROUND.smith); step(); expect(line()).toBe(false); expect(visit.file.hero.get(jobsPart).sells).toBe(true); Object.assign(r.hero.pos, { z: 0 }); beaten(); expect(line()).toBe(false);
  });
  it('lets go of him on quiet ground, and wakes nobody while he stands there', async () => {
    const one = await open(); const { r, camp } = one; one.run(0.5); const [a] = camp(); r.fight.dens.quiet = () => true; a.wake(); one.run(1.2); expect(a.awake).toBe(false); Object.assign(r.hero.pos, { z: a.pos.z + 1.5 }); one.run(0.5); expect(camp().some((f) => f.awake)).toBe(false);
    r.fight.dens.quiet = null; one.run(4); Object.assign(r.hero.pos, { z: a.pos.z + 1.5 }); one.run(0.5); expect(camp().every((f) => f.awake)).toBe(true);
  });
  it('the board names those who stand where the men of his contract belong, and then says that they wait for him to go', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), p = { ...r.hero.pos }, G = at(p), board = { x: p.x, y: p.y, z: p.z + 12 }, job = (id: string, den: string) => ({ id, name: id, text: 'Beat them', of: 2, counts: (f: { den: string }) => f.den === den, at: p });
    Object.assign(visit.earner.person, { level: 3, told: 3 }); const g = new Grounds({ ...G, board, camps: [{ ...G.camps[0]!, name: 'Some' }, { ...G.camps[0]!, id: 'g.other', name: 'Others' }], rares: [], jobs: [job('one', 'g.camp'), job('two', 'g.other')] } as never, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), new Mmo()), says = (): string => g.choices().find((c) => c.job.id === 'two')!.says;
    r.fight.seesAt = () => true; r.run(0.5, () => { g.tick(1 / 60); return false; }); expect(says()).toBe('First beat: Some'); for (const f of [...r.fight.dens.of('g.camp')]) f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); r.run(1, () => { g.tick(1 / 60); return false; }); expect(says()).toBe('They wait until you move on');
  });
  it.each([1, 6, 12])('an ordinary man of level %i takes a good fifth of his health with his hardest blow; a hard one and a mission keep theirs', async (level) => {
    const visit = new Visit(new City(null), null), r = await ring({ level }), haul = new Haul(visit, visit.quests.book.get('m3')!), took = (kind: 'docker' | 'tollgun', rank: 'common' | 'elite'): number => {
      const f = r.fight.spawn('cleaver_boy', level, { x: 0, y: 50, z: -6 }, { own: OWN[kind] } as never), a = f.kind.attacks[0]!; Object.defineProperty(f, 'rank', { value: rank }); const full = r.fighter.maxHp, now = r.fight.costs({ foe: f, attack: a } as never, f.damageOf(a), full); r.fight.remove(f); return now / full; };
    const before = took('docker', 'common'); expect(before).toBeGreaterThan(0.25); const g = new Grounds(GROUND, r.fight, visit, haul, new Mmo()); for (const kind of ['docker', 'tollgun'] as const) { expect(took(kind, 'common')).toBeLessThanOrEqual(0.22); expect(took(kind, 'common')).toBeGreaterThan(0.2); } expect(took('docker', 'elite')).toBe(before); g.end(); expect(took('docker', 'common')).toBe(before);
  });
  it('does not give a paid contract again at once: another one, or word of when there is work; the gang still pays', async () => {
    const s = shelf(), visit = new Visit(new City(s), s), r = await ring({ level: 3 }), p = { ...r.hero.pos }, G = at(p), mmo = new Mmo(), job = (id: string) => ({ id, name: id, text: 'Beat them', of: 1, counts: () => true, at: p }), g = new Grounds({ ...G, board: undefined, rares: [], jobs: [job('one'), job('two')] } as never, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo);
    Object.assign(visit.earner.person, { level: 3, told: 3 }); const step = (n = 30): void => { for (let i = 0; i < n; i++) g.tick(1 / 60); }, fells = (): void => { r.fight.emit({ type: 'kill', foe: { den: 'g.camp', rank: 'common', place: -1 } as never, cause: 'hero', credited: true, xp: 0 }); step(); }, on = (): string | undefined => mmo.tasks[0]?.id;
    step(); accept(g, 'one'); step(); const first = on(); fells(); expect(g.take('one')).toBe(false); accept(g, 'two'); step(); const next = on(); expect([first, next].sort()).toEqual(['one', 'two']); fells(); expect(mmo.tasks[0]).toMatchObject({ name: 'Contracts', lines: [{ text: 'New work in 10 min' }] }); expect(g.job).toBeNull(); const was = visit.earner.total; fells(); expect(visit.earner.total, 'no contract is paid twice').toBe(was);
    visit.keep(); expect(Object.keys(new Visit(new City(s), s).file.hero.get(jobsPart).paid).sort()).toEqual(['one', 'two']); visit.city.tick(590); step(); expect(mmo.tasks[0]!.lines[0]!.text).toBe('New work in 1 min'); visit.city.tick(15); step(); accept(g, 'one'); step(); expect(['one', 'two']).toContain(on());
  });
  it('two streets beside each other never rest both: the last contract paid in one brings back the first of the other, and one may come again sooner', async () => {
    const s = shelf(), visit = new Visit(new City(s), s), r = await ring({ level: 3 }), p = { ...r.hero.pos }, G = at(p), job = (id: string) => ({ id, name: id, text: 'Beat them', of: 1, counts: () => true, at: p }), paid = visit.file.hero.get(jobsPart).paid, left = (id: string): number => Math.round((paid[id] ?? 0) - visit.city.clock.now);
    Object.assign(visit.earner.person, { level: 3, told: 3 }); const g = new Grounds({ ...G, board: undefined, rares: [], again: 240, beside: ['b1', 'b2'], jobs: [job('a1'), job('a2')] } as never, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), new Mmo()), step = (): void => { for (let i = 0; i < 30; i++) g.tick(1 / 60); }, fells = (): void => { r.fight.emit({ type: 'kill', foe: { den: 'g.camp', rank: 'common', place: -1 } as never, cause: 'hero', credited: true, xp: 0 }); step(); };
    paid.b1 = visit.city.clock.now + 500; paid.b2 = visit.city.clock.now + 300; step(); accept(g, 'a1'); fells(); expect(left('b2'), 'here is still one').toBeGreaterThan(290); expect(Math.max(left('a1'), left('a2'))).toBeLessThanOrEqual(240); expect(Math.max(left('a1'), left('a2'))).toBeGreaterThan(230);
    accept(g, 'a2'); fells(); expect(left('b2')).toBeLessThanOrEqual(0); expect(left('b1'), 'only one of them').toBeGreaterThan(490); expect(g.job).toBeNull();
  });
  it('the two streets by the square name each other\'s contracts, all of them', () => {
    const [a, b] = [shutters, lanterns]; expect([...a.beside!].sort()).toEqual(b.jobs.map((j) => j.id).sort()); expect([...b.beside!].sort()).toEqual(a.jobs.map((j) => j.id).sort()); expect([a.again, b.again]).toEqual([undefined, 240]);
  });
  it('the board says when there is work again', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), p = { ...r.hero.pos }, G = at(p), mmo = new Mmo(); Object.assign(visit.earner.person, { level: 3, told: 3 }); const g = new Grounds({ ...G, board: p, rares: [], jobs: [{ id: 'one', name: 'One', text: 'Beat them', of: 1, counts: () => true, at: p }] } as never, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), mmo), step = (): void => { for (let i = 0; i < 30; i++) g.tick(1 / 60); };
    step(); accept(g, 'one'); r.fight.emit({ type: 'kill', foe: { den: 'g.camp', rank: 'common', place: -1 } as never, cause: 'hero', credited: true, xp: 0 }); step(); expect([g.idle, g.choices(), g.none]).toEqual([true, [], 'New work in 10 min']); expect(mmo.marks.some((m) => m.kind === 'board')).toBe(false); g.take('one'); expect(g.idle).toBe(true); visit.city.tick(601); step(); expect([g.choices().length, g.none]).toEqual([1, null]); expect(mmo.marks.some((m) => m.kind === 'board')).toBe(true);
  });
  it('two gangs on one ground take turns, and the next come while he looks away', async () => {
    const visit = new Visit(new City(null), null), r = await ring({ level: 3 }), p = { ...r.hero.pos }, G = at(p), more = { ...G.camps[0], id: 'g.other', name: 'Others' }, g = new Grounds({ ...G, camps: [G.camps[0], more], rares: [] }, r.fight, visit, new Haul(visit, visit.quests.book.get('m3')!), new Mmo()), of = (id: string): readonly Foe[] => r.fight.dens.of(id);
    let sees = true; r.fight.seesAt = () => sees; const run = (s: number): void => { r.run(s, () => { r.fighter.hp = r.fighter.maxHp; visit.city.tick(1 / 60); g.tick(1 / 60); return false; }); }; run(0.5); expect([of('g.camp').length, of('g.other').length]).toEqual([2, 0]);
    for (const f of [...of('g.camp')]) f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); run(1); expect(of('g.other').length, 'he looks').toBe(0); sees = false; Object.assign(r.hero.pos, { z: p.z + 6 }); run(1); expect(of('g.other').length).toBe(2); run(25); expect(of('g.camp').length).toBe(0);
  });
  it('leaves a beginner a second and a half between the blows of two men', async () => {
    for (const gap of [0, 1.5]) {
      const r = await ring({ level: 1 }); r.fight.director.apart = () => gap; r.face(['cleaver_boy', 'cleaver_boy', 'cleaver_boy'], 3, 1); const blows: { foe: unknown; at: number }[] = []; r.fight.on((e) => { if (e.type === 'tell') blows.push({ foe: e.tell.foe, at: e.tell.strikeAt }); }); r.run(60, () => { r.fighter.hp = r.fighter.maxHp; return false; });
      const least = Math.min(...blows.slice(1).map((b, i) => (b.foe === blows[i].foe ? Infinity : b.at - blows[i].at))); expect(blows.length).toBeGreaterThan(5); if (gap) expect(least).toBeGreaterThanOrEqual(1.49); else expect(least).toBeLessThan(1.5);
    }
  });
});

describe.each([true, undefined] as const)('work in a place of peace, the road that is a train ride away open: %s', (road) => {
  const far = CARDS.find((c) => c.id === 'station-road')!, was = far.open; beforeAll(() => { far.open = road; }); afterAll(() => { far.open = was; });
  /* (mission 1 lends him no level: he is as new as he looks) */ const peace = async () => {
    const s = shelf(), visit = new Visit(new City(s), s), haul = new Haul(visit, visit.quests.book.get('m1')!), mmo = new Mmo(), notes: Note[] = [], r = await ring({ level: 1 }); mmo.on((n) => notes.push(n));
    const g = new Grounds({ id: 'dragon-gate', name: 'Square', levels: [1, 3], camps: [], rares: [], jobs: SQUARE, board: BILLS }, r.fight, visit, haul, mmo), tick = (): void => { for (let i = 0; i < 40; i++) g.tick(1 / 60); };
    return { visit, haul, mmo, notes, r, g, tick, on: () => visit.file.hero.get(jobsPart).on, pays: (deed: string) => haul.gives(visit.earner.errand('event'), 'Somebody', deed) };
  };
  it('hangs out from the first minute, takes nothing on by itself, and pays once for the pickpocket', async () => {
    const { visit, haul, mmo, notes, g, tick, on, pays } = await peace(); tick(); expect(g.idle).toBe(true); expect(on()).toEqual({}); expect(mmo.tasks).toMatchObject([{ id: 'board', at: BILLS }]); expect(mmo.marks.map((m) => m.kind)).toEqual(['board']); expect(haul.level).toBe(1); expect(g.choices().map((c) => c.job.id), 'and nothing yet that waits for its road and a level').toEqual(SQUARE.filter((j) => !j.when).map((j) => j.id));
    pays('thief'); expect(notes.some((n) => n.type === 'task')).toBe(false); g.take('dragon-gate.pickpocket'); tick(); expect(mmo.tasks).toMatchObject([{ name: 'The pickpocket', lines: [{ have: 0, of: 1 }] }]);
    pays('two'); expect(on()['dragon-gate']).toMatchObject({ have: 0 }); const had = visit.earner.total; pays('thief'); expect(on()).toEqual({}); expect(visit.file.hero.get(jobsPart).done).toBe(1); expect(visit.earner.total).toBeGreaterThan(had); pays('thief'); expect(visit.file.hero.get(jobsPart).done).toBe(1);
    g.end(); g.take('dragon-gate.pickpocket'); pays('thief'); expect(visit.file.hero.get(jobsPart).done).toBe(1);
  });
  it('from level 2 on the train ride is offered too, if that road is open', async () => {
    const { visit, g, haul } = await peace(); Object.assign(visit.earner.person, { level: 2, told: 2 }); Object.assign(haul, { shown: 2 }); expect(g.choices().some((c) => c.job.in === 'station-road')).toBe(!!road); g.end();
  });
  it('sends him to another street, whose own contract of that name goes on with it', async () => {
    const { visit, haul, mmo, r, g, tick, on } = await peace(); g.take('red-door.ten'); tick(); expect(on()).toEqual({ 'red-door': { id: 'red-door.ten', have: 0 } }); expect(g.idle).toBe(false); expect(mmo.tasks[0].lines).toHaveLength(2);
    g.end(); const there = new Grounds(redDoor(), r.fight, visit, haul, mmo); expect(there.job?.id).toBe('red-door.ten'); there.end();
    // (with that street's own one on, the square has only what is done on the square)
    const again = new Grounds({ ...g.ground }, r.fight, visit, haul, mmo); on()['red-door'] = { id: 'red-door.kitchen', have: 1 }; expect(again.idle).toBe(true); expect(again.choices().map((c) => c.job.id)).toEqual(['dragon-gate.pickpocket']); again.end();
    const its = SQUARE.filter((x) => x.in === 'red-door'); expect(its.length).toBe(2); for (const j of its) { expect(redDoor().jobs.find((x) => x.id === j.id), j.id).toMatchObject({ name: j.name, of: j.of }); }
  });
  it('a new hero can pay a bowl and a tea, and nothing at the tailor\'s', () => {
    const { visit } = (() => { const s = shelf(); return { visit: new Visit(new City(s), s) }; })(); expect(visit.earner.person.coins).toBe(PURSE); expect(priceOf('beef-noodles', 1) + priceOf('herbal-tea', 1)).toBeLessThanOrEqual(PURSE); expect(Math.min(...Object.values(CLOTHS).map((c) => c.coins).filter((c) => c > 0))).toBeGreaterThan(PURSE);
  });
});
it('has work in a street without a gang and without a board: whoever asks is asked at his own place, and nothing stands in the tracker before', async () => {
  const s = shelf(), visit = new Visit(new City(s), s), haul = new Haul(visit, visit.quests.book.get('m1')!), mmo = new Mmo(), r = await ring({ level: 1 }), a = { x: 0, y: 0, z: 5 }, b = { x: 0, y: 0, z: -5 };
  const jobs = [workOf('way.lamp', 'A lamp', 'Bring the lamp', { kind: 'bring', take: { at: a, word: 'Take the lamp' }, give: { at: b, word: 'Give it' }, to: 'To the bridge' }), workOf('way.asks', 'Whose is it?', 'Ask round', { kind: 'find', at: [b, a], word: 'Ask', no: 'No' })];
  const g = new Grounds({ id: 'way', name: 'Way', levels: [1, 3], camps: [], rares: [], jobs }, r.fight, visit, haul, mmo), tick = (): void => { for (let i = 0; i < 40; i++) g.tick(1 / 60); }, on = () => visit.file.hero.get(jobsPart).on;
  tick(); expect([on(), mmo.tasks]).toEqual([{}, []]); expect(g.askers.map((j) => j.id)).toEqual(['way.lamp', 'way.asks']); expect(mmo.marks.map((m) => [m.at, m.rim])).toEqual([[a, undefined], [b, undefined]]);
  g.take('way.lamp'); tick(); expect(on().way, 'she has handed it to him').toMatchObject({ id: 'way.lamp', have: 1 }); expect(g.askers, 'one at a time').toEqual([]); const had = visit.earner.total;
  g.steps(jobs[0]!, 2); tick(); expect(on()).toEqual({}); expect(visit.earner.total).toBeGreaterThan(had); expect(g.askers.map((j) => j.id), 'she rests, the other still asks').toEqual(['way.asks']); expect(mmo.tasks).toEqual([]);
  g.take('way.asks'); expect(on().way).toMatchObject({ id: 'way.asks', have: 0 });
});
