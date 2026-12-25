// The supper hall of the First Station as mission 12 plays it: the places it names in the district's own hall, its white light, and what moves on Wen's board.
import * as THREE from 'three/webgpu';
import type { Extra, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LIGHT } from '../../districts/first-station/now';
import { BOARD, BUNKS, CABLE, FLOOR as F, HALL, PHONE } from '../../districts/first-station/where';
import { once } from '../m2/talks';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number, y: number = F): Mark => ({ at: V(x, y + 0.02, z), facing });
/** the ladder under the one lamp, its foot; the bunk's height over the floor (m); the board's handle; where Wen reads the dial */
export const SPOTS = { ladder: V(HALL.x0 + BUNKS.deep + 0.75, F, BUNKS.z0 + 3 * BUNKS.wide), top: 0.3 + (BUNKS.levels - 1) * BUNKS.high, handle: V(HALL.x1 - 0.2, F + 1.35, BOARD.z1 - 2.75), phone: V(PHONE.x, F, PHONE.z - 0.75), chair: V(CABLE.x + 1.6, F, CABLE.z + 2.4) } as const;

/** where he stands in this hall when a beat begins */
export const MARKS: Readonly<Record<string, Mark>> = { doors: mark(-64, -56, 0), phone: mark(-54.5, -51, Math.PI / 2), talk: mark(-57.5, -49.5, 0), bunks: mark(-70.8, -31, 0), ladder: mark(SPOTS.ladder.x + 1.3, SPOTS.ladder.z, -Math.PI / 2), board: mark(-58.3, SPOTS.handle.z, Math.PI / 2), /* (beside the board: nobody of the hall stands or walks there) */ asks: mark(-58.2, -26.4, 0.47), cable: mark(-75.4, -37.4, Math.PI) };

/** The station's white light, 0 (only the bulbs) to 1: it comes and goes in so many seconds (first-station/look.ts turns the lamps) */
export class White implements Extra {
  to = LIGHT.white; constructor(game: Game, private readonly secs = 4) { game.extras.add(this); }
  /** at once: he comes in after it, or before it */ put(k: number): void { LIGHT.white = this.to = k; }
  draw(dt: number): void { const k = LIGHT.white; LIGHT.white = this.to > k ? Math.min(this.to, k + dt / this.secs) : Math.max(this.to, k - dt / this.secs); }
  stop(): void { /* the light is the station's */ }
}
export const white = once((game: Game) => new White(game));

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
