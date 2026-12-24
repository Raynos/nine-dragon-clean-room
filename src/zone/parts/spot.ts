import type { Vec } from '../../core/hook';
import { bag, type Part } from '../saves';

/** Where he was last on calm ground: a street by name first, and a point that counts only while that street is as it
 *  was. On something that moves, the place on it, and how far along its way it had come. */
export interface Spot {
  on: string | null;
  at: Vec;
  /** changes when that piece of the city does */
  shape: string;
  ride: { id: string; at: Vec; along: number } | null;
  /** the way he looked, 0 to +z; left out: an older save, or nobody said */
  facing?: number;
}
const vec = (x: unknown): Vec | null => { const v = bag(x), p = [v.x, v.y, v.z]; return p.every((n) => typeof n === 'number' && Math.abs(n) < 1e5) ? { x: v.x as number, y: v.y as number, z: v.z as number } : null; };
const part: Part<Spot> = {
  id: 'spot', of: 'hero',
  fresh: () => ({ on: null, at: { x: 0, y: 0, z: 0 }, shape: '', ride: null }),
  read(raw) {
    const o = bag(raw), r = bag(o.ride), at = vec(o.at), local = vec(r.at);
    return {
      on: typeof o.on === 'string' ? o.on : null, at: at ?? { x: 0, y: 0, z: 0 }, shape: at && typeof o.shape === 'string' ? o.shape : '',
      ride: typeof r.id === 'string' && local && typeof r.along === 'number' && Number.isFinite(r.along) ? { id: r.id, at: local, along: r.along } : null, ...(typeof o.facing === 'number' && Number.isFinite(o.facing) ? { facing: o.facing } : {}),
    };
  },
};
export default part;
