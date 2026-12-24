// The bulbs of the wire bridge: on the wires that shapes.ts draws, dead until the fuse is in, and caught one after the other from there.
import { expect, it } from 'vitest';
import { ALL, Bulbs, FUSE, placed } from '../../src/districts/wire-bridge/bulbs';
import { TALL } from '../../src/districts/wire-bridge/plan';
import { HALF, LONG, Y } from '../../src/districts/wire-bridge/where';

const all = placed(), run = (b: Bulbs, secs: number): void => { for (let t = 0; t < secs; t += 1 / 30) b.tick(1 / 30); };
it('hangs them over the bridge, higher than his head and lower than the frames', () => { expect(all.length).toBeGreaterThan(180); expect(all.length).toBeLessThan(260); for (const b of all) { expect(b.at[1]).toBeGreaterThan(Y + 2.8); expect(b.at[1]).toBeLessThan(Y + TALL); expect(b.along).toBeGreaterThan(0); expect(b.along).toBeLessThan(LONG); expect(HALF).toBeGreaterThan(.9); } });
it('has them catch from the fuse outward', () => { const near = all.filter((b) => Math.abs(b.along - FUSE) < 3), far = all.filter((b) => b.along > LONG - 8); expect(Math.max(...near.map((b) => b.after))).toBeLessThan(1); expect(Math.min(...far.map((b) => b.after))).toBeGreaterThan(4); for (const b of all) expect(b.after).toBeLessThan(ALL); });
it('is dead until he has the fuse, and burns from then on', () => { const b = new Bulbs(true); b.tells(1, false); run(b, 5); expect(b.since).toBeNull(); b.tells(2, true); expect(b.since).toBe(0); run(b, 10); b.tells(0, false); expect(b.since).toBeGreaterThan(9.9); b.end(); const c = new Bulbs(true); c.tells(2, false); expect(c.since).toBe(ALL); c.end(); });
