import { describe, expect, it } from 'vitest';
import { OWN } from '../../src/foes/kinds';
import { send } from '../../src/foes/kinds/index';
import { quits } from '../../src/foes/mind';
import { schoolOf, type School } from '../../src/moves/school';
import part from '../../src/zone/open/school';
import type { Zone } from '../../src/zone/open';
import { headFight } from '../../src/zone/heads';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const visitOf = (s: Shelf): Visit => new Visit(new City(s), s);
/** Mrs Yiu, for the time being in the shape of a senior: nobody has built her yet. `linked`: her fight is said to be a head's */
async function meet(s: Shelf, linked = true) {
  const visit = visitOf(s), school = schoolOf(visit, () => true), r = await ring({ at: { x: 0, y: 50, z: 6 } }), her = send(r.fight, OWN.senior.id, 5, { x: 0, y: 50, z: 0 }), learned: string[] = [];
  school.onLearn((e) => learned.push(e.move.id)); visit.onHead((id) => school.head(id));
  if (linked) headFight(r.fight, visit, her, 'yiu');
  return { visit, r, her, learned, blow: () => { her.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 }); r.run(0.1); } };
}
describe('a head of a district', () => {
  it('is in his save the moment she is beaten, and the page may close right after', async () => {
    const s = shelf(), a = await meet(s); a.blow();
    // (nothing is kept here by hand: the save is read as it lies)
    const again = visitOf(s);
    expect(again.won.heads).toEqual(['yiu']); expect(a.learned).toEqual(['sink']); expect(schoolOf(again, () => true).knows('sink')).toBe(true);
    // the known bad one: the same fight, and nobody said that it is a head's
    const t = shelf(), b = await meet(t, false); b.blow(); b.visit.keep();
    expect(visitOf(t).won.heads).toEqual([]); expect(schoolOf(visitOf(t), () => true).knows('sink')).toBe(false);
  });
  it('counts when she yields, and not when she only loses sight of him', async () => {
    const s = shelf(), a = await meet(s);
    a.r.fight.emit({ type: 'give_up', foe: a.her }); expect(visitOf(s).won.heads).toEqual([]);
    quits(a.her); a.r.run(0.1); expect(visitOf(s).won.heads).toEqual(['yiu']);
  });
  it('teaches only where he is: a street he has left hears of nothing any more, and nothing keeps it', async () => {
    const v = visitOf(shelf()), had = () => { const { ears } = v.quests as unknown as { ears: unknown[] }, { headEars } = v as unknown as { headEars: unknown[] }; return [ears.length, headEars.length]; }, before = had(), told: string[] = [];
    const comes = async (name: string) => { const { fight } = await ring({ at: { x: 0, y: 50, z: 6 } }), run = part.begin({ fight, visit: v, calm: true } as unknown as Zone), knows = (fight.moves as unknown as { knows: School }).knows; knows.onLearn(() => told.push(name)); return run!; };
    const first = await comes('first'); expect(had()).toEqual(before.map((n) => n + 1)); first.end(); (await comes('second')).end(); expect(had()).toEqual(before);
    await comes('third'); v.beatHead('yiu'); expect(told).toEqual(['third']);
  });
  it('is there once, however often he comes back, and one whose move is not made yet is written all the same', () => {
    const s = shelf(), v = visitOf(s);
    expect([v.beatHead('luk'), v.beatHead('luk')]).toEqual([true, false]);
    expect(visitOf(s).won.heads).toEqual(['luk']);
  });
});
