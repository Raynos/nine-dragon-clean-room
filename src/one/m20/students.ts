// Mission 20, the second landing: nine students with their hands on their hilts, and no fight. The young woman from Doctor Lin's bench stands in front, her left arm
// free. She looks out of the window at her mother's street, lays her sword on the stair, and unties the boy beside her. He walks up between them.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import { once } from '../m2/talks';
import { PUBLIC } from '../m4/folk';
import type { Goes } from '../plain';
import { Standing } from '../standing';
import { hillOf, STAIR } from './stairs';

const { top } = STAIR, V = (x: number, z: number): Vec => ({ x, y: top.y, z }), VIOLET = [0.13, 0.05, 0.17] as const;
export const NINE = { /** he comes so near before she speaks (m) */ near: 3.4, /** she speaks, lays it down, and then they step aside (s) */ lays: 8.5, aside: 11.5, /** he may pass at the latest then (s) */ goes: 13 } as const;
/** where each stands, and where he steps to */
const SPOTS = ([[0, 0], [-1.1, 0.7], [1.1, 0.7], [-2.2, 1.5], [0, 1.6], [2.2, 1.5], [-1.4, 2.5], [1.4, 2.5], [0, 3.2]] as const).map(([x, z]) => ({ at: V(x, top.z0 - 6 - z), to: V(Math.sign(x || (z > 1 ? 1 : -1)) * (2.6 + 0.35 * Math.abs(x)), top.z0 - 6 - z) }));
export const nine = once((game: Game) => SPOTS.map(({ at }, i) => { const r = PUBLIC[(i * 3 + 1) % PUBLIC.length]!, s = new Standing(game.scene, { ...r, seed: 2040 + i, params: { ...r.params, age: 17 + (i % 4), height: 1.62 + (i % 4) * 0.05, sex: i % 2 ? 0 : 1 }, outfit: { ...r.outfit, coat: { ...r.outfit.coat, col: [...VIOLET], trim: [0.3, 0.26, 0.2] }, sword: true } } as GangRole, { x: at.x, y: top.y, z: at.z, facing: 0 }); game.extras.add(s); s.hide(true); return s; }));
export const students: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('top'); game.light.reset(); hillOf().lit.gone.value = 1; const all = nine(game), { hero } = game, door = game.marks.door!.at; let t = 0, began = -1, laid = false, aside = false, out = false; for (const [i, s] of all.entries()) { s.hide(false); const out = V(6, top.z0 - 6); s.looks = () => (i || laid ? hero.pos : out); }
  const playing: Goes & Playing = {
    hands: 'walk', get to() { return began < 0 || t - began > NINE.aside ? door : null; }, skip() { out = true; },
    tick(dt) {
      t += dt; if (began < 0 && hero.pos.z < top.z0 - 6 + NINE.near) { began = t; game.cue('second-landing'); } const k = began < 0 ? -1 : t - began;
      if (k > NINE.lays && !laid) { laid = true; game.sound('rustle', all[0]!.pos); }
      if (k > NINE.aside && !aside) { aside = true; all.forEach((s, i) => { const { x, z } = SPOTS[i]!.to; s.goes(x, z, x > 0 ? -Math.PI / 2 : Math.PI / 2); }); }
      return out || (k > NINE.goes && Math.hypot(hero.pos.x - door.x, hero.pos.z - door.z) < 1.5) ? 'done' : 'on';
    }, stop() { for (const s of all) s.hide(true); },
  };
  return playing;
};
