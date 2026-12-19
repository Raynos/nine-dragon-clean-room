// The packs the win rates are measured on, and one fight against one of them.
import { ORDINARY } from '../../src/combat/bot';
import type { KindId } from '../../src/foes/data';
import { ring } from './ring';
import { share } from './watch';

export const PACKS: [string, number, KindId[]][] = [
  ['Golden Carp, level 1', 1, ['cleaver_boy', 'cleaver_boy', 'toll_shooter']],
  ['Golden Carp, level 2', 2, ['cleaver_boy', 'cleaver_boy', 'toll_shooter', 'runner']],
  ['Neon Visors, level 3', 3, ['visor_blade', 'visor_blade', 'visor_gunner']],
  ['Painted Faces, level 4', 4, ['painted_knife', 'painted_knife', 'rope_dart', 'lantern_smoker']],
  ['Neon Visors, level 5', 5, ['visor_blade', 'visor_blade', 'visor_gunner', 'lookout']],
  ['jiangshi and a smoker, level 6', 6, ['hopper', 'hopper', 'hopper', 'lantern_smoker']],
];
/** one fight to the end: `kinds` at level `foes` against a hero of level `hero` */
export const fight = async (kinds: KindId[], hero: number, foes: number, seed: number, skill = ORDINARY) => {
  const r = await ring({ level: hero, seed });
  const fs = r.face(kinds, 9, foes);
  r.play(skill, seed);
  r.run(120, () => r.fighter.down || (fs.every((f) => !f.alive) && !r.fight.fighting));
  return { won: r.fighter.alive && !r.fight.fighting, left: share(r), t: r.fight.time };
};
