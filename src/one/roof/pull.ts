// C4 and the last switch. The bar describes an arc, so the first half is
// a step back. Once it passes the waist the weight goes over bent knees.
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Contact, ContactPoint } from '../../hero/state';
import type { Roof } from './roof';

export const LATCH = 1.42;
export const stroke = (k: number): number => k <= 1 ? k : 1 + (k - 1) * (LATCH - 1);

export function pullAt(roof: Roof, k: number, role: 'alone' | 'shared' | 'zhen' | 'try', weight = 1) {
  const g = roof.grip(stroke(k)), u = clamp(k, 0, 1);
  const sit = clamp((u - .24) / .76, 0, 1);
  const dips = sit * sit * (3 - 2 * sit);
  const lean = .04 + 1.82 * dips;
  const x = g.x - .25 - .295 * Math.sin(u * 2.38) - .12 * dips;
  const z = g.z + (role === 'shared' ? -.24 : role === 'zhen' ? .42 : 0);
  const a = 1.36 - 2.62 * u;
  const c = Math.cos(a), s = Math.sin(a);
  const hand = (offset: number): ContactPoint => ({
    ...g, z: g.z + offset, curl: 1,
    palm: { fingers: [c, s, 0], back: [-s, c, 0] },
  });
  const contact: Contact = { weight, steady: 1, lean, bow: .22 * dips, tilt: .46 * dips };
  if (role === 'zhen') contact.left = hand(.22);
  else if (role === 'try') contact.left = hand(-.2);
  else if (role === 'shared') { contact.left = hand(-.274); contact.right = hand(-.08); }
  else { contact.left = hand(-.2); contact.right = hand(.2); }
  const at: Vec = { x, y: 0, z };
  return { at, dips, contact };
}
