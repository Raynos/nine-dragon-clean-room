// What stands round Red Door in the drawn city, in the frame of this mission's block (city.json: middle, lengths, turn, colour, what it is, storeys).
// It is only looked at; nobody gets there. The near houses are finished with floors and windows, the far ones with their lit windows.
import type { Paint, Shape } from '../../look/parts/shape';
import drawn from './city.json';

type Row = [x: number, y: number, z: number, long: number, high: number, wide: number, turn: number, r: number, g: number, b: number, is: 'h' | 'c' | 'p' | 'm' | 'w' | 's', storeys: number];
const SCAN = { h: 'concrete-stained', c: 'concrete-dark', p: 'plaster-mossy', m: 'metal-flaking', w: 'wood-dark', s: 'paving-slabs' } as const;
const dice = (a: number, b: number): number => { const v = Math.sin(a * 91.17 + b * 47.71) * 43758.5453; return v - Math.floor(v); };

export function around(s: Shape, up = 0): void {
  for (const [n, [x, y, z, l, h, w, turn, r, g, b, is, storeys]] of (drawn as unknown as Row[]).entries()) {
    // (the drawing's colours are what is seen, the scans' tints are on top of a grey of about 0.4)
    const paint: Paint = { scan: SCAN[is], tint: [r * 2.4, g * 2.4, b * 2.4], grime: 0.7 }, hx = l / 2, hy = h / 2, hz = w / 2, near = Math.hypot(x, z) < 60;
    s.at([x, y + up, z], turn, () => {
      s.box([-hx, -hy, -hz], [hx, hy, hz], paint, { skip: 'y' }); if (!storeys) return;
      const tall = h / storeys, cols = Math.max(1, Math.floor(l / 2.6)), side = z > 8 ? -1 : 1, face = side * hz;
      for (let f = 0; f < storeys; f++) {
        const low = -hy + f * tall; if (near) s.box([-hx - 0.12, low - 0.09, Math.min(face, face + side * 0.35)], [hx + 0.12, low + 0.09, Math.max(face, face + side * 0.35)], { scan: 'concrete-plain', grime: 0.8 });
        for (let i = 0; i < cols; i++) {
          const d = dice(n * 7 + i, f), at = -hx + (l / cols) * (i + 0.5), z0 = Math.min(face, face + side * 0.05), z1 = Math.max(face, face + side * 0.05); if (!near && d < 0.72) continue;
          s.box([at - 0.55, low + tall * 0.3, z0], [at + 0.55, low + tall * 0.78, z1], d > 0.78 ? { scan: 'plain', tint: [1, 0.66, 0.34], glow: 0.35 } : { scan: 'plain', tint: [0.03, 0.045, 0.05], wet: 0.6 }, { skip: 'xXyY' });
        }
      }
    });
  }
}
