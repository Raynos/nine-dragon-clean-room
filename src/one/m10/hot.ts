// The hot floor of the tenth mission: a hall of the gate foundry late in the morning. A runner of iron lies across it; the way over is three ladles that hang on
// their chains. One torch man on this side and one on the other, and at the far end a small quiet door without a sign. A place of its own till The Foundry (D11)
// has it.
//
// Metres, y up. He comes from +z and looks to -z.
import type { Beat, BuildPlace, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { send } from '../../foes/kinds';
import { bakeNoise } from '../../look/noise';
import { steamMesh, type Steam } from '../../look/parts/steam';
import { dice } from '../../look/stand/street';
import { flat } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0, z), facing });
/** half its width, its two ends, how high; the trench across it and how deep; the ladles he crosses on, and how wide each is */
export const HOT = { hx: 7, z0: -11, z1: 27.5, high: 12, trench: [2, 11.5], deep: 3.2, ladles: [V(-1.4, 0, 9.4), V(1.3, 0.15, 6.7), V(-0.9, 0, 4.1)], r: 1.05, men: [V(1.5, 0, 14.5), V(-1, 0, -3)], door: V(0, 0, -10.2) } as const;
/** what a heavy blow still does to him through a perfect Stop, for his sword is cracked: so much of his full health */
export const CRACKED = 0.08;

export const hall: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(1012), { hx, z0, z1, high, trench: [a, b], deep } = HOT, FIRE = [1, 0.42, 0.12] as const, DAY = [1, 0.93, 0.82] as const;
  const BRICK: Paint = { scan: 'paving-blocks', tint: [0.38, 0.25, 0.2], wet: 0, grime: 1 }, IRON: Paint = { ...P.iron, tint: [0.21, 0.21, 0.22] }, PLATE: Paint = { scan: 'metal-sheet', tint: [0.27, 0.26, 0.26], wet: 0.1, grime: 0.8 }, SOOT: Paint = { ...P.dark, tint: [0.13, 0.12, 0.12], grime: 1 }, YELLOW: Paint = { scan: 'metal-flaking', tint: [0.75, 0.5, 0.1], wet: 0, grime: 0.8 }, HOTTEST: Paint = { scan: 'plain', tint: [1, 0.34, 0.06], glow: 0.8 };
  s.floor(-hx - 0.5, hx + 0.5, 0, b, z1 + 0.5, PLATE); s.floor(-hx - 0.5, hx + 0.5, 0, z0 - 0.5, a, PLATE); for (const z of [a - 0.12, b]) shape.box([-hx, 0, z], [hx, 0.02, z + 0.12], YELLOW);
  // the trench: brick sides, a crust with the bright iron running through it
  s.box(-hx, hx, -deep, -0.02, b, b + 0.4, BRICK, { ghost: true }); s.box(-hx, hx, -deep, -0.02, a - 0.4, a, BRICK, { ghost: true }); s.floor(-hx, hx, -deep, a, b, HOTTEST, 0.4); for (let i = 0; i < 70; i++) { const x = -hx + r() * hx * 2, z = a + 0.3 + r() * (b - a - 0.6), k = 0.25 + r() * 0.8; if (Math.abs(z - (a + b) / 2) > 0.9 || r() < 0.2) shape.box([x - k, -deep, z - k * 0.6], [x + k, -deep + 0.05 + r() * 0.08, z + k * 0.6], SOOT, { bevel: 0.02 }); }
  for (const x of [-4.4, 0, 4.4]) shape.lamp({ at: [x, -deep + 1, (a + b) / 2], colour: FIRE, power: 130, reach: 14, kind: 'lamp' });
  // the ladles: an iron bucket with a lid to stand on, its yoke, and the chain up to the beam it hangs from
  for (const { x, y, z } of HOT.ladles) {
    const R = HOT.r; shape.tube([[x, y - 1.7, z], [x, y - 0.1, z]], R * 0.86, IRON, 20, true); for (const h of [-1.5, -0.9, -0.3]) shape.tube([[x, y + h, z], [x, y + h + 0.1, z]], R * 0.92, SOOT, 20); shape.tube([[x, y - 0.1, z], [x, y, z]], R, YELLOW, 20, true); s.box(x - R * 0.9, x + R * 0.9, y - 0.3, y, z - R * 0.9, z + R * 0.9, IRON, { unseen: true, tone: 'floor', clear: true });
    for (const k of [-1, 1]) shape.tube([[x + k * (R + 0.06), y - 0.6, z], [x + k * (R + 0.06), y + 2.5, z]], 0.045, IRON, 8); shape.box([x - R - 0.12, y + 2.45, z - 0.07], [x + R + 0.12, y + 2.62, z + 0.07], IRON, { bevel: 0.02 }); for (let i = 0; y + 2.7 + i * 0.16 < high - 0.7; i++) shape.box([x - (i % 2 ? 0.05 : 0.018), y + 2.64 + i * 0.16, z - (i % 2 ? 0.018 : 0.05)], [x + (i % 2 ? 0.05 : 0.018), y + 2.78 + i * 0.16, z + (i % 2 ? 0.018 : 0.05)], IRON);
  }
  // walls, ribs, the crane's beams, and a black roof with four holes the noon comes in by
  for (const side of [-1, 1]) { const w = side * hx, o = side * (hx + 0.5); s.box(Math.min(w, o), Math.max(w, o), -deep, high, z0 - 0.5, z1 + 0.5, BRICK); for (let z = z0 + 2; z < z1; z += 4.4) shape.box([Math.min(w, w - side * 0.25), 0, z - 0.17], [Math.max(w, w - side * 0.25), high, z + 0.17], IRON); shape.box([Math.min(w, w - side * 0.5), 8.6, z0], [Math.max(w, w - side * 0.5), 9, z1], IRON); }
  for (const { z } of HOT.ladles) shape.box([-hx, high - 0.75, z - 0.14], [hx, high - 0.35, z + 0.14], IRON); s.box(-hx, hx, 0, high, z1, z1 + 0.5, BRICK);
  const holes: [number, number, number, number][] = [[-4.6, -2.2, 13.5, 16], [1.8, 4.4, 18, 20.4], [1.6, 4.2, -4.6, -2.2], [-4.4, -2, -0.2, 1.8]]; { const cuts = [...new Set([z0 - 0.5, z1 + 0.5, ...holes.flatMap((h) => [h[2], h[3]])])].sort((p, q) => p - q); for (let i = 0; i + 1 < cuts.length; i++) { const [p, q] = [cuts[i], cuts[i + 1]], hole = holes.find((h) => h[2] <= p && h[3] >= q); if (hole) { s.box(-hx - 0.5, hole[0], high, high + 0.3, p, q, SOOT); s.box(hole[1], hx + 0.5, high, high + 0.3, p, q, SOOT); } else s.box(-hx - 0.5, hx + 0.5, high, high + 0.3, p, q, SOOT); } }
  // the far wall with the small quiet door
  s.box(-hx, -0.62, 0, high, z0 - 0.5, z0, BRICK); s.box(0.62, hx, 0, high, z0 - 0.5, z0, BRICK); s.box(-0.62, 0.62, 2.15, high, z0 - 0.5, z0, BRICK); s.box(-0.62, 0.62, 0, 2.15, z0 - 0.3, z0 - 0.2, P.wood); shape.tube([[0.4, 1.02, z0 - 0.2], [0.4, 1.02, z0 - 0.12]], 0.035, P.brass, 10, true); s.lamp([0, 2.65, z0 + 0.25], [1, 0.75, 0.48], 22, 6);
  // what stands along the walls: moulds in rows, bars, a heap of sand. None of it in his way
  for (const side of [-1, 1]) for (const z of [21.5, 18.6, 13.6, -1.5, -5.4, -8.2]) { const x = side * (hx - 0.8), k = 0.42 + r() * 0.12; if (r() < 0.6) { s.box(x - k, x + k, 0, 0.5, z - 0.9, z + 0.9, IRON, { bevel: 0.03 }); s.box(x - k * 0.9, x + k * 0.9, 0.5, 0.95, z - 0.8, z + 0.8, { ...IRON, tint: [0.3, 0.27, 0.24] }, { bevel: 0.03 }); for (const e of [-0.5, 0.5]) shape.tube([[x, 0.95, z + e], [x, 1.0, z + e]], 0.12, r() < 0.5 ? HOTTEST : SOOT, 12, true); } else { s.box(x - 0.5, x + 0.5, 0, 0.8, z - 1, z + 1, IRON, { unseen: true, clear: true }); for (let i = 0; i < 9; i++) shape.tube([[x - 0.36 + (i % 3) * 0.36, 0.14 + Math.floor(i / 3) * 0.24, z - 1 + r() * 0.2], [x - 0.36 + (i % 3) * 0.36, 0.14 + Math.floor(i / 3) * 0.24, z + 0.9 + r() * 0.2]], 0.11, IRON, 8, true); } }
  for (const side of [-1, 1]) for (const z of [20, 15.6, -1.4, -6.6]) s.lamp([side * (hx - 0.35), 3.2, z], [1, 0.72, 0.46], 24, 9); for (const h of holes) shape.lamp({ at: [(h[0] + h[1]) / 2, high - 1.5, (h[2] + h[3]) / 2], colour: DAY, power: 60, reach: 15, kind: 'lamp' });
  const wisps: Steam[] = [[-5, -deep, 8, 1.6], [4.6, -deep, 5, 1.6], [5.4, 0.9, 13.6, 0.3]].map(([x, y, z, w]) => ({ at: [x, y, z], high: 6, wide: w, thick: 0.4 })), steam = steamMesh(wisps, shape.lamps, bakeNoise());
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [steam.mesh], lights: { clock: 11.4, bearing: 160, open: 0.6, faces: 0.9 }, draw: (dt) => { steam.time.value += dt; },
    marks: { start: mark(0, 21.5), over: mark(0, 0.4) }, box: { min: V(-hx, -deep, z0), max: V(hx, 2, z1) },
  };
};

/** Past two torch men and over the ladles to the small door. Whoever falls stands again where he last stood well, and it has cost him something */
export const floor: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('start'); const { fight, hero } = game, level = fight.fighter.level, men = HOT.men.map((at) => send(fight, 'torch', level, { ...at }, { facing: 0 })), left = (): number => men.filter((f) => f.alive && !f.gone && !f.yielded).length; let stood: Vec = V(0, 0, 21.5), done = false;
  let on = true; fight.on((e) => { if (!on || e.type !== 'parry') return; const { tell } = e as unknown as { tell: { attack: { heavy?: boolean } } }, { fighter } = fight; if (tell.attack.heavy) { fighter.hp = Math.max(1, fighter.hp - Math.ceil(fighter.maxHp * CRACKED)); game.sound('steel_snap', hero.pos); } });
  const near = (): boolean => flat(hero.pos, HOT.door) < 1.7;
  return {
    hands: 'all', to: HOT.door, use: () => (near() && !left() ? { at: HOT.door, word: 'Go in', press() { done = true; } } : null), skip() { done = true; },
    tick() {
      const h = hero.pos; /* (they belong to no camp that would wake them: each of them sees him when he comes near) */ for (const f of men) if (f.open && !f.awake && flat(f.pos, h) < 7) f.wake(); if (hero.grounded && h.y > -0.4) stood = { ...h }; if (h.y < -1.6) { const { fighter } = fight, safe = stood.z > HOT.trench[1] ? stood : stood.z < HOT.trench[0] ? stood : V(0, 0, HOT.trench[1] + 1.2); hero.teleport({ ...safe, y: safe.y + 0.05 }, hero.facing); fighter.hp = Math.max(1, fighter.hp - Math.ceil(fighter.maxHp * 0.15)); game.sound('flame_burst', safe); }
      if (fight.fighter.down || !fight.fighter.alive) return 'lost'; return done ? 'done' : 'on';
    },
    stop() { on = false; for (const f of men) if (!f.gone) fight.remove(f); },
  } as Playing;
};
