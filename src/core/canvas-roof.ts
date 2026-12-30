// The renderer stitches each cloth in (u,v). Rain needs the inverse at a
// world column. Keep the cut and the folds the same in both directions.
import { smooth } from './rng';

/** The two boards share one sheet, pinned at the sides, ridge and lip. */
export interface CanvasSpan { x: number; z: number; dx: number; dz: number; wide: number; out: number }

export function freeCanvas(wide: number, out: number, x: number, z: number): number {
  return smooth(0, .24, Math.min(wide / 2 - Math.abs(x), z, out - z));
}

export function freeAt(span: CanvasSpan, x: number, z: number): number {
  x -= span.x; z -= span.z;
  return freeCanvas(span.wide, span.out, x*span.dz - z*span.dx, x*span.dx + z*span.dz);
}

/** Damped oscillation underfoot in radians per second. */
export function canvasRate(wet: number): number { return 43 - 14 * wet; }

export type CanvasRoof =
  | { kind: 'awning'; along: 'x' | 'z'; out: 1 | -1 }
  | { kind: 'silk'; base: number; bolt: number };

export function awningDrop(u: number, t: number) {
  return -0.22 * t - 0.105 * Math.sin(Math.PI * t) - 0.035 * Math.cos(6 * u);
}

export const SILK_SPAN = {
  left: -92, width: 8, start: -3.9, run: 3.87, billow: 0.317,
  z(bolt: number, u: number, v: number) {
    return bolt + this.start + this.run * v + Math.sin(Math.PI * u) * this.billow;
  },
  rise(bolt: number, u: number, v: number) {
    const crease = Math.sin(v * 13.7 + u * 1.84 + bolt - 2.13);
    return 4.997 - Math.sin(Math.PI * u) * (0.722 + 0.192 * crease + 0.109 * Math.sin(u * 4.761))
      + 0.047 * Math.sin(v * 23.35) - v * 0.229;
  },
};

type Bounds = { x: number; y: number; z: number; hx: number; hy: number; hz: number };
/** The gap beyond a curved hem is open sky even inside its camera stop. */
export function canvasTop(roof: CanvasRoof, bounds: Bounds, dx: number, dz: number) {
  if (roof.kind === 'awning') {
    const alongX = roof.along === 'x';
    const t = .5 + .5 * roof.out * (alongX ? dz / bounds.hz : dx / bounds.hx);
    return bounds.y + bounds.hy + awningDrop(alongX ? dx : dz, t);
  }
  const u = (bounds.x + dx - SILK_SPAN.left) / SILK_SPAN.width;
  const v = (bounds.z + dz - SILK_SPAN.z(roof.bolt, u, 0)) / SILK_SPAN.run;
  return v < -1e-8 || v > 1 + 1e-8 ? 0 : roof.base + SILK_SPAN.rise(roof.bolt, u, v);
}
