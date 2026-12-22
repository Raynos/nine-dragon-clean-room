// Row R4 on the lane of five homes: somebody runs for the guards, they come from the lane's ends to the door, and go after him.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import guards from '../../src/zone/parts/guards';
import { WIDE } from '../enter/lane';
import { Lane } from './lane-of-guards';

describe('from a home into the street', () => {
  it('he stays when he is told to go: two come from the end of the lane, put him out, and walk behind him', async () => {
    const l = (await Lane.open()).enter('umbrella mender', [1.7, 1.7]); l.until(() => l.heard.some((h) => h.type === 'guards' && h.how === 'called'), 25); expect(l.chase.on_).toBe(false);
    l.until(() => l.heard.some((h) => h.type === 'guards' && h.how === 'here'), 25); expect(l.house('umbrella mender').guards).toHaveLength(2); l.until(() => l.heard.some((h) => h.type === 'thrownOut'), 8);
    l.him.pos = (l.heard.find((h) => h.type === 'thrownOut') as unknown as { to: Vec }).to; l.wait(0.1); expect(l.chase.phase).toBe('behind'); l.walk({ x: -9, y: 0, z: WIDE / 2 }, 2); l.until(() => !!l.told_('over'), 14); expect(l.told_('over')).toMatchObject({ how: 'seen off' }); expect(l.save).toEqual(guards.fresh()); expect(l.popped).toBe(0);
    l.until(() => !l.chase.guards.length, 90); expect(l.popped).toBe(0);
  });
  it('he takes the tin and runs: the whistle, a chase, and they have it back when they have him; the shop holds it against him no longer than that', async () => {
    const l = (await Lane.open()).enter('noodle shop', [2.2, 1.6]).wait(1).steal('noodle shop', 'tin').leave('noodle shop', M.runSpeed); expect(l.told_('whistle', { why: 'called' })).toBeTruthy(); expect(l.chase.on_).toBe(true); expect(l.house('noodle shop').coming).toBeNull();
    l.until(() => !!l.told_('held'), 60); expect(l.told_('held')).toMatchObject({ of: 'noodle shop', fine: 30 }); expect(l.kept['noodle shop'].taken).toHaveLength(0); expect(l.kept['noodle shop'].thefts).toBe(1); expect(l.kept['noodle shop'].settled).not.toBeNull(); expect(l.purse.coins).toBe(170); expect(l.popped).toBe(0);
  });
  it('he takes it and sits it out with somebody who has poured him tea: they are sent off, he is away, and both remember it', async () => {
    const l = (await Lane.open()); l.kept['umbrella mender'] = { met: 3, taken: [], thefts: 0, settled: null, gone: {}, beaten: null, cups: 2 };
    l.enter('noodle shop', [2.2, 1.6]).wait(1).steal('noodle shop', 'tin').leave('noodle shop', M.runSpeed).enter('umbrella mender', [1.7, 1.7], M.runSpeed); expect(l.house('umbrella mender').likes).toBe(true);
    l.until(() => !!l.told_('over'), 60); expect(l.told_('over')).toMatchObject({ how: 'away', deed: 'theft' }); expect(l.save.wanted).toMatchObject({ deed: 'theft', of: 'noodle shop' }); expect(l.kept['noodle shop'].taken).toHaveLength(1); expect(l.popped).toBe(0);
  });
  it('gives it back before they are here: nobody comes after him', async () => {
    const l = (await Lane.open()).enter('dentist', [1.7, 1.9]).wait(1).steal('dentist', 'drill').wait(1); const h = l.house('dentist'); (h as unknown as { callOff(): void }).callOff(); h.returned(); l.leave('dentist'); l.wait(6); expect(l.chase.on_).toBe(false); l.until(() => !l.chase.guards.length, 90); expect(l.told_('whistle')).toBeUndefined(); expect(l.popped).toBe(0);
  });
  it('a guard who is there all at once would be noticed', async () => { const l = await Lane.open(); l.wait(0.1); l.chase.behind([{ pos: { x: 3, y: 0, z: 1.6 }, facing: 0 }], l.him.pos); l.wait(0.1); expect(l.popped).toBeGreaterThan(0); });
});
