// What fresh reviewers found, one after the other, and may not find again (reviews r1a and on).
import { beforeAll, describe, expect, it } from 'vitest';
import { Hints } from '../../src/game/hints';
import { testSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { MAIN } from '../../src/quests/main';
import { LINE_ID } from '../../src/world/open-rides';
import { beginSunny, type Sunny } from './sunny';

beforeAll(async () => { await beginSunny(1); }, 180000);
async function at(quest: string, text: string, seed: string, p?: { x: number; y: number; z: number }): Promise<Sunny> {
  const save = testSave(quest)!, n = MAIN.find((q) => q.id === quest)!.steps.findIndex((s) => s.text === text);
  expect(n, text).toBeGreaterThanOrEqual(0);
  save.quests.on[quest] = n; if (p) save.spot.at = p;
  return beginSunny(seed, { save });
}
const calm = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false, peek: () => false } as never;
const run = (s: Sunny, secs: number, each: () => void = () => {}, done: () => boolean = () => false): number => { const t = s.game.time; while (s.game.time - t < secs && !done()) { each(); s.game.tick(calm, s.bot.look); } return s.game.time - t; };

describe('a foe a quest sent', () => {
  const hawk = async (seed: string): Promise<Sunny> => { const s = await at('rats-go-up', 'Stop the Neon Hawk', seed, { x: -131, y: 205, z: -26 }); const t = s.game.log.tracked()!.step.goal as { den: string }, p = s.game.at(t.den as never); s.hero.teleport({ x: p.x - 5, y: p.y + 0.1, z: p.z }); run(s, 4, () => {}, () => s.game.fight.foes.some((f) => f.kind.id === 'neon_hawk' && f.awake)); return s; };
  it('follows the hero as far as the fight goes, and never goes home out of a fight', async () => {
    const s = await hawk('drift'), g = s.game, f = g.fight, h = f.foes.find((x) => x.kind.id === 'neon_hawk')!, home = { ...h.pos }; let gave = 0, far = 0;
    f.on((e) => { if (e.type === 'give_up') gave++; });
    h.hp = Math.round(h.maxHp * 0.08);
    // out to the very end of the gas main, where he was lost, and then down into the street, from where it is 160 m back
    const top = h.pos.y, way = [[-150, top, -26], [-170, top, -26], [-178, top, -25], [-125, 187, -19]].map(([x, y, z]) => g.nav.nearest({ x, y, z }, 4)!);
    for (const p of way) { f.fighter.hp = f.fighter.maxHp; s.hero.teleport({ ...p, y: p.y + 0.1 }); run(s, 9, () => { f.fighter.hp = f.fighter.maxHp; far = Math.max(far, Math.hypot(h.pos.x - home.x, h.pos.z - home.z)); }); }
    expect([gave, f.foes.includes(h), h.hp <= h.maxHp * 0.08 + 1], `he came ${far.toFixed(0)} m`).toEqual([0, true, true]);
    expect(far).toBeGreaterThan(35);
  });
  it('is as hurt as it was when the hero comes back from far away', async () => {
    const s = await hawk('back'), g = s.game, f = g.fight, h = f.foes.find((x) => x.kind.id === 'neon_hawk')!, p = { ...s.hero.pos };
    h.hp = Math.round(h.maxHp * 0.4);
    s.hero.teleport({ x: -113, y: 194.1, z: 110 }); run(s, 60, () => {}, () => !f.foes.includes(h));
    expect(f.foes.includes(h)).toBe(false);
    s.hero.teleport(p); run(s, 5, () => {}, () => f.foes.some((x) => x.kind.id === 'neon_hawk'));
    const again = f.foes.find((x) => x.kind.id === 'neon_hawk')!;
    expect(again.hp / again.maxHp).toBeCloseTo(0.4, 1);
  });
  it('stays beaten when the hero falls', async () => {
    const s = await at('doors-that-stick', 'Clear the Golden Carp Boys out of the Tower Yard', 'fell'), g = s.game, f = g.fight, p = g.at('through-tower-station:toll-yard');
    s.hero.teleport({ x: p.x + 4, y: p.y + 0.1, z: p.z }); run(s, 4, () => {}, () => f.foes.filter((x) => x.awake).length >= 3);
    const all = f.dens.of('through-tower-station:toll-yard').length;
    (f.foes[0] as unknown as { die(c: string): void }).die('melee'); run(s, 0.5);
    f.fighter.hp = 0; f.fighter.alive = false;
    run(s, 8, () => {}, () => !f.fighter.down); s.hero.teleport({ x: p.x + 12, y: p.y + 0.1, z: p.z }); run(s, 3);
    expect(f.dens.of('through-tower-station:toll-yard').filter((x) => x.alive).length).toBe(all - 1);
  });
});

describe('the train says "your stop"', () => {
  it('at the stop of the quest and at no other, with the side of the door, and waits there', async () => {
    const s = await at('every-lantern-leans', 'Take the train to West Market', 'stops'), g = s.game, r = s.rides.get(LINE_ID), hints = new Hints(g), calls: string[] = [];
    run(s, 120, () => {}, () => r.at !== null && r.spec.stops[r.at].id === 'Through-Tower Station');
    // (aboard, and there they stay)
    const car = r.cars[1].pose; s.hero.teleport({ x: car.x, y: car.y + 0.3, z: car.z });
    let waited = 0;
    run(s, 420, () => { hints.tick(); const id = r.at === null ? null : r.spec.stops[r.at].id; if (id === 'West Market') waited += M.tick; const h = hints.now; if (h?.id === 'out') { const key = `${id}: ${(h.touch as (x: typeof g) => string)(g)}`; if (!calls.includes(key)) calls.push(key); } }, () => waited > 30);
    expect(waited, 'it waits').toBeGreaterThan(30);
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(c).toMatch(/^West Market: Your stop\. The door is (on the (left|right)|straight ahead|behind you)$/);
    run(s, 240, () => { hints.tick(); const id = r.at === null ? null : r.spec.stops[r.at].id; if (id && id !== 'West Market') expect(hints.now?.id, id).not.toBe('out'); }, () => r.at !== null && r.spec.stops[r.at].id !== 'West Market' && waited < 0);
    expect(g.missed === null || g.missed === 'West Market').toBe(true);
  });
});
