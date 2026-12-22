// A film of a mission may be lost, and never the mission (pages/one/film.ts)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { film, NOTHING } from '../../pages/one/film';
import type { Beat, Cue, Lens, Playing } from '../../pages/one/types';

const CUE = { fresh: false } as Cue, SHOWS: Lens = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0, pitch: 0 }, fov: 50 };
/** plays it as the page does, a picture to each tick; s until it is done, or null if it still stands there after a minute */
const lasts = (p: Playing): number | null => { for (let t = 0; t < 60; t += 0.05) { p.draw?.(0.05, 0); p.lens?.(0.05); if (p.tick(0.05) !== 'on') return t; } return null; };
const plays = (o: Partial<Playing>): Beat => () => ({ tick: () => 'on', stop() {}, ...o });
/** what C3 did on 22 December: it begins, and throws a second and a half later because he does not stand */
const refuses = (): Beat => { let t = 0; return plays({ lens: () => null, tick: (dt) => { if ((t += dt) > 1.5) throw new Error('it does not begin'); return 'on'; } }); };

describe('a film that fails', () => {
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {}); afterEach(() => { said.mockClear(); vi.useRealTimers(); });
  it('would have stopped the mission without this', async () => { const p = await refuses()(CUE); expect(() => lasts(p)).toThrow('it does not begin'); expect(lasts(await plays({ lens: () => null })(CUE))).toBeNull(); });
  it('goes on if it throws on its way', async () => { expect(lasts(await film('c3', refuses())(CUE))).toBeCloseTo(1.5, 0); expect(said).toHaveBeenCalledOnce(); });
  it('goes on if it cannot start', async () => { expect(lasts(await film('c3', () => { throw new Error('no'); })(CUE))).toBeLessThan(0.2); expect(said).toHaveBeenCalledOnce(); });
  it('goes on if it shows nothing for three seconds', async () => { const s = lasts(await film('c3', plays({ lens: () => null }))(CUE)); expect(s).toBeGreaterThanOrEqual(NOTHING - 0.1); expect(s).toBeLessThan(NOTHING + 0.2); });
  it('goes on if its picture throws', async () => { expect(lasts(await film('c3', plays({ lens: () => { throw new Error('no'); } }))(CUE))).toBeLessThan(0.2); });
  it('goes on if it never comes, and sends it away if it comes too late', async () => {
    vi.useFakeTimers(); const stop = vi.fn(); let come = (_: Playing): void => {}; const p = film('c3', () => new Promise<Playing>((yes) => { come = yes; }))(CUE) as Promise<Playing>;
    await vi.advanceTimersByTimeAsync(NOTHING * 1000 + 10); expect(lasts(await p)).toBeLessThan(0.2); come({ tick: () => 'on', stop }); await vi.advanceTimersByTimeAsync(1); expect(stop).toHaveBeenCalledOnce();
  });
  it('leaves a good film alone, however long', async () => { let t = 0; const s = lasts(await film('c2', plays({ lens: () => SHOWS, tick: (dt) => ((t += dt) > 20 ? 'done' : 'on') }))(CUE)); expect(s).toBeGreaterThan(19); expect(said).not.toHaveBeenCalled(); });
});
