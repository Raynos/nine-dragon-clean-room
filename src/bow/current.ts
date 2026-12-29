import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';

/** Only an opponent in this fight. Idle crowds, sparring partners, hosts and
 * scripted actors must never be woken by a bolt or a secondary hit. */
export const hostile = (f: Foe): boolean => f.awake && f.open && !f.gone && !f.friend && !f.sparring;
export const insulated = (f: Foe): boolean => f.variant === 'dimming_sun' || f.kind.id === 'visor_gunner';
export type Water = (at: Vec) => boolean;

const length = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

/** Author the water and the contact test together. Check continuous support
 * beneath the current, then trace both ways just above it. Even a thin
 * one-sided collision face must stop a jump in either direction. */
export function conducts(fight: Fight, wet: Water, a: Vec, b: Vec): boolean {
  const d = length(a, b);
  if (d < .001 || Math.abs(a.y - b.y) > .24) return false;
  const { phys } = fight, x = (b.x - a.x) / d, y = (b.y - a.y) / d, z = (b.z - a.z) / d;
  for (const h of [.075, .45]) {
    if (phys.cast(a.x, a.y + h, a.z, x, y, z, d) || phys.cast(b.x, b.y + h, b.z, -x, -y, -z, d)) return false;
  }
  const n = Math.ceil(d / .08);
  for (let i = 0; i <= n; i++) {
    const t = d * i / n, p = { x: a.x + x * t, y: a.y + y * t, z: a.z + z * t };
    const support = phys.cast(p.x, p.y + .12, p.z, 0, -1, 0, .24);
    if (!support || !wet(p)) return false;
  }
  return true;
}

export interface Link { from: Vec; to: Vec; foe: Foe }

/** Plan before the first impact lifts a foot or knocks the target down.
 * Search both ends of the pool. Two other targets is a hard limit even
 * with the Glass Eel coil. */
export function links(fight: Fight, wet: Water, first: Foe, reach: number): Link[] {
  const on = (f: Foe) => hostile(f) && f.grounded && !insulated(f) && wet(f.pos);
  if (!on(first)) return [];
  const seen = new Set([first]), path: Link[] = [];
  const others = fight.foes.filter(f => f !== first && length(f.pos, first.pos) <= reach * 2 && on(f));
  while (path.length < 2) {
    let closest: Link | undefined, far = reach;
    for (const from of seen) for (const foe of others) {
      if (seen.has(foe)) continue;
      const d = length(from.pos, foe.pos);
      if (d > far || !conducts(fight, wet, from.pos, foe.pos)) continue;
      closest = { from: { ...from.pos }, to: { ...foe.pos }, foe };
      far = d;
    }
    if (!closest) break;
    path.push(closest);
    seen.add(closest.foe);
  }
  return path;
}
