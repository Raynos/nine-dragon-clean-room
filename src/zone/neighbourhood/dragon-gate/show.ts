// A district can arrive after its crowd, and leave before the crowd.
import type { Vec } from '../../../core/hook';
import { clamp, hash2, smooth } from '../../../core/rng';
import type { Live } from '../../../crowd/view';
import type { Lens } from '../../../../pages/one/types';

interface Show {
  readonly lamp: Vec; readonly ready?: boolean; readonly rising?: boolean;
  release?(at: Vec): void;
  scatter?(): void;
  lines?(): string | undefined;
  fold?(): void;
  pull?(at: Vec, speed: number): void;
  salute?(flight: 'rise' | 'return'): void;
  swallows?(): void;
}
const shows = new WeakMap<object, Show>();
export const showIn = (scene: object): Show | undefined => shows.get(scene);
export function onShow(scene: object, show: Show): () => void {
  shows.set(scene, show);
  return () => { if (shows.get(scene) === show) shows.delete(scene); };
}

/** The objective of the telescope faces out just beyond the railing.
 * Look down to see both galleries charge. Follow the first bank up and
 * widen the view as the two levels become one procession. */
export function followWishes(at: Vec, t: number): Lens {
  const up = smooth(.52, 5.08, t), pan = smooth(.09, 4.7, t);
  const eye = { x: at.x + 1.33, y: at.y + 1.73 + .094 * up, z: at.z - .047 };
  return {
    eye, look: { yaw: 5.08 - .26 * pan, pitch: -.71 + 1.065 * up },
    fov: 51 + 8 * pan, hero: false,
  };
}

/** Set after the ordinary crowd update, which clears the previous look.
 * Walkers turn just the head. Only idle spectators have their hands free. */
export function followLight(a: Live, lamp: Vec): void {
  if (a.look || a.stare || a.holds?.length || a.act || (a.doing !== 'stand' && a.doing !== 'walk')) return;
  const dx = lamp.x - a.pos.x, dz = lamp.z - a.pos.z, dy = lamp.y - a.pos.y - 1.6;
  if (dy < .19 || dy > 8 || Math.abs(dx) > 14 || Math.abs(dz) > 14) return;
  const d = Math.hypot(dx, dz);
  const interest = hash2(a.who.seed, 117);
  const reach = 9 + interest * 5;
  if (d > reach || dy > d * 1.38) return;
  const across = (dx * Math.sin(a.facing) + dz * Math.cos(a.facing)) / d;
  const aim = across - (.14 + .22 * interest);
  if (!(aim > 0)) return;
  a.look = lamp;
  if (a.doing === 'stand' && !a.job && !a.pose && Math.hypot(a.vel.x, a.vel.z) < .18) {
    a.stare = clamp(Math.min(aim * 2.6, (reach - d) * .44, dy * .85), 0, .73 + .27 * interest);
  }
}
