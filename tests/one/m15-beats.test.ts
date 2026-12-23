// The fifteenth mission's beats on their own real places, without a picture: each one begins, can be played to its end, and leaves nothing behind.
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m15';
import { WAY } from '../../src/one/m15/path';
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
