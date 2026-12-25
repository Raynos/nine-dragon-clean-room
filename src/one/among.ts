// A talk of several who stand or sit there (Standing): whoever has the word is in the picture, seen from beside the one who had it before him; all look at him, and
// he at the one he answers. Taken out of mission 12's hall, so that no mission writes it again.
import type { Game, Lens, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { films } from '../game/talk-view';
import { says } from './cabin';
import { flat, shot } from './m2/talks';
import type { Standing } from './standing';

/** he turns to it, as fast as somebody who listens */
export const turns = (game: Game, to: Vec, dt: number): void => { const { hero } = game, off = angDiff(hero.facing, Math.atan2(to.x - hero.pos.x, to.z - hero.pos.z)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); };
/** `quest`: 'm13/tea'; `folk`: who is here, by the names of the story's lines; `first` has the word first, and says it to `second` */
export function among(game: Game, quest: string, folk: Readonly<Record<string, Standing>>, first: string, second = 'tao', /** how much of the talk's lamp whoever has the word needs here, and how high it hangs over their eyes; left out: none */ light?: (who: string) => { much: number; up?: number } | null, /** how high his own eyes are over his feet: about 1.2 on a chair */ his = 1.55): Playing {
  const talk = game.talk(quest); let now = first, before = second;
  const at = (w: string): Vec => folk[w]?.pos ?? game.hero.pos, eyes = (w: string): number => folk[w]?.eyes ?? his;
  for (const [name, s] of Object.entries(folk)) { s.speaks = () => says(quest, game.line) === name; s.looks = () => at(now === name ? before : now); }
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), stop() { for (const s of Object.values(folk)) s.speaks = s.looks = null; if (light) films(null); talk.stop(); },
    tick(dt) { const w = says(quest, game.line); if (w && w !== now && (w === 'tao' || folk[w])) { before = now; now = w; } turns(game, at(now === 'tao' ? before : now), dt); return talk.tick(dt); },
    lens(): Lens { const a = at(now), b = at(before), d = Math.max(0.6, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, /* (two who sit close: from the side, or the one's back is all there is of the other) */ close = d < 1.3, far = close ? 0.55 : Math.max(1.05, Math.min(1.9, d * 0.75)), side = close ? 1.15 : 0.5, y = a.y + eyes(now), l = shot({ x: a.x + x * far + z * side, y: y + 0.08, z: a.z + z * far - x * side }, { x: a.x, y: y - 0.06, z: a.z }, 40), lit = light?.(now); if (light) films(lit ? { eye: l.eye, faces: [{ x: a.x, y, z: a.z }], ...lit } : null, game); return l; },
  };
}
