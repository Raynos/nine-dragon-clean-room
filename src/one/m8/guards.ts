// The line of guards on the way to the wall (M8, step 1): seven of them across the lane, and their officer behind them with a loudhailer. He forbids it,
// Shek answers without stopping, Ho takes his helmet off and steps aside, then the rest do, and the officer is left in the road by himself.
// The words are the script's (story/lines/m8.json, `guards`). All of it goes by the coffin's place in the lane: nothing waits for the player, and nobody can be hit.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { SHEK } from '../../foes/bosses/shek-body';
import { CREW, HO, SERGEANT, lidOn } from '../../foes/clips/crew';
import type { GangRole } from '../../hero/gang';
import { Standing, headed } from '../standing';
import { LANE } from './lane';
import { hisHead } from './staged';
import { CORNER, MID, STEPS, TOP, UP } from './where';

const PI = Math.PI, /** m that Shek goes before the coffin */ AHEAD = 1.8, ease = (k: number): number => { const e = Math.min(1, Math.max(0, k)); return e * e * (3 - 2 * e); };
/** m before the line that he shouts at them; and then, in s: Shek's answer, Ho's helmet, the others' first, and from one to the next; how long one takes to have it off, and in his hands */
export const HALT = { hears: 9.9, answers: 2.5, ho: 3.4, rest: 3.95, each: 0.14, off: 0.45, down: 0.6, /** m that Shek has before him when the officer gives way */ gives: 1.05 } as const;
/** m past the corner at which the steps before the wall begin */ export const FOOT = 6.5;
/** how high the way lies there: the ledge, and the steps before the wall */
export const high = (_: number, z: number): number => (z > MID + FOOT ? Math.min(TOP, UP + STEPS.rise * Math.ceil((z - MID - FOOT) / STEPS.run)) : UP);
/** how far along the way somebody is (m), round its corner; and the place so far along */
export const along = (p: { x: number; z: number }): number => (p.x > CORNER - 1.5 && p.z > MID + 1.5 ? CORNER + p.z - MID : Math.min(p.x, CORNER)), place = (d: number): { x: number; z: number } => ({ x: Math.min(CORNER, d), z: MID + Math.max(0, d - CORNER) });
const bare = (role: GangRole): GangRole => ({ ...role, outfit: { ...role.outfit, guard: { ...role.outfit.guard!, bare: true } } }), DARK = new THREE.MeshStandardNodeMaterial({ color: 0x1d2227, roughness: 0.95 });

const UPWARD = new THREE.Vector3(0, 1, 0);
interface One { s: Standing; lid: THREE.Object3D; side: 1 | -1; to: number; at: number; off: boolean }
export class Line implements Extra {
  readonly men: One[]; readonly officer: Standing; readonly shek: Standing; /** s since he shouted; under 0 he has not */ t = -1; private d: number; private hush: (() => void) | null = null; private said = 0; private gone = false;
  private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly c = new THREE.Vector3(); private readonly horn: THREE.Group; private readonly q = new THREE.Quaternion();
  constructor(private readonly game: Game, private readonly coffin: () => { x: number; z: number }) {
    const { scene } = game, put = (role: GangRole, x: number, z: number, facing: number, o: object = {}): Standing => { const s = new Standing(scene, role, { x, y: high(x, z), z, facing }, o); s.idle = game.camera; game.extras.add(s); game.light.edge?.on(s.body.group); return s; };
    // (Ho is the fourth: in the middle, straight before the coffin)
    this.men = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const ho = i === 3, role = ho ? { ...HO } : bare(CREW[(i > 3 ? i - 1 : i) % CREW.length]), s = put(role, LANE.guards, MID - 1.5 + i * 0.5, -PI / 2), lid = lidOn(s.body), side: 1 | -1 = i < 4 ? -1 : 1; if (!ho) lid.traverse((o) => { if (o instanceof THREE.Mesh) o.material = DARK; });
      return { s, lid, side, to: LANE.guards + (i < 4 ? (i - 1.5) * 0.75 : (i - 5) * 0.8), at: ho ? HALT.ho : HALT.rest + HALT.each * (Math.abs(i - 3) - 1), off: false };
    });
    this.officer = put({ ...SERGEANT, seed: 889, params: { ...SERGEANT.params, height: 1.76, build: 0.5, age: 44 } }, LANE.guards + 2.4, MID + 0.15, -PI / 2); this.officer.bears = 'loose'; if (typeof document !== 'undefined') void headed(this.officer.body, 'officer'); this.horn = loudhailer(); this.officer.body.sockets.gripR.add(this.horn);
    this.d = along(coffin()) + AHEAD; const q = place(this.d); this.shek = put(SHEK, q.x, q.z, PI, { parts: { fittings: SHEK.fittings } }); this.shek.idle = null; void hisHead(this.shek.body);
    for (const m of this.men) m.s.looks = () => this.sees(); this.officer.looks = () => this.sees();
  }
  private sees(): Vec { const c = this.coffin(); return { x: c.x, y: high(c.x, c.z) - 0.4, z: c.z }; }
  tick(dt: number): void {
    const { coffin, shek, officer, game } = this, c = coffin(), far = LANE.guards - c.x;
    if (this.t < 0 && far < HALT.hears) { this.t = 0; this.hush = game.says('m8/guards.fifty'); }
    if (this.t >= 0) {
      this.t += dt; /* (whoever `speaks` lets go of his posture: with the horn before his mouth nobody sees it move) */ officer.bears = this.t < 2.4 ? 'calls' : this.gone ? 'before' : 'loose'; if (!this.said && this.t > HALT.answers) { this.said = 1; this.hush?.(); this.hush = game.says('m8/guards.one'); shek.speaks = () => this.t < HALT.answers + 3; }
      for (const m of this.men) {
        const u = this.t - m.at; if (u < 0) continue; m.s.bears = u < HALT.off + 0.15 ? 'sack' : 'before'; if (!m.off && u > HALT.off) { m.off = true; m.lid.getWorldPosition(this.a); game.scene.attach(m.lid); }
        if (u > HALT.off + 0.35 && !m.s.walking && Math.abs(m.s.pos.x - m.to) + Math.abs(m.s.pos.z - this.wall(m.side)) > 0.05) m.s.goes(m.to, this.wall(m.side), m.side < 0 ? 0 : PI, 1.75);
      }
      // (nobody asks him to: he is alone in the road for some three seconds, nobody says anything and no music plays, and Shek does not stop)
      if (!this.gone && officer.pos.x - shek.pos.x < HALT.gives && this.t > HALT.rest) { this.gone = true; officer.goes(officer.pos.x + 0.5, this.wall(1), PI, 1.1); }
    }
    // (the coffin is somewhere else all at once: he too)
    if (Math.abs(along(c) + AHEAD - this.d) > 6) { this.d = along(c) + AHEAD; Object.assign(shek.pos, place(this.d)); }
    // Shek goes before them, a little way ahead; at the steps he stands aside, for they come up there
    const ends = along(c) > CORNER + 4.9, to = ends ? { x: CORNER - 1.4, z: MID + 9.9 } : place(Math.max(this.d, Math.min(this.d + 1.7 * dt, along(c) + AHEAD))); if (!ends) this.d = Math.max(this.d, Math.min(this.d + 1.7 * dt, along(c) + AHEAD));
    const dx = to.x - shek.pos.x, dz = to.z - shek.pos.z, m = Math.hypot(dx, dz), step = Math.min(m, 1.7 * dt), was = { ...shek.pos }; if (m > 1e-4) { shek.pos.x += dx / m * step; shek.pos.z += dz / m * step; if (step > 0.2 * dt) shek.facing = turned(shek.facing, Math.atan2(dx, dz), 4 * dt); } else if (ends) shek.facing = turned(shek.facing, PI * 0.75, 3 * dt);
    shek.pos.y = high(shek.pos.x, shek.pos.z); shek.st.vel = { x: (shek.pos.x - was.x) / dt, y: 0, z: (shek.pos.z - was.z) / dt }; (shek as unknown as { turns: number }).turns = shek.facing;
  }
  /** along the houses, on this side of the lane */
  private wall(side: 1 | -1): number { return side < 0 ? -12.82 : -9.78; }
  draw(): void {
    // (the horn looks where he does, however his hand is turned; hanging again, as it lies in the hand)
    if (this.t >= 0 && this.t < 2.4) { const f = this.officer.facing; this.horn.parent!.getWorldQuaternion(this.q).invert(); this.horn.quaternion.setFromAxisAngle(UPWARD, f).premultiply(this.q); } else this.horn.quaternion.identity();
    for (const m of this.men) if (m.off) {
      // from his head down to before his belly, by way of his right hand; there he holds it by its rim
      const { sockets } = m.s.body, k = ease((this.t - m.at - HALT.off) / HALT.down); sockets.gripR.getWorldPosition(this.b); sockets.gripL.getWorldPosition(this.c); this.c.add(this.b).multiplyScalar(0.5); sockets.head.getWorldPosition(this.a);
      const f = m.s.facing; this.c.x += Math.sin(f) * 0.07; this.c.z += Math.cos(f) * 0.07; this.c.y += 0.03; this.a.y += 0.06; this.a.x += Math.sin(f) * 0.24 * Math.sin(PI * k); this.a.z += Math.cos(f) * 0.24 * Math.sin(PI * k); m.lid.position.lerpVectors(this.a, this.c, k); m.lid.rotation.set(0.35 * k, f, 0, 'YXZ');
    }
  }
  stop(): void { this.hush?.(); const { game } = this; for (const s of [this.officer, this.shek, ...this.men.map((m) => m.s)]) { game.extras.delete(s); s.stop(); } for (const m of this.men) m.lid.removeFromParent(); game.extras.delete(this); }
}
export const turned = (from: number, to: number, most: number): number => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.sign(d) * Math.min(Math.abs(d), most); };
/** a grey horn with a grip under it */
function loudhailer(): THREE.Group {
  const g = new THREE.Group(), grey = new THREE.MeshStandardNodeMaterial({ color: 0x4c5256, roughness: 0.85, side: THREE.DoubleSide }), black = new THREE.MeshStandardNodeMaterial({ color: 0x1c1e20, roughness: 0.7 }), add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, z: number): void => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); o.castShadow = true; g.add(o); };
  add(new THREE.CylinderGeometry(0.095, 0.032, 0.24, 20, 1, true).rotateX(PI / 2), grey, 0.09, 0.1); add(new THREE.CylinderGeometry(0.034, 0.034, 0.07, 14).rotateX(PI / 2), black, 0.09, -0.05); add(new THREE.BoxGeometry(0.028, 0.11, 0.035), black, 0.02, -0.02); g.name = 'the loudhailer'; return g;
}
