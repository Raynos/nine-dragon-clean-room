// The rail over the gorge holds whoever runs or jumps at it as well: 80 m of nothing are under it. No wall stands there, for the lens would be pushed into
// his back by it. Only his way outwards ends at the rail; along it, up and back he goes as he likes, and on his hook he goes where that takes him.
import type { Game } from '../../../pages/one/types';
import type { Extra } from '../../../pages/one/types';
import { LEDGE, OVER, PIECE, edge, toCity, toHollow } from './where';

/** m from the floor's end to his middle when he leans on the rail; so far past that he is out already, by his hook, and nothing calls him back; and how high it holds */
export const LEANS = 0.85, OUT = 1.1, HIGH = 9;
/** Where his middle is held, or null: he is not at the rail */
export function held(p: { x: number; y: number; z: number }): { x: number; y: number; z: number } | null {
  const { q, y, s } = toHollow(p); if (s < LEDGE[0] || s > PIECE[1] || y < -0.3 || y > HIGH || /* (on the way over the slab) */ (s > OVER.north && s < OVER.south)) return null; const at = edge(s) - LEANS;
  return q <= at + 0.02 || q > at + OUT ? null : toCity(at, y, s);
}
export function holds(game: Game): Extra {
  const out = toCity(1, 0, 0), from = toCity(0, 0, 0), x = out.x - from.x, z = out.z - from.z;
  return {
    tick() {
      const { hero } = game; if (hero.st === 'zip' || hero.st === 'vault' || hero.st === 'dead') return; const to = held(hero.pos); if (!to) return;
      const way = hero.vel.x * x + hero.vel.z * z; if (way > 0) { hero.vel.x -= x * way; hero.vel.z -= z * way; } hero.carry(to, 0);
    },
    stop() {},
  };
}
