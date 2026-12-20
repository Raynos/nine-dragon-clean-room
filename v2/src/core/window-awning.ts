// The window module is a single size even when a storey stretches.
// Only its mounting height scales with the wall.
export const WINDOW_AWNING = { mount: 3.33, width: 2.6, run: 1.1, drop: .32 } as const;

type Bounds = { x: number; y: number; z: number; hx: number; hy: number; hz: number };

/** Every drawn awning and its camera stop must leave the same gaps for stairs. */
export function clearOfTreads(treads: readonly Bounds[], x: number, y: number, z: number,
  under = 2, over = .3, reach = .3): boolean {
  return !treads.some(p => p.y + p.hy > y - under && p.y - p.hy < y + over
    && Math.abs(p.x - x) < p.hx + reach && Math.abs(p.z - z) < p.hz + reach);
}
