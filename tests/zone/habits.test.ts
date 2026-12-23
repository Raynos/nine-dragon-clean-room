// What he does in a fight, counted for good (src/zone/habits.ts), and that a save from before it opens as it always did.
import { describe, expect, it } from 'vitest';
import type { Action } from '../../src/core/input';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { Habits, HOLDS, most } from '../../src/zone/habits';
import { Haul } from '../../src/zone/haul';
import habitsPart, { type HabitsSave } from '../../src/zone/parts/habits';
import person from '../../src/zone/parts/person';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

async function fights(knows: readonly string[] = []) {
  const r = await ring({ level: 6 }), save: HabitsSave = { did: {} }, by = new Habits(save, r.fight), run = (secs: number): void => { r.run(secs, () => { by.tick(r.hand.heldFor('parry')); r.fighter.hp = r.fighter.maxHp; return false; }); };
  if (knows.length) { r.fight.moves = new Moves(r.fight, { does: (id) => knows.includes(id) }); run(M.tick); }
  const tap = (a: Action, wait = 0.8): void => { r.hand.tap(a); run(wait); }; return { r, save, run, tap };
}
const box = (): Shelf & { in: Map<string, string> } => { const m = new Map<string, string>(); return { in: m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };

describe('what he does in a fight is counted', () => {
  it('nothing while nobody is after him, and then each thing under its own name', async () => {
    const { r, save, run, tap } = await fights(); tap('attack'); tap('jump', 1.2); expect(save.did).toEqual({});
    r.face(['cleaver_boy'], 12)[0]!; run(M.tick);
    tap('attack', 0.4); tap('attack', 0.4); tap('attack', 1); tap('heavy', 1.2); expect(save.did).toMatchObject({ cut: 2, thrust: 1, heavy: 1 });
    tap('jump', 1.2); expect(save.did.jump).toBe(1);
    for (const [x, y, way] of [[-1, 0, 'left'], [1, 0, 'right'], [0, -1, 'back']] as const) { r.hand.move.x = x; r.hand.move.y = y; tap('dodge', 0.9); r.hand.move.x = r.hand.move.y = 0; run(1); expect(save.did[`dodge-${way}`], way).toBe(1); }
    tap('parry'); const taps = save.did.parry ?? 0; expect(taps).toBeGreaterThan(0); expect(save.did.hold).toBeUndefined(); r.hand.press('parry'); run(HOLDS + 0.5); r.hand.release('parry'); run(0.3); expect(save.did.hold).toBe(1);
  });
  it('hears of the lessons, once each', async () => {
    const { r, save, run } = await fights(['yoke']); r.face(['cleaver_boy'], 12); run(M.tick); (r.fight.moves as Moves).did('yoke'); expect(save.did).toEqual({ 'lesson-yoke': 1 });
  });
  it('knows what he does most', () => { expect(most({ did: { cut: 9, jump: 2, hook: 9, heavy: 4 } })).toEqual([['cut', 9], ['hook', 9], ['heavy', 4]]); expect(most({ did: {} })).toEqual([]); });
  it('lies in the save: an old one without it opens with all it had, and a broken one counts from nothing', async () => {
    const s = box(); { const v = new Visit(new City(s), s); v.earner.person.level = 7; v.keep(); }
    for (const [k, raw] of s.in) { const f = JSON.parse(raw) as { parts: Record<string, unknown> }; delete f.parts.habits; s.in.set(k, JSON.stringify(f)); }
    const v = new Visit(new City(s), s); expect(v.file.isNew).toBe(false); expect(v.file.hero.get(person).level).toBe(7); expect(v.file.hero.get(habitsPart)).toEqual({ did: {} });
    const r = await ring({ level: 7 }), haul = new Haul(v, v.quests.book.get('m1')!); haul.joins(r.fight); r.face(['cleaver_boy'], 12); r.run(M.tick); r.hand.tap('attack'); r.run(0.5, () => { haul.tick(M.tick); return false; }); v.keep();
    expect(new Visit(new City(s), s).file.hero.get(habitsPart).did.cut).toBe(1);
    expect(habitsPart.read({ did: { cut: 3, jump: 'many', hook: -1, heavy: 1.5 } })).toEqual({ did: { cut: 3 } }); expect(habitsPart.read(null)).toEqual({ did: {} });
  });
});
