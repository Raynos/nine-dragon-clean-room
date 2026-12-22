import { describe, expect, it } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { send } from '../../src/foes/kinds';
import { SLOTS } from '../../src/game/items';
import { Mmo, type Note } from '../../src/mmo/state';
import { Haul, type HaulEvent } from '../../src/zone/haul';
import { board } from '../../src/zone/haul-board';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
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

describe('what a mission brings him', () => {
  it('makes him level 2 in the first mission, once the last of the men is down and not before', async () => {
    const { r, visit, haul, log, notes, mmo, run, man, falls } = await open(), all = Array.from({ length: 19 }, (_, i) => man(-6 - i * 0.7));
    for (const f of all.slice(0, 18)) falls(f); r.fighter.hp = 40; run(0.2);
    expect(visit.earner.person.level).toBe(2); expect([haul.level, r.fighter.level, haul.share]).toEqual([1, 1, 1]); expect(r.fighter.hp).toBeLessThan(60);
    falls(all[18]); run(1);
    expect(haul.level).toBe(2); expect(r.fighter.level).toBe(2); expect(r.fighter.hp).toBe(r.fighter.maxHp);
    expect(log.filter((e) => e.type === 'level')).toEqual([{ type: 'level', level: 2, learns: ['Rising Cut'] }]);
    expect(mmo.level).toBe(2); expect(notes.some((n) => n.type === 'level' && n.level === 2)).toBe(true); expect(notes.filter((n) => n.type === 'xp').reduce((n, x) => n + (x as { amount: number }).amount, 0)).toBe(600 + 3 * 5);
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
  it('never lets a bow fall, and never leaves anything behind', async () => {
    const { visit, haul, run, man, falls } = await open('m3'); for (let i = 0; i < 30; i++) falls(man(-6 - (i % 5)));
    run(0.1); const n = haul.fallen.length; expect(n).toBeGreaterThan(2); haul.settles(); expect(haul.fallen).toEqual([]);
    const all = [...Object.values(visit.gear.worn), ...visit.gear.bag]; expect(all.length).toBe(n); expect(all.some((i) => i!.base === 'tram-bow' || i!.base === 'visor-bow')).toBe(false);
  });
  it('holds him to the mission\'s own level in the fight, or one over it', async () => {
    const { visit, haul, r } = await open('m3'); expect(r.fighter.level).toBe(3); expect(visit.earner.person.level).toBe(3);
    const s = shelf(), high = new Visit(new City(s), s); high.earner.person.level = 9; const h = new Haul(high, high.quests.book.get('m1')!); expect([h.level, h.fights]).toEqual([9, 2]); expect(haul.fights).toBe(3);
  });
});
