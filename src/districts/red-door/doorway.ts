// The red door in the city: its leaves, and what is solid round them. Until mission 3 is over the old leaves hang there, carved; after it the planks they hung that night.
// While it is played the old ones fall into the hall, are carried away, and the new ones are lifted in: `game.show('door' | 'new door', ...)`, as src/look/terrace/leaves.ts says.
//
// The plain city has a front of its own there, which nobody sees: a stoop 1.3 m wider than the drawn one, a door half open in front of it, a canopy too high up and 66 cm aside. He ran
// into all that. So those pieces are put out of the way as long as the theatre stands, and what is drawn is solid instead. Its wall, one piece 24 m long, goes only while the door is open.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { HALL } from '../../look/terrace/hall';
import { DOORWAY, Leaves } from '../../look/terrace/leaves';
import { turnOf } from '../../look/street/plan';
import { Doorway } from '../../one/m3/where';
import { TERRACE_PLAN } from './shapes';
import { shuts } from '../../zone/city/edge';
import type { TileNav } from '../../ways/nav';
import states from './states.json';

/** the mission in which the new leaves are hung */ export const HUNG = states.hung;
/** the middle of its sill, and the way it looks */
export const RED_DOOR: Doorway = (() => { const f = TERRACE_PLAN.fronts.find((q) => q.doors.some((d) => d.id === 'red door'))!, d = f.doors.find((q) => q.id === 'red door')!, t = turnOf(f) * Math.PI / 180; return new Doorway({ x: f.left[0] + Math.cos(t) * d.at, y: d.y, z: f.left[1] - Math.sin(t) * d.at }, t); })();
/** the plain city's own stoop, columns, door and canopy: the middle of each, in the doorway's metres */
const PLAIN: readonly (readonly [number, number, number])[] = [
  [.66, -.63, 2.09], [.66, -.49, 1.73], [.66, -.35, 1.37], [.66, -.21, 1.01], [.65, -.07, .65], [.66, -.65, 2], [.66, -.51, 1.53], [.66, -.37, 1.05], [.66, -.23, .58], [.66, -.55, 1.25], [.66, -.64, 1.53], [.66, -.5, 1.05], [.66, -.36, .57], [.65, -.78, 2],
  [2.41, 1.8, .34], [-1.09, 1.8, .34], [.66, 3.85, .39], [1.41, 1.75, .08], [-.7, 1.75, .74], [-.04, .1, -.03], [.66, 4.32, 1.34],
];
/** the lowest storey of its front wall: from, to, and its middle */
const WALL = { from: -17.34, to: 6.66, y: 1.37, z: -.31 } as const;
type Collider = ReturnType<Physics['addStatic']> extends { collider(i: number): infer C } ? C : never;

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, more: Partial<BoxCol> = {}): BoxCol => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, ...more });
const { half, high } = DOORWAY, { left, right, back, wall, over, box: tickets, columns } = HALL;
/** the low wall on either side of it */ const LOW: readonly BoxCol[] = [-1, 1].map((a) => box(Math.min(a * 1.6, a * 1.9), Math.max(a * 1.6, a * 1.9), -.8, .37, .02, 2.72));
/** The stoop as it is drawn (theatreOf in src/look/street/terrace.ts): a landing and four steps, a low wall on either side, the door's posts and the canopy */
export const STOOP: readonly BoxCol[] = [...LOW,
  ...Array.from({ length: 5 }, (_, i) => box(-1.6, 1.6, -.8, -.14 * i - .004, 0, 1.16 + .36 * i)), ...[-1, 1].flatMap((a) => [box(Math.min(a * half, a * 1.37), Math.max(a * half, a * 1.37), 0, high + .2, 0, .16)]), box(-1.47, 1.47, high, high + .26, 0, .2), box(-3.1, 3.1, 3.72, 3.9, .02, 2.5),
];
/** the leaves in their frame */ export const SHUT: readonly BoxCol[] = [box(-half, half, 0, high, -.09, .035)];
/** What stands there once the wall is out of the way: the rest of it, the hall's back wall and lid, and the ticket box. (Its floor, its side walls and its columns are the city's) */
export const OPEN: readonly BoxCol[] = [box(WALL.from, -half, 0, over, wall, 0), box(half, WALL.to, 0, over, wall, 0), box(left - .3, right + .3, 0, HALL.high, back - .3, back), box(left - .3, right + .3, HALL.high, HALL.high + .1, back, wall), box(tickets.x - tickets.hx, tickets.x + tickets.hx, 0, 2.2, tickets.z - tickets.hz, tickets.z + tickets.hz), ...columns.z.map((z) => box(columns.x - columns.hx, columns.x + columns.hx, 0, columns.beam, z - columns.hz, z + columns.hz))];

const Y = new THREE.Vector3(0, 1, 0), turn = (): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(Y, RED_DOOR.out);
/** a box of the doorway's, in the city */
export const inCity = (b: BoxCol): BoxCol => { const q = turn(), p = RED_DOOR.to(b.x, b.y, b.z); return { ...b, ...p, rot: { x: q.x, y: q.y, z: q.z, w: q.w } }; };
/** The floors were felt without those two low walls, and what a district sets in later nobody tells them: the arrow pointed straight through both, at the beginning of mission 4 and on the way back to the door
 *  (24 December 2026). `by`: to open them again */
export const besideSteps = (nav: Pick<TileNav, 'close'>, by = 'red-door steps'): void => { for (const b of LOW) { const { min, max, on, core } = shuts({ ...inCity(b), tone: 'wall' }); nav.close(min, max, by, on, core); } };
/** how the door is when nobody plays */ const rests = (hung: boolean): readonly (readonly [string, string])[] => (hung ? [['door', 'gone'], ['new door', '1']] : [['door', 'up'], ['new door', 'none']]);

export class RedDoor {
  private readonly leaves = new Leaves(HALL.leans, new THREE.Matrix4().compose(new THREE.Vector3(RED_DOOR.at.x, RED_DOOR.at.y, RED_DOOR.at.z), turn(), new THREE.Vector3(1, 1, 1)));
  readonly movers = this.leaves.movers;
  /** `hung`: mission 3 is over */ constructor(private readonly hung: boolean) { this.rests(); }
  private rests(): void { for (const [name, how] of rests(this.hung)) this.leaves.show(name, how); }
  shows(name: string, how: string): boolean { if (name === 'door' && how === 'rests') { this.rests(); return true; } return this.leaves.show(name, how); }
  begin(game: Game): Extra {
    const { phys } = game.fight, { world } = phys, at = RED_DOOR.to(0, 0, 0), add = (all: readonly BoxCol[]): ReturnType<Physics['addStatic']> => phys.addStatic(all.map(inCity)), stoop = add(STOOP), floors = game.fight.nav as unknown as Partial<TileNav> | undefined, told = floors?.close ? floors as TileNav : null; if (told) besideSteps(told); let own: ReturnType<Physics['addStatic']> | null = null, was: boolean | null = null, since = Infinity; const off = new Set<Collider>();
    /** Pieces of the city's by where they lie. The city comes and goes by the cell, so they are looked for again now and then */
    const plain = (all: readonly (readonly [number, number, number])[]): void => { for (const [x, y, z] of all) {
      const p = RED_DOOR.to(x, y, z), found: Collider[] = []; world.intersectionsWithPoint(p, (c) => { const q = c.translation(); if (Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < .06) found.push(c); return true; });
      for (const c of found) { c.setEnabled(false); off.add(c); }
    } };
    const middle = [[(WALL.from + WALL.to) / 2, WALL.y, WALL.z]] as const;
    return {
      tick: (dt) => {
        const { shut } = this.leaves; since += dt; if (shut === was && since < 2) return; const h = game.hero.pos; if (shut === was && Math.hypot(h.x - at.x, h.z - at.z) > 80) return; since = 0;
        plain(PLAIN); if (!shut) plain(middle); else for (const c of [...off]) if (c.isValid() && Math.abs((c.halfExtents()?.x ?? 0) - (WALL.to - WALL.from) / 2) < .1) { c.setEnabled(true); off.delete(c); }
        if (shut !== was) { if (own) phys.removeBody(own); own = add(shut ? SHUT : OPEN); was = shut; }
      },
      stop: () => { for (const c of off) if (c.isValid()) c.setEnabled(true); off.clear(); told?.open('red-door steps'); phys.removeBody(stoop); if (own) phys.removeBody(own); own = null; },
    };
  }
}
