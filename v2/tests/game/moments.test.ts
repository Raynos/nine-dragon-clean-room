// What happens on the way: it can be run down by somebody who tries, let go by anybody, and never leaves the ground there is.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { MOMENTS, wasCaught, wasOn, type Chase } from '../../src/game/moments';
import { testSave } from '../../src/game/state';
import { MAIN } from '../../src/quests/main';
import { beginSunny, type Sunny } from './sunny';

const chases = MOMENTS.filter((m): m is Chase => m.kind === 'chase');
/** somebody standing where a moment begins, on its step */
async function near(m: Chase, seed: string): Promise<Sunny> {
  const save = testSave(m.quest)!, q = MAIN.find((x) => x.id === m.quest)!;
  save.quests.on[m.quest] = q.steps.findIndex((s) => s.text === m.step);
  save.spot.at = { x: m.from[0], y: m.from[1], z: m.from[2] };
  const s = await beginSunny(seed, { save }), p = s.game.nav.nearest(save.spot.at, 3)!;
  s.hero.teleport({ ...p, y: p.y + 0.1 }, 0);
  return s;
}
const until = (s: Sunny, secs: number, act: () => void, done: () => boolean): number => { const t0 = s.game.time; while (s.game.time - t0 < secs && !done()) { s.bot.hand.now += M.tick; act(); s.game.tick(s.bot.hand, s.bot.look); } return s.game.time - t0; };

describe('a thief on the way', () => {
  it('is in the list once, on a step there is, on ground that can be run', async () => {
    const s = await beginSunny(1);
    expect(new Set(MOMENTS.map((m) => m.id)).size).toBe(MOMENTS.length);
    for (const m of chases) {
      expect(MAIN.find((q) => q.id === m.quest)!.steps.some((x) => x.text === m.step), m.id).toBe(true);
      for (let i = 0; i < m.way.length; i++) {
        const [x, y, z] = m.way[i], p = s.game.nav.nearest({ x, y, z }, 1.5);
        expect(p && Math.abs(p.y - y) < 1, `${m.id} point ${i}`).toBe(true);
        if (i) { const [a, b, c] = m.way[i - 1], way = s.game.nav.path({ x: a, y: b, z: c }, p!); expect(way && !way.some((w) => w.drop), `${m.id} ${i - 1} to ${i}`).toBe(true); }
      }
    }
  }, 60_000);

  it.each(chases.map((m) => [m.id, m] as const))('%s: left alone he gets away, nothing is lost, and it does not come again', async (_, m) => {
    const s = await near(m, 'still'), g = s.game, coins = g.progress.save.coins;
    let off = 0;
    until(s, 3, () => {}, () => false);
    expect(g.moments.now?.m.id).toBe(m.id);
    until(s, 90, () => { const t = g.moments.now?.thief; if (t && t.grounded) off = Math.max(off, Math.abs((g.nav.nearest(t.pos, 2)?.y ?? 1e3) - t.pos.y)); }, () => !g.moments.now);
    expect(g.moments.now).toBeNull();
    expect(off, 'his feet from the floor').toBeLessThan(0.3);
    expect([g.log.flag(wasOn(m.id)), g.log.flag(wasCaught(m.id)), g.progress.save.coins]).toEqual([true, false, coins]);
    until(s, 3, () => {}, () => false);
    expect(g.moments.now).toBeNull();
  }, 60_000);

  it.each(chases.map((m) => [m.id, m] as const))('%s: run down, he drops it, and the porter pays for it', async (_, m) => {
    const s = await near(m, 'chase'), g = s.game, coins = g.progress.save.coins, { hand, look } = s.bot, said: string[] = [];
    g.on((e) => { if (e.type === 'line') said.push(e.words.id); });
    until(s, 12, () => { hand.move.y = m.drops ? 1 : 0; look.yaw = Math.PI / 2; }, () => !!g.moments.now?.thief.holds);
    // (a moment to take it in)
    until(s, 0.8, () => {}, () => false);
    // (up to his roof as a player gets there: the hook, at the mark)
    if (m.way[0][1] - m.from[1] > 3) {
      const up = (): boolean => s.hero.grounded && Math.abs(s.hero.pos.y - m.way[0][1]) < 1;
      until(s, 20, () => { const a = g.fight.hero.hook ?? { x: 38, y: 266, z: -63 }, h = s.hero.pos; look.yaw = Math.atan2(-(a.x - h.x), -(a.z - h.z)); look.pitch = Math.max(-0.9, Math.min(0.9, Math.atan2(a.y - h.y - M.pivotTall, Math.hypot(a.x - h.x, a.z - h.z)))); hand.release('grapple'); if (s.hero.hook && s.hero.grounded) { hand.move.y = 0; hand.tap('grapple'); } else { look.yaw = Math.atan2(-(31 - h.x), -(-60 - h.z)); hand.move.y = 0.8; } }, up);
      expect(up(), `up on the roof: ${JSON.stringify(s.hero.pos)}`).toBe(true);
    }
    const run = (to: { x: number; z: number }): void => { const h = s.hero.pos; look.yaw = Math.atan2(-(to.x - h.x), -(to.z - h.z)); hand.move.x = 0; hand.move.y = 1; hand.press('sprint'); };
    const took = until(s, 40, () => run(g.moments.now!.thief.pos), () => g.log.flag(wasCaught(m.id)) || !g.moments.now);
    expect(g.log.flag(wasCaught(m.id)), `after ${took.toFixed(0)} s`).toBe(true);
    const back = until(s, 40, () => { const p = g.moments.now!.porter.pos, h = s.hero.pos; run(Math.abs(h.y - p.y) > 2 ? { x: 34, z: h.z } : p); }, () => !!g.moments.now?.given || !g.moments.now);
    hand.move.y = 0; hand.release('sprint');
    until(s, 12, () => {}, () => said.includes(m.thanks));
    console.info(`${m.id}: caught after ${took.toFixed(1)} s, given back after ${back.toFixed(1)} s`);
    expect([g.progress.save.coins - coins, g.log.flag(wasCaught(m.id)), said.includes(m.thanks)]).toEqual([m.coins, true, true]);
  }, 60_000);
});
