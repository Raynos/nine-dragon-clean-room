// "Rats Go Up": the player sees it. Hundreds of them, on floors and pipes that are there, never through a wall or the hero's feet.
import { expect, it } from 'vitest';
import { G_PLATFORM, G_WORLD } from '../../src/core/physics';
import { testSave } from '../../src/game/state';
import { wasCaught } from '../../src/game/moments';
import { PURSE, RAT_QUEST, type Rat } from '../../src/game/rats';
import { M } from '../../src/metrics';
import { beginSunny } from './sunny';

const rat = (): Rat => ({ pos: { x: 0, y: 0, z: 0 }, nose: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 0, z: 0 }, size: 0, step: 0 });
const calm = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false, peek: () => false } as never;
const begin = async () => { await beginSunny(1); return beginSunny('rats', { save: testSave(RAT_QUEST)! }); };

it('hundreds of them, over open floor and up pipes that are there, and whoever begins on the floor ends off it', async () => {
  const { game: g, hero: h } = await begin(), { rats, fight: { phys } } = g, bad = new Map<string, number>(), o = rat();
  h.teleport({ x: -113, y: 187.1, z: 12 });
  for (let i = 0; i < 3 / M.tick; i++) g.tick(calm, { yaw: 0, pitch: 0 });
  expect(rats.here).toBe(1); expect(rats.count).toBeGreaterThan(300);
  let floor = 0, trunk = 0;
  for (let t = 100; t < 130; t += 1.3) for (let i = 0; i < rats.count; i++) {
    const { pos: p, up: u, size } = rats.rat(i, t, o);
    if (size < 0.3 || Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < 2) continue;
    const key = `${Math.round(p.x)},${Math.round(p.y)},${Math.round(p.z)}`;
    if (u.y > 0.9) { // something to run on, and nothing in the way of a rat's back
      floor++;
      const down = phys.cast(p.x, p.y + 0.12, p.z, 0, -1, 0, 0.4, G_WORLD | G_PLATFORM);
      if (!down || Math.abs(down.t - 0.12) > 0.08) bad.set(`floor ${key}`, (bad.get(`floor ${key}`) ?? 0) + 1);
    } else if (u.y < 0.1 && p.x < -110) { // the pipe is under its feet, as near as a round pipe in flat pieces can be (those in the canyon are only drawn)
      trunk++;
      // (a pipe is round to the eye and square to the touch: its corners stand out by less than half its radius)
      const c = phys.cast(p.x + u.x * 2, p.y, p.z + u.z * 2, -u.x, 0, -u.z, 2.2, G_WORLD | G_PLATFORM);
      if (!c || c.t < 0.5) bad.set(`trunk ${key} ${c ? (2 - c.t).toFixed(2) : 'nothing'}`, 1);
    }
  }
  console.info(`rats: ${rats.count}, ${floor} looks on the floor, ${trunk} on the trunks; ${bad.size} bad: ${[...bad.keys()].slice(0, 12).join(' | ')}`);
  expect(floor).toBeGreaterThan(500); expect(trunk).toBeGreaterThan(800);
  expect(bad.size).toBeLessThan((floor + trunk) * 0.01);
  for (const r of rats.roads) { const a = { x: 0, y: 0, z: 0 }, b = { ...a }, u = { ...a }; r.at(0, 0, a, u); r.at(r.long, 0, b, u); if (!r.r.vein) expect(b.y - a.y).toBeGreaterThan(5); }
});

it('they run round whoever stands in their way, and one of them lets go of a purse, once', async () => {
  const { game: g, hero: h } = await begin(), { rats } = g, o = rat();
  h.teleport({ x: -126.2, y: 187.05, z: -11 });
  let near = Infinity, purse = 0;
  for (let n = 0; n < 5 / M.tick; n++) { g.tick(calm, { yaw: 0, pitch: 0 }); for (let i = 0; i < rats.count; i++) { const r = rats.rat(i, g.time, o); if (i !== rats.purse && r.size > 0.3 && r.up.y > 0.9) near = Math.min(near, Math.hypot(r.pos.x - h.pos.x, r.pos.z - h.pos.z)); } }
  expect(near).toBeGreaterThan(1);
  // in the way of the one with the purse: it comes by itself, whoever waits
  h.teleport({ x: -150, y: 187.05, z: -17 });
  const had = g.progress.save.coins ?? 0;
  for (let n = 0; n < 45 / M.tick && !purse; n++) { g.tick(calm, { yaw: 0, pitch: 0 }); if (rats.caught) purse++; }
  expect(purse).toBe(1); expect(g.log.flag(wasCaught(PURSE))).toBe(true); expect((g.progress.save.coins ?? 0) - had).toBeGreaterThanOrEqual(20);
  for (let n = 0; n < 40 / M.tick; n++) { g.tick(calm, { yaw: 0, pitch: 0 }); expect(rats.caught).toBe(false); }
});

it('it costs a phone next to nothing, and they are gone when the quest is', async () => {
  const { game: g } = await begin(), { rats } = g, o = rat();
  g.fight.hero.teleport({ x: -125, y: 187.1, z: -10 }); for (let i = 0; i < 5; i++) rats.tick();
  const t0 = performance.now(); for (let n = 0; n < 200; n++) for (let i = 0; i < rats.count; i++) rats.rat(i, n, o);
  const ms = (performance.now() - t0) / 200; console.info(`all of them: ${ms.toFixed(3)} ms a picture`); expect(ms).toBeLessThan(1);
  g.log.save.done.push(RAT_QUEST); delete g.log.save.on[RAT_QUEST];
  for (let i = 0; i < 4 / M.tick; i++) rats.tick();
  expect(rats.shown).toBe(false);
});
