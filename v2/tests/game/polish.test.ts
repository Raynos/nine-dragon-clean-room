// What can be measured of docs/v2/POLISH.md on the game's side: one thing to press, waking near, letting go.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { DENS } from '../../src/game/dens';
import { at, town } from '../world/town';
import { testSave } from '../../src/game/state';
import { pointOf } from '../../src/game/where';
import { begin } from './player';

const off = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('the polish gate', () => {
  it('after a death they wake within 60 m, off every den, and can walk back', async () => {
    const p = await begin('one'), g = p.game, far: string[] = [];
    for (const d of DENS) {
      const fell = g.nav.nearest(g.fight.dens.box(d.id) ? pointOf(d.at) : pointOf(d.at), 14)!, up = g.wakeAt(fell);
      if (off(up, fell) > 60 || g.fight.dens.inside(up, 8) || !g.nav.path(up, fell)) far.push(`${d.id}: ${off(up, fell).toFixed(0)} m, ${at(up)}`);
    }
    expect(far).toEqual([]);
  }, 60000);

  it('offers one thing, the nearest in front, and small talk never behind', async () => {
    const s = testSave('covered-road')!; s.quests.on = { 'covered-road': 5 };
    const p = await begin('one', s), g = p.game, b = g.folk.of('seven'), h = p.hero;
    await town('netsUp', true);
    const stand = (facing: number, d = 1.8): string | undefined => {
      const q = { x: b.pos.x + Math.sin(b.facing) * d, y: b.pos.y, z: b.pos.z + Math.cos(b.facing) * d };
      p.city.near(q); h.teleport(q, b.facing + Math.PI + facing); p.look.yaw = b.facing + facing;
      for (let i = 0; i < 30; i++) { p.city.near(h.pos); g.tick(p.hand, p.look); }
      return g.prompt?.text;
    };
    expect(stand(0)).toBe('Talk to Auntie Seven');
    expect(stand(1.2)).toBe('Talk to Auntie Seven');
    expect(stand(Math.PI)).toBe('Talk to Auntie Seven');
    // small talk is only for somebody in front
    g.log.save.on = {}; g.log.save.done = ['covered-road', 'the-cat', 'the-next-one', 'nine-dumplings', 'one-pair', 'the-tooth', 'hot-bath'];
    expect(stand(0)).toBe('Buy from Auntie Seven');
    expect(stand(Math.PI)).toBeUndefined();
  }, 30000);
});
