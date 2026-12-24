// The start square on the best day of the climb (missions/m11-m15.md, M15, part 1): cut hats everywhere, and nobody cheers. They see him, and make room; a boy
// brings a card. The square is the city's own (where.ts); here are the people who fill it. Metres, y up; he comes from +z.
import type { Beat, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import { says } from '../cabin';
import { flat } from '../m2/talks';
import type { Set4 } from '../../look/hall/build';
import { PUBLIC } from '../m4/folk';
import { P } from '../../look/hall/paints';
import type { Goes } from '../plain';
import { shot } from '../standing';
import { company } from './company';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const SQUARE = { half: 15, /** he is in the middle of them: the boy comes (m) */ comes: 3, /** so near the boy holds it out (m) */ card: 1.5 } as const;
/** tea tables: three talks at them, of people he has fought with people he has not */
const TABLES = [[-6, 3.4], [6.4, 1.2], [-5.6, -3.2]] as const;

/** three tea tables with a stool on either side, that stand there for this one day */
export function drawTables(s: Set4): void { const { shape } = s; for (const [x, z] of TABLES) { s.box(x - 0.5, x + 0.5, 0.7, 0.76, z - 0.5, z + 0.5, P.wood); shape.box([x - 0.05, 0, z - 0.05], [x + 0.05, 0.7, z + 0.05], P.wood); for (const k of [-1, 1]) s.box(x + k * 0.95 - 0.2, x + k * 0.95 + 0.2, 0, 0.44, z - 0.2, z + 0.2, P.wood); for (const k of [-0.2, 0.18]) shape.tube([[x + k, 0.76, z + k], [x + k, 0.83, z + k]], 0.035, P.counter, 12, true); } }
export const SQUARE_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(0, 0.05, 7), facing: Math.PI } };

const HAT = { col: [0.42, 0.29, 0.13], radius: 0.28, height: 0.14, tilt: 0.05 } as const;
const hatted = (i: number): GangRole => { const r = PUBLIC[i % PUBLIC.length]!; return { ...r, seed: r.seed + 40 * i, outfit: { ...r.outfit, cap: null, hat: { ...HAT, col: [...HAT.col] } } } as GangRole; };
const BOY: GangRole = { ...hatted(3), seed: 1511, params: { sex: 0, age: 10, height: 1.32, build: -0.3, muscle: 0, skin: 0.4 } };
/** where they stand, and which way: with room between them for him, down the middle; and in twos at the sides: nobody stands alone with his hat */
const STAND = [[-2.4, 5.2, 1.4], [2.6, 4.4, -1.2], [-2.8, 0.6, 1.7], [2.9, -1.4, -1.6], [-2.1, -4.6, 0.5], [2.3, -5.2, -0.4], [7.6, -4, -2.2],
  [-8.4, 0.8, 1.2], [-7.5, 0.2, -1.9], [5, 5.8, -1.9], [4.1, 6.3, 1.4], [-5.2, 6.2, 1.8], [-4.3, 5.9, -1.3], [5.2, -3.6, 1.2], [6.1, -3.1, -1.9]] as const;
export const folk = company((put) => {
  const stand = STAND.map(([x, z, facing], i) => put(hatted(i), { x, z, facing })), sit = TABLES.flatMap(([x, z], i) => [-1, 1].map((k) => put(hatted(8 + i * 2 + (k + 1) / 2), { x: x + k * 0.95, z, facing: (-k * Math.PI) / 2, sits: true }))), boy = put(BOY, { x: 1.2, z: -5.6, facing: 0, busy: true });
  return { stand, sit, boy };
});

export const card: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); const { stand, sit, boy } = folk(game), { hero } = game; let talk: Playing | null = null, t = 0, came = false; const who = (): string | null => says('m15/card', game.line); let last = 'yun';
  for (const s of [...stand, ...sit]) s.looks = () => (flat(s.pos, hero.pos) < 6 ? hero.pos : null); boy.looks = () => hero.pos;
  const playing: Goes = {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, /** in among them, and then to the boy */ get to() { return talk ? null : came ? boy.pos : V(0, 0, 1); }, skip() { talk?.skip?.(); }, draw: (dt, k) => talk?.draw?.(dt, k),
    lens(): Lens | null { if (!talk) return null; const h = hero.pos, b = boy.pos, d = Math.max(0.5, flat(h, b)), x = (b.x - h.x) / d, z = (b.z - h.z) / d, k = game.camera.aspect; return last === 'tao' ? shot(V(h.x + x * 1.7 + z * 0.5, 1.5, h.z + z * 1.7 - x * 0.5), V(h.x, 1.45, h.z), 40, k) : shot(V(h.x - x * 0.9 + z * 0.8, 1.72, h.z - z * 0.9 - x * 0.8), V(b.x, 1.05, b.z), 44, k); },
    tick(dt) {
      if ((t += dt) > 1 && t - dt <= 1) game.cue('plain'); last = who() ?? last; if (talk) return talk.tick(dt);
      // (they make room: whoever is in his way takes a step aside)
      for (const [i, s] of stand.entries()) if (!s.walking && flat(s.pos, hero.pos) < 1.7) { const k = Math.sign(s.pos.x - hero.pos.x) || 1; s.goes(s.pos.x + k * 0.9, s.pos.z, STAND[i]![2], 1.1); }
      if (!came && hero.pos.z < SQUARE.comes) came = true; if (came) { const d = flat(boy.pos, hero.pos); if (d > SQUARE.card) { const k = (d - SQUARE.card + 0.1) / d; boy.goes(boy.pos.x + (hero.pos.x - boy.pos.x) * k, boy.pos.z + (hero.pos.z - boy.pos.z) * k, Math.atan2(hero.pos.x - boy.pos.x, hero.pos.z - boy.pos.z), 3.4); } else if (hero.grounded) { boy.put(boy.pos.x, boy.pos.z, Math.atan2(hero.pos.x - boy.pos.x, hero.pos.z - boy.pos.z)); hero.facing = Math.atan2(boy.pos.x - hero.pos.x, boy.pos.z - hero.pos.z); talk = game.talk('card'); } } return 'on';
    },
    stop() { talk?.stop(); for (const s of [...stand, ...sit, boy]) s.looks = null; },
  };
  return playing;
};
