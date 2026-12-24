// A fight in stages, each a beat of its own: whoever loses begins that stage again with all his health, so whoever won the one before may not be worse off for it. (Into the last stage
// of the last duel somebody came with 1 % and fell to one blow, then began it again whole: to lose was the better way in, 24 December 2026.)
// So he takes a breath as the next stage begins, to be heard and seen: his chest fills, and his health rises to `share` of it, if he has less. Whoever has more keeps what he has.
import type { Cue, Extra } from '../../pages/one/types';

export const BREATH = { /** of his full health */ share: 0.6, /** s that it takes */ secs: 1.1, /** how far his chest goes back (rad) */ chest: 0.13 } as const;
/** Call it where a stage begins. `fresh` and `tries` as the beat has them: he comes back to it, and is whole already */
export function breathes({ game, fresh, tries }: Pick<Cue, 'game' | 'fresh' | 'tries'>): void {
  const { fighter } = game.fight, gives = Math.ceil(fighter.maxHp * BREATH.share) - fighter.hp; if (fresh || tries || !fighter.alive || gives <= 0) return;
  let t = 0, given = 0; game.sound('duel_breath');
  const it: Extra = {
    /* (added bit by bit, and not set: a blow that finds him meanwhile takes what it takes) */
    tick(dt) { t += dt; if (!fighter.alive) { it.stop(); return; } const now = gives * Math.min(1, t / BREATH.secs); fighter.hp = Math.min(fighter.maxHp, fighter.hp + now - given); given = now; if (t >= BREATH.secs) { fighter.hp = Math.round(fighter.hp); it.stop(); } },
    draw() { const { him } = game, chest = him?.bones?.[him.rig.id.chest!]; if (chest) chest.rotation.x -= BREATH.chest * Math.sin(Math.PI * Math.min(1, t / BREATH.secs)); },
    stop() { game.extras.delete(it); },
  };
  game.extras.add(it);
}
