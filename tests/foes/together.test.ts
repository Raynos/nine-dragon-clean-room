// From level 14 on (TOGETHER in src/foes/field.ts) a gang gives him one more thing to think about: the spear keeps his thrust for a friend's blow, and the
// quick sword doesn't come from where a friend stands. Neither is a third blow at once, nor a shorter warning.
import { describe, expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import { TOGETHER, way } from '../../src/foes/field';
import { send } from '../../src/foes/kinds';
import type { Foe } from '../../src/foes/foe';
import { ring } from '../combat/ring';

/** he stands still and is not hurt, for so many seconds */
async function stands(level: number, ids: readonly string[], secs = 30) {
  const r = await ring({ level, seed: 5 }), { fight, fighter } = r, h = r.hero.pos; const men = ids.map((id, i) => send(fight, id, level, { x: h.x + (i - 0.5) * 1.6, y: h.y, z: h.z - 7 }, { den: 'g' })); for (const m of men) m.wake();
  const began: { foe: Foe; wind: number; friend: boolean; off: number }[] = []; let most = 0; const live = new Set<unknown>();
  r.run(secs, () => {
    fighter.hp = fighter.maxHp;
    for (const t of fight.director.tells) if (!live.has(t)) {
      live.add(t); const from = (m: Foe): number => { const w = way(r.hero.pos, m.pos); return Math.atan2(w.x, w.z); }, mate = men.find((m) => m !== t.foe)!;
      began.push({ foe: t.foe as Foe, wind: t.strikeAt - fight.time, friend: mate.st === 'attack' && !mate.act?.tell.struck, off: Math.abs(angDiff(from(mate), from(t.foe as Foe))) });
    }
    most = Math.max(most, fight.director.attackers); return false;
  });
  return { of: (id: string) => began.filter((b) => b.foe.kind.id === id), most };
}
const share = <T>(all: readonly T[], is: (x: T) => boolean): number => all.filter(is).length / all.length, mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;

describe('a gang from level 14 on', () => {
  it('has a spear who thrusts while a friend strikes, far oftener than below that level, and still thrusts without one', async () => {
    const low = await stands(TOGETHER - 1, ['baton', 'spear']), high = await stands(TOGETHER, ['baton', 'spear']), a = low.of('spear'), b = high.of('spear');
    expect(b.length).toBeGreaterThan(2); expect(share(b, (x) => x.friend)).toBeGreaterThan(share(a, (x) => x.friend) + 0.2); expect(high.most).toBeLessThanOrEqual(2);
    expect(Math.min(...b.map((x) => x.wind))).toBeGreaterThanOrEqual(Math.min(...a.map((x) => x.wind)) - 0.02);
  });
  it('has a quick sword who comes from another side than his friend', async () => {
    const low = await stands(TOGETHER - 1, ['baton', 'dashsword']), high = await stands(TOGETHER, ['baton', 'dashsword']), a = low.of('dashsword'), b = high.of('dashsword');
    expect(b.length).toBeGreaterThan(2); expect(mean(b.map((x) => x.off))).toBeGreaterThan(mean(a.map((x) => x.off)) + 0.3); expect(high.most).toBeLessThanOrEqual(2);
    expect(Math.min(...b.map((x) => x.wind))).toBeGreaterThanOrEqual(Math.min(...a.map((x) => x.wind)) - 0.02);
  });
  it('leaves each of them alone as he was', async () => {
    const r = await ring({ level: 18, seed: 2 }), h = r.hero.pos, f = send(r.fight, 'spear', 18, { x: h.x, y: h.y, z: h.z - 6 }); f.wake(); let at = -1; r.run(8, () => { if (at < 0 && f.st === 'attack') at = r.fight.time; return at >= 0; }); expect(at).toBeGreaterThan(-1);
  });
});
