import { describe, expect, it } from 'vitest';
import { GAMES, House, LEAST, type Game } from '../../src/life/house';
import { SPECS } from '../../src/life/dice-table';
import { seatOf } from '../../src/life/table-look';
import { GROUND } from '../../src/night/ground';
import { Clock } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import nightPart from '../../src/zone/parts/night';
import personPart from '../../src/zone/parts/person';

describe('a night at a table', () => {
  it.each(['dice', 'beads'] as const)('at %s never costs more than it says he can still lose, and that is a fifth of his purse', (id) => {
    for (let n = 0; n < 40; n++) {
      const e = new Earner(personPart.fresh()); e.take({ xp: 0, coins: 200 }); const game = GAMES.get(id)!, came = e.person.coins, night = { ...nightPart.fresh(), dice: 77 + n }, h = new House(night, e, new Clock({ t: 0, seed: 1 } as never)); expect(h.no()).toBeNull();
      for (let i = 0; i < 400 && !h.no(); i++) {
        const left = h.left, had = e.person.coins, pick = SPECS[id].picks[i % 2]![0], most = h.most(game.best(pick)); if (most < LEAST) break;
        const r = h.bet(game, pick, Math.min(20, most)); expect(typeof r).toBe('object'); expect(had - e.person.coins).toBeLessThanOrEqual(left); if (typeof r === 'object') expect(SPECS[id].shows(r.thrown as never)).not.toContain('undefined');
      }
      expect(came - e.person.coins).toBeLessThanOrEqual(Math.floor(came / 5)); expect(e.person.coins - came).toBeLessThanOrEqual(Math.floor(came / 5) * 2);
    }
  });
  it('knows the pays it writes on its buttons', () => { for (const s of Object.values(SPECS)) for (const [id, , pays] of s.picks) expect([id, pays.includes(`${GAMES.get(s.id)!.best(id)} to 1`)]).toEqual([id, true]); });
});
describe('where the tables stand', () => {
  const at = GROUND.tables![0]!.spot;
  it('seats him on the side he comes from, with his face to the table', () => {
    for (const t of [{ ...at, turn: 0 }, at]) { const s = seatOf(t); expect(s.at.x + Math.sin(s.facing) * 0.86).toBeCloseTo(t.at.x); expect(s.at.z + Math.cos(s.facing) * 0.86).toBeCloseTo(t.at.z); }
    expect(seatOf(at).at.z).toBeLessThan(at.at.z);
  });
  it('lets him look at one die once a night, and it is a true one', () => {
    const e = new Earner(personPart.fresh()); e.take({ xp: 0, coins: 200 }); const time = { t: 0, seed: 1 }, clock = new Clock(time as never), night = { ...nightPart.fresh(), dice: 5 }, h = new House(night, e, clock), dice = GAMES.get('dice')! as Game<readonly number[]>;
    const seen = h.look(dice)!; expect(seen).toHaveLength(3); expect(h.looks).toBe(false); expect(h.look(dice)).toBeNull();
    // (closing the page gives him no other look, and no other dice)
    const again = new House(nightPart.read(JSON.parse(JSON.stringify(night))), e, clock); expect(again.look(dice)).toBeNull(); const r = again.bet(dice, 'big', LEAST); expect(typeof r === 'string' ? r : r.thrown).toEqual(seen);
    // (nor does a man look who has too little to bet)
    const poor = new Earner(personPart.fresh()); poor.person.coins = 0; expect(new House(nightPart.fresh(), poor, clock).look(dice)).toBeNull();
  });
});
