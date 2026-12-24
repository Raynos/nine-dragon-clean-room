// What comes down in the market's hall while it is fought in: the two striped roofs and the steel grille. Apart from what draws them, for the city has the hall drawn in a worker
// (src/districts/night-market/shapes.ts), and only what moves is on the page.
import * as THREE from 'three/webgpu';
import { HALL } from '../../kit/wreck-hall';
import type { Shape } from '../parts/shape';
import { ROOM } from './hall';
import type { Moving, States } from './states';

export const GRILLE = { x: 14.35, turn: -90, high: 3.95 } as const;
/** the roofs he can hook down */
export function falls(states: States): void {
  for (const q of HALL.roofs) { const x0 = q.id === 'west' ? ROOM.x0 : ROOM.x1; states.comesDown(`roof ${q.id}`, { from: 'up', to: 'down', secs: .42, sinks: 2.3, edge: (x) => Math.min(1, Math.abs(x - x0) / 2.6) }); }
}
export interface Gate { mover: Moving; /** down in a little over a second; `at once` for a retry */ grille(down: boolean, atOnce?: boolean): void; tick(dt: number): void }
/** the grille before the stair: up in its box, or down */
export function gate(shape: Shape): Gate {
  let want = 0, down = 0; const turn = new THREE.Matrix4().makeRotationY(GRILLE.turn * Math.PI / 180);
  return {
    mover: { shape, at: (_, m) => { m.copy(turn).setPosition(GRILLE.x, down > 0 ? (1 - down * down) * (GRILLE.high - .2) : -4000, 0); } },
    grille(on, atOnce = false) { want = on ? 1 : 0; if (atOnce) down = want; }, tick(dt) { down = want > down ? Math.min(want, Math.max(down, .02) + dt * .85) : Math.max(want, down - dt * .5); },
  };
}
