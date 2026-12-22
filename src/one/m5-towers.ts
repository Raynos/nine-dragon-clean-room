// The houses round the fifth mission's open places as people have built on to them in fifty years, drawn by src/look/towers in one draw. The
// places keep their own plain boxes to bump into (m5-places.ts); nothing here is solid.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { hourAt, toSun } from '../look/light/hours';
import { dice } from '../look/stand/street';
import { FRONTS, HOMES, type P3, type Piece } from '../look/towers/clothe';

export interface Dress {
  /** points his eye goes past */ line: readonly P3[]; clock: number;
  /** the share of homes with a lamp on, and how far shops and signs are up */ lit: number; power: number;
  /** nothing that is built on comes nearer to the line than this (m) */ clear: number; near: number; reach: number; seed: string;
  /** times the sky's light: what is seen against a lit tower needs more */ sky?: number; /** by day the sun goes back and forth between pale walls, and a good part of it comes from below */ day?: boolean;
}
/** a box as a house: its corners, or its middle with a turn (rad, as three.js turns) */
export const house = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hue?: P3): Piece => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, kind: HOMES, hue });
/** a front's colour for each house in turn */
export const fronts = (seed: number): (() => P3) => { const r = dice(seed); return () => FRONTS[Math.floor(r() * FRONTS.length)]!; };

/** Those houses with all that hangs on them. Empty without a browser; the group fills when the kit is there */
export async function dressed(all: readonly Piece[], o: Dress): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const [{ towers }, { clothe }] = await Promise.all([import('../look/towers/mesh'), import('../look/towers/clothe')]), h = hourAt(o.clock), k = (2 / Math.PI) * (o.sky ?? 1), v = (c: readonly number[], by: number) => uniform(new THREE.Vector3(c[0]! * by, c[1]! * by, c[2]! * by));
  const built = clothe(all, o.line, { near: o.near, reach: o.reach, clear: o.clear, seed: o.seed });
  return [towers([...all, ...built], { line: o.line, place: (at, own) => own.add(at.xyz), far: (c) => c, air: { lit: uniform(o.lit), power: uniform(o.power), sky: v(h.sky, k), ground: o.day ? v(h.sun, 0.11 * k) : v(h.ground, k), sun: v(h.sun, k), way: v(toSun(h), 1), rim: uniform(30) } })];
}

/** What one sees out of the flat's window, sixty metres up at eleven in the morning (it looks along -z): roofs close below, houses as high as the flat across the way, and the
 *  city climbing behind them. The New Tower has its gap at the right */
export function fromTheWindow(): Piece[] {
  const r = dice(515), hue = fronts(516), out: Piece[] = [];
  for (const [z, low, high, step] of [[-24, -16, -5, 13], [-46, -9, 7, 15], [-74, -4, 24, 19], [-112, 6, 46, 25], [-172, 14, 78, 36], [-250, 24, 110, 52]] as const) for (let x = 1.15 * z - 10; x < -1.15 * z + 10; x += step * (0.85 + r() * 0.35)) {
    const wide = step * (0.62 + r() * 0.24), top = low + (high - low) * r() * (0.5 + 0.5 * r()), at = z + (r() - 0.5) * step * 0.6; if (Math.hypot(x - 34, at + 150) < 58 + wide / 2) continue;
    // (the tall ones step back once on their way up)
    const yaw = (r() - 0.5) * 0.24, cut = top > 6 ? -60 + (top + 60) * (0.6 + 0.25 * r()) : top, one = hue(); out.push({ x, y: (cut - 60) / 2, z: at, hx: wide / 2, hy: (cut + 60) / 2, hz: step * 0.36, yaw, kind: HOMES, hue: one });
    if (cut < top) out.push({ x: x + (r() - 0.5) * 2, y: (cut + top) / 2, z: at, hx: wide * 0.4, hy: (top - cut) / 2, hz: step * 0.28, yaw, kind: HOMES, hue: r() < 0.4 ? hue() : one });
  }
  return out;
}
