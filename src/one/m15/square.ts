// The start square on the best day of the climb (missions/m11-m15.md, M15, part 1): cut hats everywhere, and nobody cheers. They see him, and make room; a boy
// brings a card. A first plain staging in a place of its own. Metres, y up; he comes from +z.
import type { Beat, BuildPlace, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import { dice } from '../../look/stand/street';
import { says } from '../cabin';
import { flat, once } from '../m2/talks';
import { Set4 } from '../m4/build';
import { PUBLIC } from '../m4/folk';
import { P, type Paint } from '../m4/paints';
import { Standing, shot } from '../standing';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const SQUARE = { half: 15, /** he is in the middle of them: the boy comes (m) */ comes: 4, /** so near the boy holds it out (m) */ card: 1.5 } as const;
/** tea tables: three talks at them, of people he has fought with people he has not */
const TABLES = [[-6.4, 4.6], [6.6, 2.2], [-5.8, -4.4]] as const;

export const square: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1501), { half: h } = SQUARE; s.floor(-h, h, 0, -h, h + 4, P.paving);
  for (const [x0, x1, z0, z1] of [[-h - 5, -h, -h - 5, h + 9], [h, h + 5, -h - 5, h + 9], [-h, h, -h - 5, -h], [-h, h, h + 4, h + 9]] as const) {
    const long = Math.max(x1 - x0, z1 - z0), alongX = x1 - x0 > z1 - z0; for (let k = 0; k < long; k += 5) { const top = 8 + r() * 9, a = alongX ? x0 + k : x0, b = alongX ? Math.min(x1, a + 5) : x1, c = alongX ? z0 : z0 + k, d = alongX ? z1 : Math.min(z1, c + 5); s.box(a, b, 0, top, c, d, [P.plaster, P.pink, P.teal, P.cast][Math.floor(r() * 4)]!);
      const face = alongX ? (z0 < 0 ? d : c) : x0 < 0 ? b : a, out = alongX ? (z0 < 0 ? 1 : -1) : x0 < 0 ? 1 : -1; for (let y = 3.4; y < top - 1; y += 2.7) for (const q of [0.9, 2.9]) { const w = r() < 0.7, m = (alongX ? a : c) + q, lit: Paint = { scan: 'plain', tint: w ? [1, 0.76, 0.46] : [0.16, 0.2, 0.24], glow: w ? 0.3 : 0 }; const [i, j] = [Math.min(face, face + out * 0.05), Math.max(face, face + out * 0.05)]; if (alongX) shape.box([m, y, i], [m + 1.1, y + 1.3, j], lit); else shape.box([i, y, m], [j, y + 1.3, m + 1.1], lit); } }
  }
  for (const [x, z] of TABLES) { s.box(x - 0.5, x + 0.5, 0.7, 0.76, z - 0.5, z + 0.5, P.wood); shape.box([x - 0.05, 0, z - 0.05], [x + 0.05, 0.7, z + 0.05], P.wood); for (const k of [-1, 1]) s.box(x + k * 0.95 - 0.2, x + k * 0.95 + 0.2, 0, 0.44, z - 0.2, z + 0.2, P.wood); for (const k of [-0.2, 0.18]) shape.tube([[x + k, 0.76, z + k], [x + k, 0.83, z + k]], 0.035, P.counter, 12, true); s.lamp([x, 2.5, z], [1, 0.72, 0.4], 14, 8); }
  // the hat seller: a stall of them, plain ones and cut ones
  s.box(9.6, 11.6, 0, 0.9, -7.6, -3.6, P.wood); for (let i = 0; i < 9; i++) { const x = 10 + (i % 2) * 0.8, z = -7.2 + Math.floor(i / 2) * 0.8; shape.tube([[x, 0.92, z], [x, 0.98, z], [x, 1.08, z]], 0.24, { scan: 'plain', tint: [0.42, 0.29, 0.13], wet: 0 }, 18, true); } shape.box([9.5, 2.4, -7.8], [12, 2.46, -3.4], P.roof); for (const z of [-7.6, -3.6]) shape.tube([[9.6, 0, z], [9.6, 2.4, z]], 0.04, P.wood, 6, true); s.lamp([10.4, 2.1, -5.6], [1, 0.72, 0.4], 16, 8);
  return { look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, gone: -6, lights: { clock: 17.4, faces: 0.7 }, marks: { start: { at: V(0, 0.02, h + 2), facing: Math.PI } }, box: { min: V(-h, -0.5, -h), max: V(h, 2, h + 4) } };
};

const HAT = { col: [0.42, 0.29, 0.13], radius: 0.28, height: 0.14, tilt: 0.05 } as const;
const hatted = (i: number): GangRole => { const r = PUBLIC[i % PUBLIC.length]!; return { ...r, seed: r.seed + 40 * i, outfit: { ...r.outfit, cap: null, hat: { ...HAT, col: [...HAT.col] } } } as GangRole; };
const BOY: GangRole = { ...hatted(3), seed: 1511, params: { sex: 0, age: 10, height: 1.32, build: -0.3, muscle: 0, skin: 0.4 } };
/** where they stand, and which way: with room between them for him, down the middle */
const STAND = [[-2.6, 9, 1.4], [2.9, 7.6, -1.2], [-3.2, 2.2, 1.7], [3.4, -1.4, -1.6], [-2.2, -6.6, 0.5], [2.4, -8, -0.4], [10.2, -2.8, -2.2]] as const;
export const folk = once((game: Game) => {
  const put = (role: GangRole, x: number, z: number, facing: number): Standing => { const s = new Standing(game.scene, role, { x, z, facing }); s.idle = game.camera; game.extras.add(s); return s; };
  const stand = STAND.map(([x, z, f], i) => put(hatted(i), x, z, f)), sit = TABLES.flatMap(([x, z], i) => [-1, 1].map((k) => { const s = put(hatted(8 + i * 2 + (k + 1) / 2), x + k * 0.95, z, (-k * Math.PI) / 2); s.st.mode = 'sit'; s.st.seat = 0.46; return s; })), boy = put(BOY, 1.2, -9, 0); boy.idle = null;
  return { stand, sit, boy };
});

export const card: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); const { stand, sit, boy } = folk(game), { hero } = game; let talk: Playing | null = null, t = 0, came = false; const who = (): string | null => says('m15/card', game.line); let last = 'yun';
  for (const s of [...stand, ...sit]) s.looks = () => (flat(s.pos, hero.pos) < 6 ? hero.pos : null); boy.looks = () => hero.pos;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, skip() { talk?.skip?.(); }, draw: (dt, k) => talk?.draw?.(dt, k),
    lens(): Lens | null { if (!talk) return null; const h = hero.pos, b = boy.pos, d = Math.max(0.5, flat(h, b)), x = (b.x - h.x) / d, z = (b.z - h.z) / d, k = game.camera.aspect; return last === 'tao' ? shot(V(h.x + x * 1.7 + z * 0.5, 1.5, h.z + z * 1.7 - x * 0.5), V(h.x, 1.45, h.z), 40, k) : shot(V(h.x - x * 0.9 + z * 0.8, 1.72, h.z - z * 0.9 - x * 0.8), V(b.x, 1.05, b.z), 44, k); },
    tick(dt) {
      if ((t += dt) > 1 && t - dt <= 1) game.cue('plain'); last = who() ?? last; if (talk) return talk.tick(dt);
      // (they make room: whoever is in his way takes a step aside)
      for (const [i, s] of stand.entries()) if (!s.walking && flat(s.pos, hero.pos) < 1.7) { const k = Math.sign(s.pos.x - hero.pos.x) || 1; s.goes(s.pos.x + k * 0.9, s.pos.z, STAND[i]![2], 1.1); }
      if (!came && hero.pos.z < SQUARE.comes) came = true; if (came) { const d = flat(boy.pos, hero.pos); if (d > SQUARE.card) { const k = (d - SQUARE.card + 0.1) / d; boy.goes(boy.pos.x + (hero.pos.x - boy.pos.x) * k, boy.pos.z + (hero.pos.z - boy.pos.z) * k, Math.atan2(hero.pos.x - boy.pos.x, hero.pos.z - boy.pos.z), 3.4); } else if (hero.grounded) { boy.put(boy.pos.x, boy.pos.z, Math.atan2(hero.pos.x - boy.pos.x, hero.pos.z - boy.pos.z)); talk = game.talk('card'); } } return 'on';
    },
    stop() { talk?.stop(); for (const s of [...stand, ...sit, boy]) s.looks = null; },
  };
};
