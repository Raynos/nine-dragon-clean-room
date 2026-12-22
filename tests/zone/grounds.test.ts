import { describe, expect, it } from 'vitest';
import { OWN } from '../../src/foes/kinds';
import type { Foe } from '../../src/foes/foe';
import { Mmo, type Note } from '../../src/mmo/state';
import { GROUND } from '../../src/one/m3/ground';
import { Grounds, type Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import { board } from '../../src/zone/haul-board';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const man = (x: number, z: number) => ({ kind: 'cleaver_boy' as const, own: OWN.baton, at: { x, y: 0, z } });
/** a camp of two in front of him, a rare behind him, and two contracts */
const at = (p: { x: number; y: number; z: number }): Ground => ({
  id: 'g', name: 'Somewhere', levels: [3, 4],
  camps: [{ id: 'g.camp', name: 'Camp', level: 3, respawn: 20, mark: { ...p, z: p.z - 9 }, box: { min: { x: p.x - 3, y: p.y - 1, z: p.z - 11 }, max: { x: p.x + 3, y: p.y + 2, z: p.z - 7 } }, foes: [man(p.x, p.z - 9), man(p.x + 1.5, p.z - 9)].map((f) => ({ ...f, at: { ...f.at, y: p.y } })) }],
  rare: { id: 'g-rare', from: 0, to: 24, days: 10, at: ['a'], level: 4, foe: { kind: 'cleaver_boy', variant: 'night_porter' }, spots: { a: { ...p, z: p.z + 9.5 } } },
  jobs: [{ id: 'g.two', name: 'Two', text: 'Beat two', of: 2, counts: (f) => f.den === 'g.camp', at: p }, { id: 'g.rest', name: 'More', text: 'Beat nine', of: 9, counts: () => true, at: p }],
});
async function open(s = shelf()) {
  const visit = new Visit(new City(s), s), haul = new Haul(visit, visit.quests.book.get('m3')!), mmo = new Mmo(), notes: Note[] = [], r = await ring({ level: 3 }), writes = board(haul, mmo); mmo.on((n) => notes.push(n));
  const g = new Grounds(at({ ...r.hero.pos }), r.fight, visit, haul, mmo); haul.joins(r.fight);
  const run = (secs: number) => r.run(secs, () => { r.fighter.hp = r.fighter.maxHp; haul.tick(1 / 60); visit.city.tick(1 / 60); g.tick(1 / 60); writes(); return false; }), camp = (): readonly Foe[] => r.fight.dens.of('g.camp');
  const falls = (f: Foe): void => { f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); };
  return { s, visit, haul, mmo, notes, r, g, run, camp, falls };
}

describe('the street once its mission is over', () => {
  it('pays for a camp and a contract, keeps the camp empty, and fills it again behind his back', async () => {
    const { visit, mmo, notes, r, run, camp, falls, haul } = await open(); run(0.5);
    expect(camp().length).toBe(2); expect(mmo.zone).toBe('Somewhere'); expect(mmo.tasks[0]).toMatchObject({ name: 'Two', lines: [{ have: 0, of: 2 }] }); expect(mmo.marks.map((m) => m.kind)).toEqual(['camp', 'rare']);
    const had = visit.earner.total; for (const f of [...camp()]) falls(f); run(1.5);
    expect(notes.filter((n) => n.type === 'task').map((n) => [n.name, n.what])).toEqual([['Two', 'new'], ['Two', 'done'], ['More', 'new']]); expect(notes.some((n) => n.type === 'xp' && n.from === 'Contract: Two')).toBe(true);
    expect(visit.earner.total - had).toBeGreaterThan(2 * 20); expect(haul.free).toBe(true); expect(mmo.marks[0].back).toBeGreaterThan(15);
    r.look.yaw = 0; run(30); expect(camp().length, 'he looks at the place').toBe(0);
    r.look.yaw = Math.PI; run(1); expect(camp().length, 'behind his back').toBe(2); expect(mmo.marks[0].back).toBeUndefined();
  });
  it('knows on the next visit which camp is empty, how far the contract is, and that the rare is taken', async () => {
    const one = await open(); one.run(0.5); one.falls(one.camp()[0]); for (const f of [...one.r.fight.foes]) if (f.rare) one.falls(f); one.run(0.2); one.visit.keep();
    expect(one.visit.won.rares).toEqual(['g-rare']); const two = await open(one.s); two.run(0.5);
    expect(two.camp().length).toBe(1); expect(two.mmo.tasks[0]).toMatchObject({ name: 'Two', lines: [{ have: 1, of: 2 }] }); expect(two.r.fight.foes.some((f) => f.rare)).toBe(false); expect(two.mmo.marks.map((m) => m.kind)).toEqual(['camp']);
  });
  it('has an elite worth five in the stair street, and contracts that can all be done there', () => {
    const { camps, jobs } = GROUND; expect(camps.map((c) => c.foes.filter((f) => f.own?.elite).length)).toEqual([0, 1]);
    const foes = camps.flatMap((c) => c.foes.map((f) => ({ den: c.id, rank: f.own?.elite ? 'elite' : 'common' }) as unknown as Foe));
    for (const j of jobs.slice(0, 2)) expect(foes.filter((f) => j.counts(f)).length, j.name).toBe(j.of);
  });
});
