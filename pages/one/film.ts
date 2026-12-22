// A film may be lost, and never the mission. Every beat of a mission that is a film goes through here:
//
//   c2: film('c2', async (c) => (await import('../../src/film/one')).c2(c), 1)
//
// If it does not begin, throws on its way, or has shown nothing for three seconds, the console says so and the mission goes on with
// the next beat, behind a short black (`secs`).
import type { Beat, Playing } from './types';

/** s a film may show nothing. And s for the first thing he sees at all, whose files are still on their way while "Loading" stands there */
export const NOTHING = 3, FIRST = 15;

const black = (secs: number): Playing => { let t = 0, left = false; return { hands: 'none', black: true, tick: (dt) => ((t += dt) >= secs || left ? 'done' : 'on'), skip() { left = true; }, stop() {} }; };

export const film = (id: string, start: Beat, secs = 0.1, patience = NOTHING): Beat => async (c) => {
  const lost = (e: unknown): void => { console.warn(`the film ${id} is left out:`, e); };
  let bell: ReturnType<typeof setTimeout> | undefined; const most = c.fresh ? Math.max(FIRST, patience) : patience;
  const comes = Promise.resolve().then(() => start(c)); let p: Playing;
  try { p = await Promise.race([comes, new Promise<never>((_, no) => { bell = setTimeout(() => no(new Error(`it has not begun after ${most} s`)), most * 1000); })]); if (!p) throw new Error('it is not here'); }
  // (one that comes after all is sent away again)
  catch (e) { lost(e); void comes.then((late) => late?.stop()).catch(() => undefined); return black(secs); }
  finally { clearTimeout(bell); }
  const tick = p.tick.bind(p), lens = p.lens?.bind(p), draw = p.draw?.bind(p), stop = p.stop.bind(p); let seen = !lens, t = 0, broke = false;
  const fails = (e: unknown): void => { if (!broke) lost(e); broke = true; };
  return Object.assign(p, {
    film: true as const,
    tick(dt: number) {
      if (!broke) try { const is = tick(dt); if (is === 'on' && !seen && (t += dt) > patience) fails(new Error(`it has shown nothing for ${patience} s`)); else return is; } catch (e) { fails(e); }
      return 'done' as const;
    },
    stop() { try { stop(); } catch (e) { fails(e); } },
    ...(lens && { lens(dt: number) { if (broke) return null; try { const l = lens(dt); seen ||= !!l; return l; } catch (e) { fails(e); return null; } } }),
    ...(draw && { draw(dt: number, between: number) { if (!broke) try { draw(dt, between); } catch (e) { fails(e); } } }),
  });
};
