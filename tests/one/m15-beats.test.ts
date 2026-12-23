// The fifteenth mission's beats on their own real places, without a picture: each one begins, can be played to its end, and leaves nothing behind.
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m15';
import { BLADES, PALACE } from '../../src/one/m15/palace';
import { WAY } from '../../src/one/m15/path';
import { ANCHOR, BOARDS, STAIR, TOP } from '../../src/one/m15/under';
import { type SzeFight, SZE } from '../../src/one/m15/sze';
import { type Bare, open } from './m12-bare';

const begin = async (id: string, place: string, tries = 0, g?: Bare): Promise<{ g: Bare; p: Playing }> => { g ??= await open(mission, place, 15); return { g, p: await (mission.starts[id] as Beat)({ game: g, place: g, fresh: !tries, tries } as unknown as Cue) }; };
/** plays on until it is over or `secs` are; `does` is what he does in every tick */
const plays = (g: Bare, p: Playing, secs: number, does: (t: number) => void): string => { let is = 'on'; for (let t = 0; t < secs && is === 'on'; t += M.tick) { g.hand.now += M.tick; g.hand.move.x = g.hand.move.y = 0; does(t); g.fight.shield = (p.hands ?? 'all') !== 'all'; g.fight.tick((p.hands === 'none' ? { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } : g.hand) as never, g.cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); is = p.tick(M.tick); } return is; };
const walks = (g: Bare, x: number, z: number): void => { const h = g.hero.pos; g.cam.yaw = Math.atan2(h.x - x, h.z - z); g.hand.move.y = 1; };

it('has a start and a place for every beat', () => { for (const b of mission.beats) { expect(mission.starts[b.id]).toBeTypeOf('function'); expect(mission.places[b.place]).toBeDefined(); } });
it('path: he walks up to her on firm boards, and she speaks', async () => { const { g, p } = await begin('path', 'path'); expect(plays(g, p, 20, () => walks(g, 0.75, 0))).toBe('done'); expect(g.hero.pos.z).toBeGreaterThan(WAY.sits + 1); expect(g.hero.pos.y).toBeGreaterThan(-0.1); p.stop(); });
it('sze: a plank that went is there again at the next try, and her fight ends in the talk when both hang there', async () => {
  const g = await open(mission, 'path', 15), { phys } = g.fight, solids = phys.counts.solids, { p } = await begin('sze', 'path', 0, g), w = (p as unknown as { sze: SzeFight }).sze; g.fight.fighter.hp = 1e6; w.planks.forEach((_, n) => { if (n > 11) w.planks[n] = 'loose'; });
  plays(g, p, 4, () => { g.hero.teleport({ x: 0.7, y: 0.02, z: 5.5 }, Math.PI); }); expect(w.planks[13]).toBe('gone'); expect(phys.counts.solids).toBeLessThan(solids + 1); p.stop(); expect(phys.counts.solids).toBe(solids);
  const next = (await begin('sze', 'path', 1, g)).p, f = (next as unknown as { sze: SzeFight }).sze; f.part = 3; f.hauls = 1; f.rope.comes = true; expect(plays(g, next, 1.5 + SZE.hangs * 3 + 4, () => { if (!f.rope.has) { g.cam.yaw = -Math.PI / 2; g.hand.move.y = 1; } })).toBe('done'); expect(f.rope.over).toBe(true); next.stop(); expect(g.hero.tied).toBeNull();
});
it('square: they make room for him, and the boy brings the card to where he stands', async () => { const { g, p } = await begin('square', 'square'); expect(plays(g, p, 20, () => walks(g, 0, g.hero.pos.z > 1 ? 0 : g.hero.pos.z - 0.01))).toBe('done'); p.stop(); });
it('under: over the gaps by a jump, over the rock and up the stair to the lip, without a fall', async () => {
  const { g, p } = await begin('under', 'under'), h = g.hero, edges = BOARDS.map(([, b]) => b); let low = 0;
  expect(plays(g, p, 40, () => { low = Math.min(low, h.pos.y); walks(g, 0.7, h.pos.z - 2); if (h.grounded && edges.some((e) => h.pos.z - e < 0.75 && h.pos.z - e > 0)) g.hand.press('jump'); else if (h.vel.y < 0) g.hand.release('jump'); })).toBe('done'); expect(low).toBeGreaterThan(-0.6); expect(h.pos.y).toBeGreaterThan(TOP - 0.3); expect(h.pos.z).toBeLessThan(STAIR.z); p.stop();
});
it('anchor: he catches the tail, winds, and the ratchet keeps what he has won; too slow, and it is over the lip', async () => {
  const { g, p } = await begin('anchor', 'under'), q = p as Playing & { wound(): number; tail(): { x: number; z: number } }; let let_go = 0, kept = 0;
  expect(plays(g, p, 60, (t) => { const o = p.prompt; if (o?.press === 'walk') walks(g, q.tail().x, q.tail().z); else if (o?.press === 'interact' && !o.hold) g.hand.tap('interact'); else if (o?.hold) { if (q.wound() > 2 && let_go < 60) { g.hand.release('interact'); if (!let_go++) kept = q.wound(); expect(q.wound()).toBe(kept); } else g.hand.press('interact'); } void t; })).toBe('done'); expect(let_go).toBe(60); expect(q.wound()).toBe(ANCHOR.turns); p.stop();
  const slow = (await begin('anchor', 'under', 1, g)).p; expect(plays(g, slow, 40, () => { /* he stands there */ })).toBe('lost'); slow.stop();
});
const taps = (g: Bare, p: Playing): void => { const o = p.prompt; if (o?.press === 'interact' && !o.hold) g.hand.tap('interact'); };
it('supper: three clicks at the door, and a free way to the seat by the window', async () => { const { g, p } = await begin('supper', 'palace'); let clicks = 0; g.click = (() => ++clicks) as never; expect(plays(g, p, 40, () => { taps(g, p); const h = g.hero.pos; walks(g, h.z > -7 ? 1.8 : PALACE.seat.x, h.z > -7 ? -7.6 : PALACE.seat.z); })).toBe('done'); expect(clicks).toBe(3); p.stop(); });
it('table: whoever looks at the eight for a second has seen them, and whoever only eats has not; she speaks after three bites', async () => {
  const { g, p } = await begin('table', 'palace'), marks: string[] = []; g.mark = ((n: string, o: string) => { marks.push(`${n} ${o}`); return true; }) as never; const h = PALACE.seat, e = PALACE.eight; g.cam.yaw = Math.atan2(h.x - e.x, h.z - e.z); expect(plays(g, p, 30, () => taps(g, p))).toBe('done'); expect(marks).toEqual(['eight seen']); p.stop();
  const q = (await begin('table', 'palace', 0, g)).p; g.cam.yaw = 0; expect(plays(g, q, 30, () => taps(g, q))).toBe('done'); expect(marks).toEqual(['eight seen', 'eight unseen']); q.stop(); expect(g.hero.rooted).toBe(false);
});
it('chopsticks: four bites without a clock, and it starts only when he lays them down', async () => { const { g, p } = await begin('chopsticks', 'palace'); let n = 0; expect(plays(g, p, 20, () => { /* he waits */ })).toBe('on'); expect(plays(g, p, 40, () => { if (p.prompt && g.hand.now % 0.5 < 0.02) { n++; g.hand.tap('interact'); } })).toBe('done'); expect(n).toBe(5); p.stop(); });
it('dining-room: eight blades in two waves, and an ordinary hand can beat them', { timeout: 110_000 }, async () => {
  let is = 'lost', n = 0, took = 0; const g = await open(mission, 'palace', 15); for (; is === 'lost' && n < 4; n++) { g.fight.revive(g.hero.pos); const { p } = await begin('dining-room', 'palace', n, g), bot = new Bot(g.fight, ORDINARY, `blades ${n}`, { ranged: false, hook: false }, g.hand); took = 0; is = plays(g, p, 150, () => { took += M.tick; g.hand.now -= M.tick; bot.think(); g.cam.yaw = bot.look.yaw; g.cam.pitch = bot.look.pitch; }); if (is === 'done') expect((p as unknown as { men: Foe[] }).men).toHaveLength(2 * BLADES.each); p.stop(); }
  console.log(`BLADES beaten at try ${n} in ${took.toFixed(0)} s`); expect(is).toBe('done'); expect(g.fight.foes).toHaveLength(0);
});
it('out: through the kitchens and along the ledge, with six behind him, and off its end', async () => { const { g, p } = await begin('out', 'palace'), h = g.hero.pos, { hatch, kitchen, ledge } = PALACE; expect(plays(g, p, 60, () => { const z = h.z; walks(g, z > kitchen.far ? hatch.x : ledge.x1 - 0.6, z - 2); if (z < ledge.end + 1.2 && g.hero.grounded) g.hand.tap('jump'); })).toBe('done'); p.stop(); });
it('count: one click, and it is over', async () => { const { g, p } = await begin('count', 'rail'); let out = 0; g.click = ((l: string) => (l === 'out' ? ++out : 0)) as never; expect(plays(g, p, 20, () => taps(g, p))).toBe('done'); expect(out).toBe(1); p.stop(); });
