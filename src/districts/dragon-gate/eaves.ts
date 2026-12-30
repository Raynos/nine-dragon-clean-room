import type { Solid } from '../../core/place';
import { doorPlan } from '../../look/doors/doors';
import type { CanopyPanel } from '../../look/parts/shape';
import type { Hung } from '../../look/street/dress';

export function panelStop({ at: [x, y, z], yaw, wide, run, drop, depth, floor }: CanopyPanel): Solid {
  const slope = Math.atan2(drop, run), u = Math.sin(yaw / 2), v = Math.cos(yaw / 2);
  const i = Math.sin(slope / 2), j = Math.cos(slope / 2);
  return {
    tone: 'wall', floor, inside: true, x, y: y - depth / 2, z,
    hx: wide / 2, hy: depth / 2 * Math.cos(slope), hz: Math.hypot(run, drop) / 2,
    rot: { x: v * i, y: u * j, z: -u * i, w: v * j },
  };
}

/** The tiled hoods on the square, from the same door plans the street
 *  draws. The tiles fall .28 m in .55. Keep the timber at the front
 *  upright for his hands and leave the passage beneath it clear. */
export function eaves(hung: readonly Hung[], panels: readonly CanopyPanel[]): Solid[] {
  const all = panels.map(panelStop);
  for (const q of hung) {
    if (q.part !== 'door' || doorPlan(q.ask.seed, !!q.ask.open).hood !== 'tiles') continue;
    const { at: [x, y, z], ask } = q, a = q.turn * Math.PI / 180;
    const s = Math.sin(a), c = Math.cos(a), u = Math.sin(a / 2), v = Math.cos(a / 2);
    const hx = (ask.wide ?? 1.2) / 2 + .3, high = y + (ask.high ?? 2.5) + .66;
    const pitch = Math.atan2(.28, .55) / 2, i = Math.sin(pitch), j = Math.cos(pitch);
    all.push({
      tone: 'wall', floor: 'tile', inside: true, x: x + s * .25, y: high - .075, z: z + c * .25,
      hx, hy: .03, hz: .278, rot: { x: v * i, y: u * j, z: -u * i, w: v * j },
    }, {
      tone: 'wall', floor: 'wood', inside: true, x: x + s * .515, y: high - .215, z: z + c * .515,
      hx, hy: .04, hz: .045, rot: { x: 0, y: u, z: 0, w: v },
    });
  }
  return all;
}
