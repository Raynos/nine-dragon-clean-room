// Forty homes in the piers and the rock behind them, left in one night: doors shut, nothing broken, nothing lit. Each has a room below and one above.
import { hash2 } from '../../core/rng';
import { doorway } from '../../look/doors/doors';
import { cage, creeper, leanTo } from '../../look/doors/hanging';
import { pipes, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { CEILING, DOOR, FLOOR, FRONTS, PROUD, windows, type Front } from './where';

const p = (scan: string, tint: V3, wet = 0.2, grime = 0.7): Paint => ({ scan, tint, wet, grime });
/** old blue paint over lime, peeling: under a warm lamp it goes to a dark blue-grey and stands back, so that the pale floor, the doors and the faces are what one sees */
const LIME: readonly Paint[] = [p('plaster-teal', [0.62, 0.78, 1.15]), p('plaster-mossy', [0.55, 0.72, 1.05]), p('plaster-pink', [0.75, 0.68, 0.8]), p('plaster-teal', [0.5, 0.7, 1])];
const LOW: readonly Paint[] = [p('tile-worn', [1.1, 1.35, 1.3], 0.7), p('tile-white', [1.1, 1.1, 1], 0.7), p('tile-brown', [1.4, 1, 0.8], 0.7)];
const HIGH = p('concrete-stained', [0.55, 0.64, 0.82], 0.4, 1), BLACK: Paint = { scan: 'plain', tint: [0.012, 0.012, 0.014], wet: 0.2 }, IRON = p('metal-flaking', [0.7, 0.66, 0.62], 0.5);
const HIGH_AT = 5.5, TOP = CEILING - FLOOR;

function front(s: Shape, f: Front, seed: number): void {
  const r = (k: number): number => hash2(seed + 40, k), w = f.wide / 2, holes: Hole[] = [], lime = LIME[Math.floor(r(1) * LIME.length)]!, low = LOW[Math.floor(r(2) * LOW.length)]!;
  for (const d of f.doors) { holes.push([d.x - DOOR.wide / 2, 0, d.x + DOOR.wide / 2, DOOR.high]); for (const q of windows(d)) holes.push([q.x - q.wide / 2, q.y, q.x + q.wide / 2, q.y + q.tall]); }
  const upTo = (a: number, b: number): Hole[] => holes.map((h): Hole => [h[0], Math.max(a, h[1]), h[2], Math.min(b, h[3])]).filter((h) => h[3] - h[1] > 0.01);
  wallWith(s, [-w, 0, w, 0.95], upTo(0, 0.95), low, PROUD - 0.01); wallWith(s, [-w, 0.95, w, HIGH_AT], upTo(0.95, HIGH_AT), lime, PROUD - 0.01); wallWith(s, [-w, HIGH_AT, w, TOP], [], HIGH, PROUD - 0.01);
  s.box([-w, 0.93, 0], [w, 0.985, 0.025], p('tile-brown', [0.7, 0.6, 0.5]), { skip: 'z' }); s.box([-w, HIGH_AT - 0.1, 0], [w, HIGH_AT + 0.06, 0.07], HIGH, { bevel: 0.015, skip: 'z' });
  s.quad([-w, 0, -PROUD + 0.012], [w, 0, -PROUD + 0.012], [w, HIGH_AT, -PROUD + 0.012], [-w, HIGH_AT, -PROUD + 0.012], BLACK);
  for (const d of f.doors) {
    const [beside, above] = windows(d) as [ReturnType<typeof windows>[0], ReturnType<typeof windows>[0]];
    s.at([d.x, 0, 0], 0, () => doorway(s, { seed: d.n, open: false, lamp: false, wide: DOOR.wide, high: DOOR.high, thick: PROUD, clear: f.wide < 3.6, plan: { number: d.n, hood: d.n % 3 ? 'none' : 'slab', frame: d.n % 8 === 5 ? 'timber' : undefined, bar: d.n % 5 === 0 ? 'chain' : 'gate' } as never }));
    for (const q of [beside, above]) window(s, { at: [q.x - q.wide / 2, q.y], wide: q.wide, tall: q.tall, lit: 0, room: d.n % 4, tint: [[1.5, 1.6, 1.4], [1.1, 1.6, 1.5], [1.9, 1.6, 1.2]][d.n % 3] as unknown as V3 });
    if (r(d.n + 20) < 0.4) s.at([above.x, above.y - 0.1, 0], 0, () => cage(s, { seed: d.n, wide: above.wide + 0.15, tall: above.tall + 0.15 }));
    else s.at([above.x, above.y + above.tall + 0.35, 0], 0, () => leanTo(s, { seed: d.n, wide: above.wide + 0.4, out: 0.45 }));
    // the meter, dead, and its cable up into the dark
    const x = d.x - d.side * (DOOR.wide / 2 + 0.26); if (Math.abs(x) < w - 0.15) { s.box([x - 0.11, 1.35, 0], [x + 0.11, 1.68, 0.1], IRON, { bevel: 0.012, skip: 'z' }); s.tube([[x, 1.68, 0.04], [x, HIGH_AT + 0.4, 0.04]], 0.014, IRON, 5); }
  }
  s.at([w - 0.12, 0, 0.02], 0, () => pipes(s, { from: 0, to: TOP, count: 2, radius: 0.045 })); if (r(9) < 0.5) creeper(s, dice(seed + 9), -w + 0.2, w - 0.4, HIGH_AT, 0.05, 1.1);
}
export function homes(s: Shape): void { FRONTS.forEach((f, i) => s.at(f.at, f.turn, () => front(s, f, i))); }
