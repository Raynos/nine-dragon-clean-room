// What hangs between the hall's twelve pillars and over its ring of counters: wires with enamel lamps, poles with fish, nets, scales and price boards.
// The same in the city and in mission 4; only in the city (`open`) do the lamps burn.
//
//   hanging(s, open)   the wires, poles and ropes, and the light          hungThings()   the pieces that are models: in with the counters' (furnish.ts, `loose`)
//
// Free, in the hall's metres: nothing within 10.6 m of the middle; nothing lower than 2.6 m; none in the gap of the noodle bar and in the one he comes in
// by, for the fight's lens looks out under all this, and the talks look at her sign. Nothing here is solid, and nothing is teal or pink: those are Madam Rain's.
import { hash2 } from '../../core/rng';
import type { DrownedMarketName } from '../../look/catalogue/drowned-market';
import { WARM } from '../../look/parts/parts';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import { round } from './where';

/** a gap between two pillars: so far out is its wire, and so far from its middle do the pillars stand */
const OUT = 17.4, HALF = 3.44;
/** the pole over the counters' backs, and the wire above it */
const POLE = 4, WIRE = 5;
/** the gaps that have something: all but the one he comes in by and the noodle bar's; and those with a net over the pole's left half */
const GAPS = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11] as const, NETS = new Set<number>([2, 5, 8, 10]);
const BAMBOO: Paint = { scan: 'wood-planks', tint: [0.62, 0.5, 0.28], grime: 0.6, wet: 0.2 }, ROPE: Paint = { scan: 'plain', tint: [0.2, 0.16, 0.1], wet: 0 };

/** in one gap, x along it and +z to the water's middle: where the lamps hang (their cable from `y` down), and the models by their upper end */
interface Gap { deg: number; wire(x: number): number; pole: number; post: { x: number; side: number }; lamps: { x: number; y: number; z: number; cable: number; /** it lights what is under it, the others only shine */ light: boolean }[]; things: { name: DrownedMarketName; at: V3; turn: number }[] }
function gap(g: number, i: number): Gap {
  const r = (k: number): number => hash2(g + 400, k), sag = 0.3 + r(0) * 0.25, wire = (x: number): number => WIRE - sag * (1 - (x / HALF) ** 2), pole = POLE + (r(1) - 0.5) * 0.24, lamps: Gap['lamps'] = [], things: Gap['things'] = [];
  for (const [k, x] of [-2.1, 0.1, 2.2].entries()) if (k === 1 || r(k + 2) < 0.7) { const at = x + (r(k + 5) - 0.5) * 0.7; lamps.push({ x: at, y: wire(at), z: 0, cable: 0.75 + r(k + 8) * 0.5, light: k === 1 }); }
  // (over each counter's corner a crooked pole carries one more, out towards the water)
  const side = i % 2 ? 1 : -1, post = { x: side * 2.35, side }; lamps.push({ x: post.x - side * 0.19, y: 4.09, z: 2.65, cable: 0.4 + r(20) * 0.2, light: false });
  // what the last day left on the pole
  const hang = (name: DrownedMarketName, x: number, y = pole - 0.03, turn = (r(Math.round(x * 9) + 40) - 0.5) * 16): void => { things.push({ name, at: [x, y, -0.3], turn }); };
  if (NETS.has(g)) hang('net', -1.5, pole - 1.38, 0);
  for (let x = NETS.has(g) ? 0.3 : -2.9, k = 0; k < 9; k++) {
    const what = r(k + 90), [name, wide]: readonly [DrownedMarketName | null, number] = what < 0.45 ? ['dried-fish-bar', 1.3] : what < 0.62 ? ['price-board', 0.7] : what < 0.76 ? ['market-scale', 0.6] : what < 0.9 ? ['squid-bundle', 0.42] : [null, 0.5];
    if (x + wide > 3) break; if (name) hang(name, x + wide / 2, name === 'dried-fish-bar' ? pole - 0.16 : undefined); x += wide;
  }
  return { deg: g * 30, wire, pole, post, lamps, things };
}
/** something turned on a lathe: how wide it is at each height */
function turned(s: Shape, [x, y, z]: V3, rows: readonly (readonly [y: number, r: number])[], paint: Paint, n: number, inside = false): void {
  const at = (i: number, k: number): V3 => { const a = (k / n) * Math.PI * 2, [h, r] = rows[i]; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; };
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) { const q = [at(i + 1, k + 1), at(i + 1, k), at(i, k), at(i, k + 1)] as const; if (inside) s.quad(q[3], q[2], q[1], q[0], paint); else s.quad(...q, paint); }
}

export function hanging(s: Set4, open: boolean): void {
  const { shape } = s;
  for (const [i, g] of GAPS.entries()) {
    const { deg, wire, pole, post: { x, side }, lamps, things } = gap(g, i), [cx, cz] = round(deg, OUT);
    shape.at([cx, 0, cz], deg + 180, () => {
      for (const q of [-1, 1]) for (const [y, z] of [[WIRE, 0], [pole - 0.02, -0.3]] as const) shape.box([q * HALF - 0.05, y - 0.08, z - 0.09], [q * HALF + 0.05, y + 0.08, z + 0.09], P.iron, { bevel: 0.01 });
      shape.tube(Array.from({ length: 9 }, (_, k): V3 => { const u = -HALF + (k / 8) * HALF * 2; return [u, wire(u), 0]; }), 0.011, P.black, 5);
      shape.tube([[-HALF, pole, -0.3], [0, pole - 0.03, -0.3], [HALF, pole, -0.3]], 0.032, BAMBOO, 7); for (const u of [-1.7, 1.6]) shape.tube([[u, wire(u), 0], [u, pole + 0.02, -0.3]], 0.006, ROPE, 4);
      for (const { name, at: [u, y, z] } of things) if (name === 'dried-fish-bar') for (const q of [-0.45, 0.45]) shape.tube([[u + q, pole + 0.02, z], [u + q, y - 0.02, z]], 0.005, ROPE, 4);
      const back = 1.45; shape.tube([[x, 1.3, back], [x + side * 0.03, 2.7, back + 0.02], [x, 3.75, back + 0.06], [x - side * 0.1, 4.05, back + 0.45], [x - side * 0.2, 4.12, back + 1.25]], 0.028, BAMBOO, 7, true); for (const y of [1.75, 2.48]) shape.tube([[x, y, back], [x, y + 0.07, back]], 0.042, ROPE, 8, true);
      for (const l of lamps) {
        const y = l.y - l.cable; shape.tube([[l.x, l.y, l.z], [l.x, y, l.z]], 0.008, P.black, 5); if (!open) continue;
        // (it burns: the bulb, and its shine on the cream inside of the shade)
        turned(shape, [l.x, y, l.z], [[-0.1, 0.012], [-0.14, 0.034], [-0.185, 0.045], [-0.225, 0.032], [-0.24, 0.004]], { scan: 'plain', tint: WARM, glow: 0.9 }, 10);
        if (l.light) shape.lamp({ at: [l.x, y - 0.32, l.z], colour: WARM, power: 17, reach: 11, kind: 'lamp' });
      }
    });
  }
}
export function hungThings(): Gap['things'] {
  return GAPS.flatMap((g, i) => {
    const { deg, lamps, things } = gap(g, i), a = ((deg + 180) * Math.PI) / 180, [cx, cz] = round(deg, OUT);
    return [...things, ...lamps.map((l) => ({ name: 'shade-lamp' as const, at: [l.x, l.y - l.cable, l.z] as V3, turn: l.x * 90 }))].map(({ name, at: [x, y, z], turn }) => ({ name, at: [cx + x * Math.cos(a) + z * Math.sin(a), y, cz - x * Math.sin(a) + z * Math.cos(a)] as V3, turn: deg + 180 + turn }));
  });
}
