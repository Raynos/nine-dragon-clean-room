// The leaves of the red door: the old ones, carved and studded, and the planks of the night of mission 3 (missions/m01-m05.md, M3). They stand in their frame, fall
// flat into the hall, are gone, or are lifted from the hall's wall to their hinges. Everything in the doorway's own metres: its middle on the sill at the origin, out to +z.
import * as THREE from 'three/webgpu';
import { Shape, type Paint } from '../parts/shape';
import { goldBird } from './door-gold';

/** half the doorway, and its height */ export const DOORWAY = { half: 1.15, high: 2.9 } as const;
export const RED: Paint = { scan: 'wood-planks', tint: [0.62, 0.05, 0.035], wet: 0.25, grime: 0.35 }, DARK: Paint = { scan: 'wood-dark', tint: [0.6, 0.4, 0.3], grime: 0.4 }, BRASS: Paint = { scan: 'plain', tint: [0.72, 0.47, 0.16], metal: 1, wet: 0.7 }, CARPET: Paint = { scan: 'plain', tint: [0.24, 0.012, 0.014], wet: 0 }, PLASTER: Paint = { scan: 'plaster-pink', tint: [0.62, 0.3, 0.24], grime: 0.5 };
/** lacquer: the one red in the street that is meant to be seen from its foot */
const LACQUER: Paint = { scan: 'wood-planks', tint: [1.75, 0.1, 0.07], wet: 0.45, grime: 0.12 }, PANEL: Paint = { ...LACQUER, tint: [1.4, 0.07, 0.05] }, /** the new leaves: a darker red, for the gold on it */ AGED: Paint = { ...LACQUER, tint: [1.05, 0.06, 0.055], grime: 0.25 };
/** two leaves in one frame, its lower middle at the origin, 6 cm thick; `old`: carved panels and studs, or planks somebody has just painted */
export function door(old: boolean, s = new Shape(), sides: readonly number[] = [-1, 1]): Shape {
  const { half, high } = DOORWAY, w = half - 0.03, h = high - 0.04;
  for (const a of sides) {
    const x0 = a < 0 ? -w : 0.006, x1 = a < 0 ? -0.006 : w; s.box([x0, 0.02, -0.03], [x1, h, 0.03], old ? LACQUER : AGED, { bevel: 0.008 });
    if (old) for (const z of [-1, 1]) { for (const [y0, y1] of [[0.25, 1.05], [1.25, 2.05], [2.2, 2.65]] as const) s.box([x0 + 0.13, y0, z > 0 ? 0.028 : -0.05], [x1 - 0.13, y1, z > 0 ? 0.05 : -0.028], PANEL, { bevel: 0.012 }); for (let y = 0.12; y < h; y += 0.29) for (const x of [x0 + 0.06, x1 - 0.06]) s.box([x - 0.022, y - 0.022, z > 0 ? 0.03 : -0.05], [x + 0.022, y + 0.022, z > 0 ? 0.05 : -0.03], BRASS, { bevel: 0.009 }); }
    else {
      for (const y of [0.4, 1.5, 2.5]) s.box([x0 + 0.02, y - 0.07, -0.055], [x1 - 0.02, y + 0.07, -0.028], { ...LACQUER, tint: [2, 0.16, 0.1] }, { bevel: 0.006 });
      // to the street: a foot worn dark, studs along the edges, and what the stage painter once put on it
      s.box([x0 + 0.004, 0.02, 0.028], [x1 - 0.004, 0.17, 0.033], { ...LACQUER, tint: [0.42, 0.035, 0.03], grime: 0.8 }); goldBird(s, a, 0.034);
      const stud = (x: number, y: number): void => s.box([x - 0.02, y - 0.02, 0.03], [x + 0.02, y + 0.02, 0.046], BRASS); for (let i = 0; i < 11; i++) stud(a * (w - 0.055), 0.12 + (h - 0.2) * i / 10); for (let i = 0; i < 4; i++) stud(a * (0.1 + (w - 0.3) * i / 3), h - 0.08);
    }
    s.tube([[a * 0.1, 1.05, 0.05], [a * 0.1, 1.05, 0.1], [a * 0.1, 1.35, 0.1], [a * 0.1, 1.35, 0.05]], 0.013, BRASS, 8, true);
  }
  return s;
}

/**   show('door', 'up' | 'down' | 'lies' | 'gone')     the old door in its frame; falling; flat in the hall already; carried away
 *    show('new door', '0' .. '1')                     the new one: from the hall's wall to its hinges; 'none': nobody has brought it yet */
export class Leaves {
  private door = 'up'; private fell = -1; private fresh = true; private hung = -1; private readonly away: THREE.Matrix4;
  /** `wall`: where the new one leans until then. `at`: where the doorway is */
  constructor(private readonly wall: { readonly x: number; readonly z: number }, private readonly at = new THREE.Matrix4()) { this.away = new THREE.Matrix4().makeTranslation(0, -4000, 0); }
  /** nobody comes through: one of them stands in the frame */ get shut(): boolean { return this.door === 'up' || this.hung >= 1; }
  readonly movers = [
    { shape: door(true), at: (now: number, m: THREE.Matrix4): void => {
      if (this.door === 'gone') { m.copy(this.away); return; } if (this.door === 'up') { this.fell = -1; m.copy(this.at); return; }
      // (flat into the hall: slowly, and then not slowly at all)
      if (this.fell < 0) this.fell = this.fresh ? now : -99; const t = now - this.fell, k = Math.min(1, (t / 0.75) ** 2.4), bounce = t > 0.75 && t < 1 ? Math.sin((t - 0.75) / 0.25 * Math.PI) * 0.03 : 0; m.makeRotationX(-Math.PI / 2 * k + bounce).setPosition(0, 0.045 * k, -0.02 * k).premultiply(this.at);
    } },
    { shape: door(false), at: (_now: number, m: THREE.Matrix4): void => {
      const k = this.hung; if (k < 0) { m.copy(this.away); return; } const e = k * k * (3 - 2 * k);
      m.makeRotationY(-Math.PI / 2 * (1 - e)).setPosition(this.wall.x * (1 - e), 0.03 + Math.sin(e * Math.PI) * 0.18, this.wall.z * (1 - e)).premultiply(this.at);
    } },
  ];
  show(name: string, how: string): boolean {
    if (name === 'door') { this.fresh = how !== 'lies'; this.door = how === 'lies' ? 'down' : how; } else if (name === 'new door') this.hung = how === 'none' ? -1 : Number(how); else return false; return true;
  }
}
