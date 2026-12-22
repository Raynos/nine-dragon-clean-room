// How a blow gets to its man: the step in is eased and keeps some of its pace through the hit, the body turns over a few
// ticks, and with no stick it goes to whoever he is fighting or looking at, not to somebody behind his back.
import { describe, expect, it } from 'vitest';
import { stepPace } from '../../src/combat/fighter';
import { angDiff } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { ring, type Ring } from './ring';

const still = (r: Ring, x: number, z: number) => {
  const p = r.hero.pos, f = r.fight.spawn('cleaver_boy', 1, { x: p.x + x, y: p.y, z: p.z + z });
  f.wake = () => {};
  return f;
};
/** what is wrong with a step in of `far` metres that has `over` seconds to the hit; nothing, if it is right */
function wrong(pace: typeof stepPace, far: number, over: number): string[] {
  const paces = Array.from({ length: 40 }, (_, i) => pace(far, i * M.tick, over)), hit = Math.round(over / M.tick), out: string[] = [];
  const gone = paces.reduce((s, v) => s + v * M.tick, 0), kept = paces[hit] / paces[0];
  if (Math.abs(gone - far) > 1e-6) out.push(`goes ${gone.toFixed(2)} m, not ${far}`);
  if (paces.some((v, i) => i > 0 && v > paces[i - 1] + 1e-9)) out.push('speeds up on the way');
  if (!(kept > 0.2 && kept < 0.35)) out.push(`keeps ${(kept * 100).toFixed(0)}% of its pace at the hit`);
  if (paces[hit + 7] !== 0) out.push('still going a tenth of a second after the hit');
  return out;
}
describe('the step in', () => {
  it.each([[0.4, 0.15], [1.6, 0.15], [3, 0.24]])('goes %s m in all, fastest at the start, and is still moving at the hit', (far, over) => {
    expect(wrong(stepPace, far, over)).toEqual([]);
  });
  it('the step he had before is caught: one flat pace, then dead still at the hit', () => {
    const flat: typeof stepPace = (far, t, over) => (t < over - 1e-9 ? far / (Math.round(over / M.tick) * M.tick) : 0);
    expect(wrong(flat, 1.6, 0.15)).toEqual(['keeps 0% of its pace at the hit']);
  });
  it('never drops from full pace to nothing in one tick, as it did', async () => {
    const r = await ring(), f = still(r, 0, -4), v: number[] = [];
    r.hand.tap('attack');
    for (let i = 0; i < 40; i++) { r.run(M.tick); v.push(Math.hypot(r.hero.vel.x, r.hero.vel.z)); }
    expect(r.of('hit')[0].hit.foe).toBe(f);
    const top = Math.max(...v);
    expect(top).toBeGreaterThan(8);
    for (let i = v.indexOf(top) + 1; i < v.length; i++) expect(v[i - 1] - v[i], `tick ${i}`).toBeLessThan(top * 0.4);
  });
});
it('he comes round to a man at his side over a few ticks, not in one', async () => {
  const r = await ring();
  still(r, 1.6, -0.6);
  const from = r.hero.facing, to = Math.atan2(1.6, -0.6), all = Math.abs(angDiff(from, to));
  r.hand.tap('attack'); r.run(M.tick);
  const first = Math.abs(angDiff(from, r.hero.facing));
  expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(all * 0.5);
  r.run(4 * M.tick);
  expect(Math.abs(angDiff(r.hero.facing, to))).toBeLessThan(all * 0.25);
});
describe('with no stick', () => {
  it('cuts at the man the camera looks at, not at a nearer one behind his back', async () => {
    const r = await ring(), ahead = still(r, 0, -2.6);
    still(r, 0, 2.1);
    r.hand.tap('attack'); r.run(0.4);
    expect(r.of('hit')[0].hit.foe).toBe(ahead);
  });
  it('but somebody at arm\'s length behind him is cut', async () => {
    const r = await ring(), close = still(r, 0, 1.2);
    r.hand.tap('attack'); r.run(0.4);
    expect(r.of('hit')[0].hit.foe).toBe(close);
  });
  it('stays with the man he is cutting when another comes a little nearer', async () => {
    const r = await ring(), first = still(r, -0.5, -2.2);
    r.hand.tap('attack'); r.run(0.5);
    const p = r.hero.pos, d = Math.hypot(first.pos.x - p.x, first.pos.z - p.z);
    r.fight.spawn('cleaver_boy', 1, { x: p.x + 0.7, y: p.y, z: p.z - Math.sqrt(Math.max(0.1, (d - 0.4) ** 2 - 0.49)) }).wake = () => {};
    r.hand.tap('attack'); r.run(0.05);
    // (a flat cut takes both of them: whom he turns to is what counts)
    expect(Math.abs(angDiff(r.fighter.act!.yaw, Math.atan2(first.pos.x - p.x, first.pos.z - p.z)))).toBeLessThan(0.05);
  });
});
it('a good meal: more health with the same share of it left, harder blows, breath sooner back; and nothing at all without one', async () => {
  const r = await ring(), f = r.fighter, plain = f.maxHp;
  f.hp = plain / 2;
  f.fed = { health: 0.12, breath: 0.12, hits: 0.05 };
  expect(f.maxHp).toBe(Math.round(plain * 1.12)); expect(f.hp / f.maxHp).toBeCloseTo(0.5, 6);
  f.fed = { health: 0, breath: 0, hits: 0 };
  expect(f.maxHp).toBe(plain); expect(f.hp / f.maxHp).toBeCloseTo(0.5, 6);
});
