// The sunken court beside the street to the last tower: measures, in the city's metres. It hangs on the south side of the New Tower's west bridge (../new-tower/plan.ts), nine steps under the street:
// benches in rows, all looking at one big screen. Under it are 26 m of air down to a road.
import type { Solid } from '../../core/place';
import { BRIDGE, COURT_GAP, Y } from '../new-tower/plan';

/** its floor, and what is free of it: from the bridge's side to the inside of the south wall */
export const DOWN = 1.5, LOW = Y - DOWN, X = [53, 69] as const, Z = [BRIDGE.z[1] + .14, 159] as const, MID = (X[0] + X[1]) / 2;
/** the walls round it hold water: how thick, and how high over the street their coping lies */
export const WALL = .3, COPING = .34;
/** the nine steps: the ninth is the floor. The first one's edge, and how deep each is */
export const STAIR = { x: COURT_GAP, z: 148.2, steps: 9, deep: .32 } as const, RISE = DOWN / STAIR.steps, FOOT_Z = STAIR.z + (STAIR.steps - 1) * STAIR.deep;
/** how high the ground is there, in the stair's width */
export const heightAt = (x: number, z: number): number => (x < STAIR.x[0] || x > STAIR.x[1] ? LOW : z < STAIR.z ? Y : Math.max(LOW, Y - RISE * (Math.floor((z - STAIR.z) / STAIR.deep) + 1)));
/** two rows of benches beside the aisle, three behind each other: x from, to, and the middle in z */
export const SEAT = .45, BENCHES = [152.5, 154.1, 155.7].flatMap((z) => [[54.3, 59.7, z], [62.3, 67.7, z]] as const);
/** the screen on the south wall: how wide, and from where to where */
export const SCREEN = { wide: 8.4, from: Y + .75, to: Y + 5.35, z: Z[1] - .34 } as const;
export const LAMPS = [[X[0] + .16, 153.6, 90], [X[1] - .16, 153.6, -90]] as const;

const box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, more: Partial<Solid> = {}): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, ...more });
const turned = (deg: number): Solid['rot'] => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
/** an unseen edge over a wall that holds him on foot, and him alone (src/core/physics.ts, `edge`); `out`: which way the drop is, in degrees as a facing */
const edge = (x: number, z: number, long: number, out: number): Solid => ({ tone: 'wall', x, y: Y + 4.4, z, hx: long / 2, hy: 4.1, hz: .05, rot: turned(out), edge: 1 });
export function solids(): Solid[] {
  const top = Y + COPING, base = LOW - .5, wide = X[1] - X[0];
  return [
    box('floor', X[0] - WALL, X[1] + WALL, base, LOW, Z[0] - .1, Z[1] + WALL),
    // the threshold from the bridge, and the steps, each down to the floor
    box('floor', ...STAIR.x, base, Y, BRIDGE.z[1] - .2, STAIR.z), ...Array.from({ length: STAIR.steps - 1 }, (_, i) => box('floor', ...STAIR.x, LOW - .1, Y - RISE * (i + 1), STAIR.z + i * STAIR.deep, STAIR.z + (i + 1) * STAIR.deep)),
    box('wall', X[0] - WALL, X[0], base, top, Z[0] - .1, Z[1] + WALL), box('wall', X[1], X[1] + WALL, base, top, Z[0] - .1, Z[1] + WALL), box('wall', X[0], X[1], base, top, Z[1], Z[1] + WALL),
    edge(X[0] - WALL / 2, (Z[0] + Z[1]) / 2, Z[1] - Z[0] + .6, 270), edge(X[1] + WALL / 2, (Z[0] + Z[1]) / 2, Z[1] - Z[0] + .6, 90), edge(MID, Z[1] + WALL / 2, wide + .6, 0),
    ...BENCHES.map(([a, b, z]) => box('wall', a, b, LOW, LOW + SEAT, z - .21, z + .21)),
    box('wall', MID - SCREEN.wide / 2 - .2, MID + SCREEN.wide / 2 + .2, SCREEN.from - .3, SCREEN.to + .3, SCREEN.z, Z[1] + .1),
  ];
}
