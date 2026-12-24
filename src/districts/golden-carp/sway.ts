// What one has to know before a fight in the Golden Carp: the whole house hangs on four cables. When one of them parts it swings for a while, and at the end of each swing nobody in it
// keeps his footing: every enemy in the house staggers. He himself doesn't, he sees it coming (the lens leans with the house). Four winches on the deck let a cable go; Kwok has one cut in his fight.
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { BACK, CABLES, DOWN, EAST, O, ROOF, TERRACE, WEST } from './where';

/** s it swings after a cable; s from one end of a swing to the other; how far the lens leans (rad); how long whoever stands in it staggers (s), a strong one less */
export const SWAY = { lasts: 16, swing: 2.6, leans: .045, reels: 1.1, strong: .55 } as const;
let left = 0, t = 0, ends = 0;
/** how far through its swing the house is, -1 to 1, and less towards the end */
export const leans = (): number => (left > 0 ? Math.sin(t * Math.PI / SWAY.swing) * Math.min(1, left / 5) : 0);
export const swings = (): boolean => left > 0;
/** a cable has parted */
export function parts(secs: number = SWAY.lasts): void { if (left <= 0) { t = 0; ends = 0; } left = Math.max(left, secs); }
export const rests = (): void => { left = 0; };
/** in the house, or on its deck */
export const inHouse = ({ x, y, z }: Vec): boolean => x > O.x + WEST && x < O.x + EAST && z > O.z + BACK - 3 && z < O.z + TERRACE.z1 && y > O.y + DOWN - 1 && y < O.y + ROOF + 6;
/** which winch that is, by the name the levers call it */
export const cable = (name: string): number => { const n = Number(/^golden-carp\.cable (\d)$/.exec(name)?.[1] ?? -1); return n >= 0 && n < CABLES.length ? n : -1; };

export function swinging(game: Game): Extra {
  return {
    tick(dt) {
      if (left <= 0) return; left -= dt; t += dt; const { hero, fight, cam } = game, his = inHouse(hero.pos), n = Math.floor(t / SWAY.swing + .5); if (n === ends) return; ends = n;
      // (at the end of a swing, where it turns round)
      if (his) { cam.shake(.35); game.sound('groan', hero.pos); } for (const f of fight.foes) if (f.awake && f.alive && !f.yielded && f.st !== 'air' && inHouse(f.pos)) f.reel(f.kind.elite ? SWAY.strong : SWAY.reels, false);
    },
    // (the picture's own lens, which is set anew for every picture before this)
    draw() { if (left > 0 && inHouse(game.hero.pos)) { game.camera.rotateZ(leans() * SWAY.leans); game.camera.updateMatrixWorld(true); } },
    stop: rests,
  };
}
