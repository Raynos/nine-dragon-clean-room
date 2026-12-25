import { OWN } from '../../src/foes/kinds';
import { quits } from '../../src/foes/mind';
import { describe, expect, it } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { send } from '../../src/foes/kinds';
import { BASES, canDiscard, newGear, reward, ROOM, SLOTS, stow, wear, wornOf } from '../../src/game/items';
import { Mmo, type Note } from '../../src/mmo/state';
import { Haul, type HaulEvent } from '../../src/zone/haul';
import { board, FULL } from '../../src/zone/haul-board';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { toNext } from '../../src/zone/pay';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(id = 'm1', s = shelf()) {
  const visit = new Visit(new City(s), s), quest = visit.quests.book.get(id)!, haul = new Haul(visit, quest), log: HaulEvent[] = [], notes: Note[] = [], mmo = new Mmo(), r = await ring({ level: 1 });
  haul.on((e) => log.push(e)); mmo.on((n) => notes.push(n)); const writes = board(haul, mmo); haul.joins(r.fight);
  const run = (secs: number) => r.run(secs, () => { haul.tick(1 / 60); writes(); return false; });
  const man = (z = -8): Foe => { const h = r.hero.pos, f = send(r.fight, 'baton', r.fighter.level, { x: h.x, y: h.y, z: h.z + z }, { committed: true }); f.wake(); return f; };
  const falls = (f: Foe): void => { f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); };
  return { s, visit, haul, log, notes, mmo, r, run, man, falls };
}

/** the mission is over, as the game says it at its last step */
const ends = (v: Visit, id: string): void => { const { quests } = v; (quests as unknown as { end(q: unknown, how: 'done'): void }).end(quests.book.get(id), 'done'); };

describe('what a mission brings him', () => {
  it('makes him level 2 in the first mission, once the last of the men is down and not before', async () => {
    const { r, visit, haul, log, notes, mmo, run, man, falls } = await open(), all = Array.from({ length: 19 }, (_, i) => man(-6 - i * 0.7));
    for (const f of all.slice(0, 18)) falls(f); r.fighter.hp = 40; run(0.2);
    expect(visit.earner.person.level).toBe(2); expect([haul.level, r.fighter.level, haul.share]).toEqual([1, 1, 1]); expect(r.fighter.hp).toBeLessThan(60);
    falls(all[18]); run(1);
    expect(haul.level).toBe(2); expect(r.fighter.level).toBe(2); expect(r.fighter.hp).toBe(r.fighter.maxHp);
    expect(log.filter((e) => e.type === 'level')).toEqual([{ type: 'level', level: 2, learns: ['Rising Cut'] }]);
    expect(mmo.level).toBe(2); expect(notes.some((n) => n.type === 'level' && n.level === 2)).toBe(true); expect(notes.filter((n) => n.type === 'xp').reduce((n, x) => n + (x as { amount: number }).amount, 0)).toBeLessThanOrEqual(toNext(1) + 3 * 5);
  });
  it('gives nothing for men whom somebody else pays for, whether they fall or give up', async () => {
    const { r, visit, haul, log, run, man, falls } = await open(), h = r.hero.pos, was = { ...visit.earner.person };
    for (let i = 0; i < 6; i++) { const f = send(r.fight, 'baton', 1, { x: h.x, y: h.y, z: h.z - 8 }, { committed: true, unpaid: true }); f.wake(); if (i < 5) falls(f); else f.yielded = true; }
    run(1); expect({ ...visit.earner.person }).toEqual(was); expect(haul.fallen).toEqual([]); expect(log.filter((e) => e.type === 'paid')).toEqual([]);
    falls(man()); run(0.1); expect(log.filter((e) => e.type === 'paid').length, 'and the next one pays as ever').toBe(1);
  });
  it('drops the first thing with the third man, lets him walk up to it, puts it on, and has it still when the page opens again', async () => {
    const { s, r, visit, haul, log, run, man, falls } = await open(), stays = man(-14);
    for (let i = 0; i < 3; i++) falls(man()); run(0.1);
    const lies = haul.fallen.at(-1)!; expect(lies).toBeTruthy(); expect(lies.at.y).toBeCloseTo(r.hero.pos.y, 0);
    const n = haul.fallen.length; run(0.7); expect(haul.fallen.length, 'too far off to take').toBe(n);
    r.hero.teleport({ ...lies.at }); run(0.1); expect(haul.fallen.some((x) => x.id === lies.id)).toBe(false);
    const worn = log.find((e) => e.type === 'took')!; expect(worn).toMatchObject({ how: 'worn' }); expect(SLOTS.flatMap((x) => visit.gear.worn[x] ?? []).length).toBeGreaterThan(0); falls(stays);
    visit.keep(); const again = await open('m1', s); expect(again.visit.gear).toEqual(visit.gear); expect(again.haul.xp).toEqual(haul.xp);
    expect(again.r.fighter.worn).toEqual(r.fighter.worn);
  });
  it('names the smith the first time the bag is full, and after that only that it is', async () => {
    const { visit, haul, notes, r, run } = await open(), { gear } = visit; gear.worn.coat = { id: 80, base: 'post-coat', grade: 0, level: 1 };
    for (let i = 0; i < ROOM; i++) gear.bag.push({ id: 100 + i, base: 'post-coat', grade: 0, level: 1 });
    for (const id of [201, 202]) { haul.finds({ id, base: 'post-coat', grade: 0, level: 1 }, r.hero.pos); run(8); }
    expect(notes.flatMap((n) => (n.type === 'say' && n.text.startsWith('Bag full') ? [n.text] : []))).toEqual([FULL, 'Bag full. Taken apart']);
  });
  it('shows him his bag, says what is better, and lets him put it on and take the rest apart', async () => {
    const { visit, mmo, r, run } = await open(), { gear } = visit; gear.worn.coat = { id: 91, base: 'post-coat', grade: 0, level: 1 }; gear.bag.push({ id: 92, base: 'plate-coat', grade: 2, level: 1 }, { id: 93, base: 'post-coat', grade: 0, level: 1 }); run(0.1);
    expect(mmo.worn.coat).toMatchObject({ name: 'Plain post coat', quality: 0, does: '+4 health' }); expect(mmo.bag.map((b) => [b.name, b.better, b.than])).toEqual([['Master plated coat', 1, '9 more health'], ['Plain post coat', 0, 'The same']]);
    const full = r.fighter.maxHp; expect(mmo.wear!(92)).toBe(true); expect(mmo.wear!(92)).toBe(false); expect(r.fighter.maxHp).toBe(full + 13); expect(mmo.salvage!(93)).toBe(true); run(0.1); expect(mmo.worn.coat!.id).toBe(92); expect(mmo.bag.map((b) => b.id)).toEqual([91]); expect(mmo.parts).toBe(1);
  });
  it('lays nothing nearer to an edge than 0.8 m, nor off it, wherever the man went over', async () => {
    const { r, haul, visit, run } = await open(), { phys } = r.fight; phys.movePlatform(phys.platform([{ x: 0, y: 200, z: 0, hx: 2, hy: 0.5, hz: 5 }]), 0, 0, 0);
    phys.step(); r.hero.teleport({ x: 1.6, y: 200.55, z: 4 }); run(0.3);
    for (const p of [[6, 190, 0], [1.9, 200.5, 4.9], [-1.95, 200.5, -4.8], [0, 200.5, 0], [-9, 180, -9]] as const) {
      const at = (haul as unknown as { lies(p: object): { x: number; y: number; z: number } }).lies({ x: p[0], y: p[1], z: p[2] }); expect(Math.abs(at.x)).toBeLessThanOrEqual(1.21); expect(Math.abs(at.z)).toBeLessThanOrEqual(4.21); expect(at.y).toBeCloseTo(200.5, 1);
    }
    expect(visit.gear.dry).toBe(0);
  });
  it('never lets a bow fall, and never leaves anything behind', async () => {
    const { visit, haul, run, man, falls } = await open('m3'); for (let i = 0; i < 30; i++) falls(man(-6 - (i % 5)));
    run(0.1); const n = haul.fallen.length; expect(n).toBeGreaterThan(2); haul.leaves(); expect(haul.fallen).toEqual([]);
    const all = [...Object.values(visit.gear.worn), ...visit.gear.bag]; expect(all.length).toBe(n); expect(all.some((i) => i!.base === 'tram-bow' || i!.base === 'visor-bow')).toBe(false);
  });
  it('begins the first mission at level 1, lends the levels of a later one opened directly, and takes them back', async () => {
    const s = shelf(), at = (id: string, more = 0) => { const v = new Visit(new City(s), s), h = new Haul(v, v.quests.book.get(id)!), was = [v.earner.person.level, v.earner.person.xp]; void h; v.earner.take({ xp: more, coins: 0 }); v.keep(); return was; };
    expect(at('m1')).toEqual([1, 0]); expect(at('m6', 100)).toEqual([6, 0]); expect(at('m6'), 'the same one again').toEqual([6, 100]); expect(at('m3'), 'an earlier one').toEqual([3, 0]);
    expect(at('m1', toNext(1) + 100), 'what he earned is his').toEqual([1, 100]); expect(at('m2')).toEqual([2, 200]); expect(at('m4', 50)).toEqual([4, 0]); expect(at('m5')[0]).toBe(5); expect(at('m1')).toEqual([2, 250]);
  });
  it('leaves him for good the level that a finished mission ends with, and takes it back from one he left', async () => {
    const s = shelf(), at = (id: string) => { const v = new Visit(new City(s), s), h = new Haul(v, v.quests.book.get(id)!); return { v, h }; };
    at('m4').v.keep(); expect(at('m1').h.level, 'left').toBe(1); const { v } = at('m4'); ends(v, 'm4'); v.keep(); const now = v.earner.person.level; expect(now, 'the level it lent him, and not one more').toBe(4); for (const id of ['m1', 'm3', 'm4']) expect(at(id).v.earner.person.level, id).toBe(now);
  });
  it('says once that a level is lent, and never that he is a level he may not keep', async () => {
    const { haul, notes, visit, run, man, falls } = await open('m4'), says = (): string[] => notes.flatMap((n) => (n.type === 'say' ? [n.text] : [])); run(0.5); expect(says()).toEqual(['Level 4 for this mission. Finish it to keep it']);
    visit.earner.take({ xp: toNext(4) + 200, coins: 0 }); falls(man()); run(1); expect(haul.level).toBe(5); expect(says()).toContain('Level 5 for this mission'); expect(notes.some((n) => n.type === 'level')).toBe(false);
    ends(visit, 'm4'); run(1); const said = notes.filter((n) => n.type === 'level').map((n) => (n as { level: number }).level); expect(said.length ? said.at(-1) : Number(/\d+/.exec(says().at(-1)!)![0])).toBe(visit.earner.person.level);
  });
  it('hears nothing of the quests any more once its stay is over', async () => {
    const { visit, haul } = await open('m1'), ears = (visit.quests as unknown as { ears: unknown[] }).ears, was = ears.length; haul.ends(); expect(ears.length).toBe(was - 1); haul.ends(); expect(ears.length).toBe(was - 1);
  });
  it('lets a rare in the street leave what he is known for, once', async () => {
    const { visit, haul, r } = await open('m3', shelf()); haul.free = true; const kills = (): void => { const f = r.fight.spawn('cleaver_boy', 2, { x: 0, y: 50, z: -4 }, { variant: 'night_porter' }); expect(f.rare).toBe(true); f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 }); };
    kills(); expect(haul.fallen.map((x) => x.item.base)).toEqual(['conductor-coat']); kills(); expect(haul.fallen.filter((x) => x.item.base === 'conductor-coat').length).toBe(1); expect(visit.gear.rewards).toEqual(['night-porter']);
  });
  it('lets a rare with a mind of its own leave its thing too, also when it gives up instead of falling, and pays for it once', async () => {
    const { visit, haul, r } = await open('m3', shelf()); haul.free = true; const kills = (rare: boolean): void => { const f = r.fight.spawn('cleaver_boy', 2, { x: 0, y: 50, z: -4 }, { own: { ...OWN.baton!, leaves: 'soft-shoes' }, rare }); f.hit({ amount: 5, poise: 0, knock: 0, heavy: false, dx: 0, dz: -1 }); quits(f); };
    kills(false); expect(visit.gear.rewards, 'only the rare one').toEqual([]); const had = visit.earner.total; kills(true); expect(visit.earner.total).toBeGreaterThan(had); expect(haul.fallen.filter((x) => x.item.base === 'soft-shoes').length).toBe(1); kills(true); expect(visit.gear.rewards).toEqual(['soft-shoes']);
  });
  it('lays the named thing a story pays before him, once, and it is still his after the page has closed', async () => {
    const s = shelf(), { visit, haul, run } = await open('m3', s); expect(haul.reward('no-such-thing')).toBe(false); expect(haul.reward('steel-shoulder-plate')).toBe(true); expect(haul.reward('steel-shoulder-plate')).toBe(false); run(1);
    const has = (v: Visit): number => [...Object.values(v.gear.worn), ...v.gear.bag].filter((i) => i?.base === 'steel-shoulder-plate').length; expect(has(visit)).toBe(1); visit.keep(); const again = await open('m3', s); expect(has(again.visit)).toBe(1); expect(again.haul.reward('steel-shoulder-plate')).toBe(false);
  });
  it('gives the oiled umbrella once, for the slot of small things he carries', () => {
    const g = newGear(), thing = reward(g, 'oiled-umbrella')!; expect(BASES[thing.base]).toMatchObject({ slot: 'module', name: 'Oiled umbrella' }); expect(thing).toMatchObject({ grade: 2, level: 4 }); expect(reward(g, 'oiled-umbrella')).toBeNull(); stow(g, thing); wear(g, thing.id); expect(wornOf(g, 4).luck).toBeGreaterThan(0);
    const coat = reward(g, 'nine-pocket-coat')!; expect(BASES[coat.base]).toMatchObject({ slot: 'coat', name: 'Nine-pocket coat' }); expect(coat).toMatchObject({ grade: 2, level: 8 }); expect(reward(g, 'nine-pocket-coat')).toBeNull();
  });
  it('gives the soft shoes once: boots of level 5 with the breath of such boots', () => {
    const g = newGear(), shoes = reward(g, 'soft-shoes')!; expect(BASES[shoes.base]).toMatchObject({ slot: 'boots', name: 'Soft shoes' }); expect(shoes).toMatchObject({ grade: 2, level: 5 }); expect(reward(g, 'soft-shoes')).toBeNull(); expect(canDiscard(shoes)).toBe(false);
    stow(g, shoes); wear(g, shoes.id); expect(wornOf(g, 5).breath).toBeGreaterThan(0);
  });
  it('tells him of a level that came with the end of a mission where he stands next, and once', async () => {
    const s = shelf(), v = new Visit(new City(s), s), h = new Haul(v, v.quests.book.get('m1')!); void h; ends(v, 'm1'); v.keep(); expect(v.earner.person.level).toBe(2);
    const street = async (): Promise<number[]> => { const after = new Visit(new City(s), s), x = new Haul(after, { ...after.quests.book.get('m1')!, id: 'city', level: 1 }), r = await ring({ level: 1 }), said: number[] = []; x.on((e) => { if (e.type === 'level') said.push(e.level); }); x.free = true; x.joins(r.fight); for (let i = 0; i < 300; i++) x.tick(1 / 60); expect(x.level).toBe(2); after.keep(); return said; };
    expect(await street()).toEqual([2]); expect(await street()).toEqual([]);
  });
  it('lets nobody leave a mission, finished or not, below the level he came with', async () => {
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']) for (const done of [false, true]) {
      const s = shelf(), v0 = new Visit(new City(s), s); Object.assign(v0.earner.person, { level: 3, xp: 40, lent: { xp: 0, level: 1 } }); v0.keep(); const v = new Visit(new City(s), s), h = new Haul(v, v.quests.book.get(id)!); void h;
      if (done) ends(v, id); v.keep(); const after = new Visit(new City(s), s), street = new Haul(after, { ...after.quests.book.get('m1')!, id: 'city', level: 1 }); expect(street.level, `${id} ${done}`).toBeGreaterThanOrEqual(3); expect(after.earner.total).toBeGreaterThanOrEqual(v0.earner.total);
    }
  });
  it('takes the levels back from a save that does not say they were lent, and leaves him those he played for', async () => {
    const s = shelf(), v = new Visit(new City(s), s), p = v.earner.person; Object.assign(p, { level: 6, xp: 0, lent: null }); v.keep(); expect(new Haul(new Visit(new City(s), s), v.quests.book.get('m1')!).level).toBeLessThanOrEqual(2);
    Object.assign(p, { level: 2, xp: 30, lent: null, told: 2 }); expect([new Haul(v, v.quests.book.get('m2')!).level, p.xp]).toEqual([2, 30]);
  });
  it('holds him to the mission\'s own level in the fight, or one over it', async () => {
    const { visit, haul, r } = await open('m3'); expect(r.fighter.level).toBe(3); expect(visit.earner.person.level).toBe(3);
    const s = shelf(), high = new Visit(new City(s), s); high.earner.person.level = 9; const h = new Haul(high, high.quests.book.get('m1')!); expect([h.level, h.fights]).toEqual([9, 2]); const q = await ring({ level: 1 }); h.joins(q.fight); expect([q.fighter.level, q.fighter.skilled, q.fighter.ultimate !== null]).toEqual([2, 9, true]); expect(haul.fights).toBe(3);
  });
});
