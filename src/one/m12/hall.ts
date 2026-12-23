// The supper hall of the First Station as mission 12 plays it: the district's own hall (src/districts/first-station/hall.ts), standing alone and in the city's
// metres, with its white lights still out. What moves on Wen's board, and who sits at the tables, is here too.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Extra, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { parts, WHITE, whiteness } from '../../districts/first-station/hall';
import { BOARD, BUNKS, CABLE, DOORS, FLOOR as F, FORE, HALL, PHONE, TABLE } from '../../districts/first-station/where';
import { Set4 } from '../../look/hall/build';
import { Crowd4, type Sits } from '../m4/crowd';
import { once } from '../m2/talks';
import type { Paint } from '../../look/hall/paints';
import { SCALE, signs } from '../../look/hall/station-signs';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number, y: number = F): Mark => ({ at: V(x, y + 0.02, z), facing });
/** the ladder under the one lamp, its foot; the bunk's height over the floor (m); the board's handle; where Wen reads the dial */
export const SPOTS = { ladder: V(HALL.x0 + BUNKS.deep + 0.75, F, BUNKS.z0 + 3 * BUNKS.wide), top: 0.3 + (BUNKS.levels - 1) * BUNKS.high, handle: V(HALL.x1 - 0.2, F + 1.35, BOARD.z1 - 2.75), phone: V(PHONE.x, F, PHONE.z - 0.75), chair: V(CABLE.x + 1.6, F, CABLE.z + 2.4) } as const;

/** Somewhere else in the city: a dark hall with a wall of dials (mission 5's), one of them polished. A closet of its own behind the east wall, seen for three seconds. The wall looks to +x; the polished dial's middle and its radius */
export const DIAL = { x: -46, y: F + 1.52, z: -30.2, r: 0.27, wu: V(-45.32, F, -33.4) } as const;
function dials(s: Set4): THREE.Object3D {
  const DARK: Paint = { scan: 'metal-sheet', tint: [0.14, 0.17, 0.16], wet: 0.3, grime: 0.7 }, BRASS: Paint = { scan: 'plain', tint: [0.6, 0.44, 0.16], metal: 1, wet: 0.5 }, OLD: Paint = { ...BRASS, tint: [0.2, 0.15, 0.08], metal: 0.6, wet: 0.1 }, { shape } = s, { x, y, z, r } = DIAL;
  for (const [a, b, y0, y1, c, d] of [[x - 0.5, x, F, F + 3.2, z - 6, z + 3], [x + 3.4, x + 3.8, F, F + 3.2, z - 6, z + 3], [x - 0.5, x + 3.8, F, F + 3.2, z - 6.3, z - 6], [x - 0.5, x + 3.8, F, F + 3.2, z + 3, z + 3.3], [x - 0.5, x + 3.8, F - 0.2, F, z - 6, z + 3], [x - 0.5, x + 3.8, F + 3.2, F + 3.4, z - 6, z + 3]] as const) s.box(a, b, y0, y1, c, d, DARK);
  shape.lamp({ at: [x + 1.1, F + 2.7, z + 0.7], colour: [1, 0.72, 0.4], power: 9, reach: 5, kind: 'lamp' }); shape.lamp({ at: [x + 1.9, F + 2.6, z - 4], colour: [1, 0.72, 0.4], power: 5, reach: 4, kind: 'lamp' });
  const all = [[0, 0], [-0.75, 0], [0.75, 0], [-1.5, 0], [-0.4, 0.68], [0.4, 0.68], [-1.15, 0.68], [-0.4, -0.68], [0.4, -0.68], [-1.15, -0.68]] as const, g = new THREE.Group(); for (const [i, [dz, dy]] of all.entries()) shape.tube([[x - 0.01, y + dy, z + dz], [x + 0.05, y + dy, z + dz]], r, i ? OLD : BRASS, 28, true);
  g.add(signs('dial', all.map(([dz, dy]) => ({ at: [x + 0.062, y + dy, z + dz] as const, yaw: Math.PI / 2, k: 2 * r })))); const black = new THREE.MeshStandardNodeMaterial({ color: 0x0b0a09, roughness: 0.6 });
  for (const [i, [dz, dy]] of all.entries()) { const n = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.013, r * 0.95).translate(0, 0, -r * 0.3), black); n.add(m); n.position.set(x + 0.08, y + dy, z + dz); n.rotation.x = needleAt(i ? 0.3 + 0.045 * i : 0); if (!i) n.name = NEEDLE; g.add(n); } return g;
}
const NEEDLE = 'the needle';
/** how far it is turned, 0 at nothing and 1 at ten: from the scale's own angle, in a dial that looks to +x (its right hand is -z) */
const needleAt = (k: number): number => SCALE.nothing + (SCALE.full - SCALE.nothing) * k;
/** the polished dial's needle, 0 to 1 */
export const needle = (game: Game, k: number): void => { const n = game.scene.getObjectByName(NEEDLE); if (n) n.rotation.x = needleAt(k); };

export const hall: BuildPlace = async () => {
  const s = new Set4(); for (const part of parts(true)) part(s); const far = dials(s);
  // (Captain Yip has her say with her back to every lamp there is: one in front of her, for her face)
  s.shape.lamp({ at: [-57.6, F + 2.3, -48.7], colour: [1, 0.78, 0.5], power: 6, reach: 4, kind: 'lamp' });
  // (behind the open doors is the nave, a place of its own: nobody goes back that way, and there is no floor)
  s.box(DOORS.x - DOORS.half - 0.3, DOORS.x + DOORS.half + 0.3, F, F + 5, -58.75, -58.45, { scan: 'plain', tint: [0, 0, 0] }, { unseen: true, clear: true });
  return { things: [far],
    look: { shapes: { all: s.shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, /* (the white ones last: Light finds them there) */ lamps: [...s.shape.lamps, ...WHITE], lights: { clock: 21, open: 0.3, faces: 1 }, gone: F - 1.5,
    marks: { start: mark(-64, -56, 0), doors: mark(-64, -56, 0), phone: mark(-54.5, -51, Math.PI / 2), talk: mark(-57.5, -49.5, 0), bunks: mark(-70.8, -31, 0), ladder: mark(SPOTS.ladder.x + 1.3, SPOTS.ladder.z, -Math.PI / 2), board: mark(-58.3, SPOTS.handle.z, Math.PI / 2), cable: mark(-75.4, -37.4, Math.PI) },
    box: { min: V(HALL.x0, F - 0.5, FORE.z0), max: V(FORE.x1, F + 2, HALL.z1) },
  };
};

/** amber turns to white: how much more than the station's own measure the white lamps give here, and how much the bulbs keep beside them */
export const AMBER = { white: 2.6, keeps: 0.35 } as const;
interface Levels { lamps: readonly { readonly at: readonly [number, number, number] }[]; level(lamp: number, much: number, grids?: boolean): void }
/** The station's white light, 0 (only the bulbs) to 1. In a test there is none */
export class White implements Extra {
  k = 0; to = 0; private last = -1; private readonly light: Levels | undefined; private readonly first: number;
  constructor(game: Game, /** s from nothing to all of it */ private readonly secs = 4) { this.light = (game.light as unknown as { air?: { light: Levels } }).air?.light; this.first = (this.light?.lamps.length ?? 0) - WHITE.length; this.set(); game.extras.add(this); }
  /** at once: he comes in after it, or before it */
  put(k: number): void { this.k = this.to = k; this.set(); }
  private set(): void { if (this.k === this.last) return; const end = this.k === this.to; this.last = this.k; if (this.light && this.first >= 0) {
    WHITE.forEach((l, i) => this.light!.level(this.first + i, AMBER.white * whiteness(this.k, l), end));
    // (the wall of dials is somewhere else)
    for (let i = 0; i < this.first; i++) { const { at } = this.light.lamps[i]; if (at[0] < HALL.x1 + 1) this.light.level(i, 1 - (1 - AMBER.keeps) * whiteness(this.k, { at } as never), end); }
  } }
  draw(dt: number): void { this.k = this.to > this.k ? Math.min(this.to, this.k + dt / this.secs) : Math.max(this.to, this.k - dt / this.secs); this.set(); }
  stop(): void { /* the light goes with the place */ }
}
export const white = once((game: Game) => new White(game));

/** Whoever sits at the tables next to the doors. The others are only lights */
export const supper = once((game: Game) => {
  const all: Sits[] = []; for (const x of TABLE.rows) for (const [a, b] of TABLE.lengths.slice(0, 2)) for (let z = a + 0.45; z < b - 0.3; z += 1.24) for (const e of [-1, 1]) if (hash2(Math.round(z * 10), x + e) > 0.12) all.push({ at: V(x + e * TABLE.bench, F, z), facing: (-e * Math.PI) / 2, seat: TABLE.seat, child: hash2(Math.round(z * 7), e) < 0.18 });
  const c = new Crowd4(game, all, false); game.extras.add(c); return c;
});

/** The forty lamps of the frame, its pilot lamp and the brass handle: made with the place, and only changed after that */
export class Board implements Extra {
  /** how bright the forty are, 1 white-hot, 0.25 brown, 0 out */ lamps = 1; pilot = 0; /** how far the handle is down, 0 to 1 */ down = 0;
  private readonly forty: THREE.InstancedMesh; private readonly one: THREE.Mesh; private readonly handle: THREE.Group; private readonly glow = new THREE.MeshBasicNodeMaterial(); private readonly eye = new THREE.MeshBasicNodeMaterial();
  constructor(game: Game) {
    const x = HALL.x1 - 0.16, z0 = BOARD.z1 - 2.4, m = new THREE.Matrix4(); this.forty = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 9), this.glow, 40);
    for (let i = 0; i < 40; i++) this.forty.setMatrixAt(i, m.makeTranslation(x - 0.13, F + 1.15 + Math.floor(i / 8) * 0.34, z0 + 0.2 + (i % 8) * 0.255)); this.one = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 9), this.eye); this.one.position.set(x - 0.12, F + 2.92, BOARD.z1 - 1.3);
    this.handle = new THREE.Group(); const brass = new THREE.MeshStandardNodeMaterial({ color: 0xb98a3a, metalness: 0.9, roughness: 0.3 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x3a2214, roughness: 0.5 }), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 10).translate(0, 0.275, 0), brass), grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 12).rotateX(Math.PI / 2).translate(0, 0.56, 0), wood);
    for (const o of [rod, grip]) { o.castShadow = true; this.handle.add(o); } const { handle: h } = SPOTS; this.handle.position.set(h.x, h.y, h.z); game.scene.add(this.forty, this.one, this.handle); game.extras.add(this); this.draw();
  }
  draw(): void { const k = this.lamps; this.glow.color.setRGB(0.05 + 1.5 * k, 0.04 + 1.05 * k * k, 0.03 + 0.55 * k ** 3); this.eye.color.setRGB(0.05 + 2.2 * this.pilot, 0.04 + 1.6 * this.pilot, 0.03 + 0.8 * this.pilot); this.handle.rotation.z = 0.35 + 1.75 * this.down; }
  stop(): void { for (const o of [this.forty, this.one, this.handle]) o.removeFromParent(); }
}
export const board = once((game: Game) => new Board(game));
