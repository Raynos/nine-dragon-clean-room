// A player with endless patience between walls: random presses, the best kept and changed a little, again and again.
import type { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { N } from '../../src/move/numbers';
import { Hands } from './hands';

interface Press { t: number; way: number; jump: boolean; dash: boolean }
type Song = Press[];

/** the highest his hands get over the floor at `y0` before he stands or holds again */
export function patient(place: Place, from: { x: number; y: number; z: number }, tries: number, seed: number): { top: number; song: Song } {
  const rng = new Rng(seed), r = (): number => rng.next();
  const press = (t: number): Press => ({ t, way: Math.floor(r() * 16), jump: r() < 0.6, dash: r() < 0.12 });
  const fresh = (): Song => { let t = 0.35 + r() * 0.3; const s: Song = [{ ...press(0), jump: false }]; for (let i = 0; i < 9; i++) { s.push(press(t)); t += 0.08 + r() * 0.5; } return s; };
  const vary = (s: Song): Song => s.map((p) => (r() < 0.3 ? { ...p, t: Math.max(0, p.t + (r() - 0.5) * 0.2), way: r() < 0.5 ? (p.way + Math.floor(r() * 3) + 15) % 16 : p.way, jump: r() < 0.15 ? !p.jump : p.jump, dash: r() < 0.05 ? !p.dash : p.dash } : p)).sort((a, b) => a.t - b.t);
  const sing = (s: Song): number => {
    const h = new Hands(place, from);
    h.hero.umbrella = false;
    h.pad.press('sprint');
    let i = 0, top = 0, up = false;
    const t0 = h.pad.now;
    h.run(5, () => {
      const t = h.pad.now - t0, p = h.hero;
      while (i < s.length && s[i].t <= t) {
        const a = (s[i].way * Math.PI) / 8;
        h.stick(Math.sin(a), Math.cos(a));
        if (s[i].jump) { h.pad.release('jump'); h.pad.press('jump'); }
        if (s[i].dash) h.pad.tap('dodge');
        i++;
      }
      if (p.vel.y <= 2 || p.st === 'wallrun') top = Math.max(top, p.pos.y - from.y);
      up ||= !p.grounded;
      return up && (p.grounded || p.st === 'hang' || p.st === 'mantle');
    });
    h.remove();
    return top + N.handReach;
  };
  let pool = Array.from({ length: Math.floor(tries / 4) }, fresh).map((song) => ({ song, top: sing(song) })).sort((a, b) => b.top - a.top).slice(0, 12);
  for (let n = tries / 4; n < tries; n += 12) {
    const next = pool.map((p) => { const song = vary(p.song); return { song, top: sing(song) }; });
    pool = [...pool, ...next].sort((a, b) => b.top - a.top).slice(0, 12);
  }
  void M;
  return pool[0];
}
