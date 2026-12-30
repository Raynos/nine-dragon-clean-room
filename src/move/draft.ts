import type { Vec } from '../core/hook';
import type { Updraft } from '../core/place';
import { clamp, smooth } from '../core/rng';
import { M } from '../metrics';

/** Air at the rider, m/s. A free canopy sinks at glideSink *relative*
 * to the column. Feed in at the foot of the column, shear and curl
 * out at the rim. Small eddies advect up through the cloth. */
export function draftAt(p: Vec, a: Updraft | null, out: Vec): Vec | null {
  if (!a || a.lift <= 0) return null;
  const r = Math.max(.25, a.r), x = (p.x - a.x) / r, z = (p.z - a.z) / r;
  const h = p.y - a.y0, rim = a.y1 - p.y;
  const v = M.glideSink + a.lift * (a.keeps ? clamp((rim - 1) / a.keeps, .001, 1) : 1);
  const radial = smooth(4, 0, rim) - smooth(3, 0, h), side = Math.min(3.8, .41 * v);
  out.x = side * (x * radial - z * .68 + .45 * Math.sin(1.22 * h + z * 2.4) + .21 * Math.sin(3.65 * h - x));
  out.z = side * (z * radial + x * .68 + .38 * Math.cos(1.11 * h + x * 3.2) + .17 * Math.cos(3.92 * h + z));
  out.y = v;
  return out;
}
