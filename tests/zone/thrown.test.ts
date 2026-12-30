// What somebody throws into a head's fight until his gang is beaten (src/zone/thrown.ts), and that every camp the story names for it (story/crews.json) is in the city.
import { describe, expect, it } from 'vitest';
import crews from '../../story/crews.json';
import { CAMPS } from '../../src/districts/night-market/camps';
import type { Ground } from '../../src/zone/grounds';
import { THROWN, Thrown, ThrownView, type Throws } from '../../src/zone/thrown';
import { yard } from '../foes/yard';

const Y = 50;
async function under(how: Partial<Throws> = {}) {
  const r = await yard({ level: 5, seed: 3, at: { x: 0, y: Y, z: 4 } }), foe = r.fight.spawn('cleaver_boy', 5, { x: 0, y: Y, z: -6 }, {} as never); foe.hold(1e9);
  const said: { type: string; found: boolean }[] = [], it = new Thrown(r.fight, foe, { from: () => ({ x: 0, y: Y + 6, z: -4 }), ...how, on: (e) => said.push(e) }), goes = (secs: number, each?: () => void): void => { r.run(secs, () => { it.tick(1 / 60); each?.(); return false; }); };
  return { r, foe, it, said, goes };
}
describe('what is thrown into a fight', () => {
  for (const straight of [false, true]) {
    it(`${straight ? 'a bolt' : 'a sack'} says where it goes, finds whoever stays there, and nobody who steps aside`, async () => {
      const a = await under({ straight }); a.goes(THROWN.first + 0.1); expect(a.said.map((e) => e.type)).toEqual(['comes']); const hp = a.r.fighter.hp; a.goes(THROWN.warns + 0.1); expect(a.said.at(-1)).toMatchObject({ type: 'lands', found: true }); const cost = (hp - a.r.fighter.hp) / a.r.fighter.maxHp; expect(cost).toBeGreaterThan(0.01); expect(cost).toBeLessThan(0.08);
      const b = await under({ straight }); b.goes(THROWN.first + 0.1); b.r.hero.teleport({ x: 1.6, y: Y, z: 4 }); b.goes(THROWN.warns + 0.1); expect(b.said.at(-1)).toMatchObject({ type: 'lands', found: false }); expect(b.r.fighter.hp).toBe(b.r.fighter.maxHp);
    });
  }
  it('never takes the last of his health, and stops when the head is beaten', async () => {
    const a = await under(); a.r.fighter.hp = 3; a.goes(40, () => { a.r.fighter.hp = Math.min(a.r.fighter.hp, 3); }); expect(a.r.fighter.alive).toBe(true); expect(a.r.fighter.hp).toBeGreaterThan(0);
    const n = a.said.length; (a.foe as { yielded: boolean }).yielded = true; a.goes(20); expect(a.said.length).toBe(n);
  });
  it('is drawn at first, so that its shaders are there, leaves the list while nothing flies, and is back with the next', async () => {
    const a = await under(), view = new ThrownView(a.it); view.draw(1 / 60); expect(view.group.visible).toBe(true); for (let i = 0; i < 200; i++) view.draw(1 / 60); expect(view.group.visible).toBe(false);
    a.goes(THROWN.first + 0.1); expect(a.said).toHaveLength(1); view.draw(1 / 60); expect(view.group.visible).toBe(true); view.end();
  });
  it('every camp that helps against a head is one of the city', async () => {
    // Read the camps themselves. West Market names the load thieves in a
    // shared module and its water carriers stand in Porters Row.
    const zones = import.meta.glob<{ zone: Ground }>('../../src/districts/*/zone.ts');
    const needed = Object.entries(crews).flatMap(([head, has]) => Object.entries(has)
      .filter(([what]) => what !== 'after').map(([what, camp]) => ({ head, what, camp })));
    const all = new Set(CAMPS.map(c => c.id));
    for (const name of new Set(['porters-row', ...needed.map(q => q.camp.split('.')[0]!)])) {
      if (name === 'night-market') continue;
      const { zone } = await zones[`../../src/districts/${name}/zone.ts`]!();
      for (const c of zone.camps) all.add(c.id);
    }
    for (const { head, what, camp } of needed) expect(all.has(camp), `${head}: ${what}, ${camp}`).toBe(true);
  });
});
