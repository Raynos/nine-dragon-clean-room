// Somebody with a part in the first mission who does not fight just now: stands, turns, walks a few steps and looks at someone.
import { Frustum, Matrix4, Sphere, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type * as THREE from 'three/webgpu';
import type { Extra, Lens } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { ends } from '../draw/ends';
import { Worn } from '../faces/worn';
import { bucketIn, worn } from '../foes/clips/crew';
import type { GangRole } from '../hero/gang';
import { emptyHands } from '../hero/anim/pose';
import { between } from '../core/breath';
import { create, creating, type CreateOptions, type Hero, type Who } from '../hero/hero';
import type { Parts } from '../yard/parts';
import type { FacePose } from '../hero/anim/face';
import type { Tier } from '../hero/params';
import type { HeroState } from '../hero/state';
import { bears, type Bearing } from './bearing';
import { Speaking } from './speaking';

export interface Stands { x: number; z: number; y?: number; /** (sin, cos) */ facing: number }
const TURN = 5, PACE = 1.35, AT = new Vector3();

/** A picture from here to there. `fov` is for a wide screen; a narrower one opens until the same width is in it, as far as it still looks right */
export function shot(eye: Vec, at: Vec, fov: number, aspect = 16 / 9): Lens {
  const half = Math.tan((fov * Math.PI) / 360) * Math.max(1, Math.min(16 / 9 / aspect, 1.9));
  return { eye, look: { yaw: Math.atan2(eye.x - at.x, eye.z - at.z), pitch: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) }, fov: (Math.atan(half) * 360) / Math.PI };
}

/** A finished head for somebody who is seen from near. If it does not come, he keeps the one he has. `close`: false for a keeper or anybody one only stands before: a quarter of the memory on the graphics card */
export const headed = (body: Hero, name: string, keep = false, close = true): Promise<void> => Worn.on(body, name, { close, keep }).then(() => {}, (e: unknown) => { console.warn(`the head of ${name} does not come:`, e); });

/** Who only sits or stands there need not move in every picture: on every 2nd, 3rd or 5th beyond so many metres (as the lens sees them, 46 degrees; a close-up brings them near), and on
 *  every 12th outside the picture (with 3 m round them, for their shadow). The same as for the street's crowd (src/crowd/view.ts) */
const SELDOM = [[32, 5], [17, 3], [9, 2]] as const, AWAY = 12, LENS = Math.tan((23 * Math.PI) / 180), M = new Matrix4(), F = new Frustum(), BALL = new Sphere(new Vector3(), 3);
export function seldom(c: PerspectiveCamera, at: Vec): number {
  F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem); BALL.center.set(at.x, at.y + 0.9, at.z); if (!F.intersectsSphere(BALL)) return AWAY;
  const far = Math.hypot(at.x - c.position.x, at.y - c.position.y, at.z - c.position.z) / (c.projectionMatrix.elements[5]! * LENS); return SELDOM.find(([d]) => far > d)?.[1] ?? 1;
}

type Role = GangRole & Pick<CreateOptions, 'fittings'>;
export interface StandingOptions { /** the bucket for everybody's knives */ bucket?: boolean; /** keeps what his role holds */ holds?: boolean; /** his head and face, made beforehand (yard/parts.ts) */ parts?: Parts; /** how finely he is made; 'npc' for everybody who is not looked at from very near for long */ tier?: Tier }
const whoOf = (role: Role, o: StandingOptions): Who => [role.params, role.seed, o.tier ?? 'npc', { outfit: { ...role.outfit, held: o.holds ? role.outfit.held : null }, fittings: role.fittings, ...o.parts }];

export class Standing implements Extra {
  readonly body: Hero; readonly st: HeroState;
  readonly pos: Vec; facing: number;
  private to: { x: number; z: number } | null = null; private turns: number; private speed = PACE; private readonly level: ((dt: number) => void) | null;
  /** whom he looks at */
  looks: (() => Vec | null) | null = null;
  /** how he stands and walks while he has not the word (bearing.ts); null: as the kit has it */
  bears: Bearing | null = null;
  /** When a gesture is timed to words, where in this bearing (0 to 3). */
  gesture: number | null = null;
  /** has the word just now: his hands go with it */
  speaks: (() => boolean) | null = null;
  private speech?: Speaking;
  get spoken(): number { return this.speech?.progress ?? 0; }
  /** what shows on the face meanwhile (faces/feel.ts); null is a face at rest */
  feels: (() => FacePose | null) | null = null;
  /** the lens, for somebody who only sits or stands there: he then moves more seldom the farther off he is. Not while he walks or speaks; whoever has a part in something takes it away */
  idle: PerspectiveCamera | null = null; private due = 0; private turn = 0;
  private readonly seed: number;
  /** The same with his body made a few milliseconds a picture (core/breath.ts), for whoever comes while the game is on the screen: in one go he takes a picture 14 to 21 ms. Whoever waits for him looks afterwards whether he is still wanted, and only then makes him: `make()` */
  static async making(scene: THREE.Object3D, role: Role, at: Stands, o: StandingOptions = {}): Promise<() => Standing> { const body = await between(creating(...whoOf(role, o))); return () => new Standing(scene, role, at, { ...o, body }); }
  constructor(private readonly scene: THREE.Object3D, role: Role, at: Stands, o: StandingOptions & { /** made already (making) */ body?: Hero } = {}) {
    this.seed = role.seed; this.body = o.body ?? create(...whoOf(role, o)); worn(role, this.body);
    this.pos = { x: at.x, y: at.y ?? 0, z: at.z }; this.facing = this.turns = at.facing; this.level = o.bucket ? bucketIn(this.body).userData.level as (dt: number) => void : null;
    this.st = { pos: { ...this.pos }, facing: at.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false }; scene.add(this.body.group);
  }
  /** goes there, straight, and turns that way when he has come */
  goes(x: number, z: number, facing: number, speed = PACE): void { this.to = { x, z }; this.turns = facing; this.speed = speed; }
  /** is there already */
  put(x: number, z: number, facing: number): void { this.to = null; this.pos.x = x; this.pos.z = z; this.facing = this.turns = facing; this.st.vel = { x: 0, y: 0, z: 0 }; }
  get walking(): boolean { return !!this.to; }
  /** how high his eyes are over his feet just now (m), sitting, bent or upright: the crown of the skull, less the forehead. As long as nobody has drawn him: as if he stood */
  get eyes(): number { /* (he may stand in a place that hangs in the city, and `pos` is told in its metres) */ const { group } = this.body, floor = group.parent ? group.parent.getWorldPosition(AT).y : 0, y = this.body.sockets.head.getWorldPosition(AT).y - floor - this.pos.y - 0.115; return y > 0.4 && y < 2.2 ? y : 1.55; }
  tick(dt: number): void {
    const { pos, to, st } = this; let want = this.turns; st.vel.x = st.vel.z = 0;
    if (to) { const dx = to.x - pos.x, dz = to.z - pos.z, d = Math.hypot(dx, dz), s = this.speed * dt; if (d <= s) { pos.x = to.x; pos.z = to.z; this.to = null; } else { pos.x += dx / d * s; pos.z += dz / d * s; st.vel.x = dx / d * this.speed; st.vel.z = dz / d * this.speed; if (d > 0.6) want = Math.atan2(dx, dz); } }
    const off = angDiff(this.facing, want); this.facing += Math.sign(off) * Math.min(Math.abs(off), TURN * dt);
  }
  draw(dt: number): void {
    // (half a second under the floor is enough; after that it would only cost)
    if (this.under && ++this.warm > 30) { this.body.group.visible = false; return; }
    this.due += dt; const calm = !!this.idle && !this.under && !this.to && !this.speaks?.(); if (calm && (++this.turn + this.seed) % seldom(this.idle!, this.pos)) return; dt = calm ? Math.min(0.1, this.due) : dt; this.due = 0; this.body.calm = calm;
    const { st, pos } = this; Object.assign(st.pos, pos); st.pos.y -= this.under; st.facing = this.facing; const at = this.looks?.() ?? null; st.lookAt = at && { x: at.x, y: at.y + 1.5, z: at.z }; st.speak = this.speaks?.() ? 1 : 0; if (this.feels) st.face = this.feels(); if (this.bears || st.stance?.startsWith('bears')) bears(st, this.bears, this.seed);
    const feel = st.face;
    if (st.life) st.life.gesture = this.gesture;
    if (st.speak) st.face = (this.speech ??= new Speaking()).face(this.scene, dt, feel ?? null);
    emptyHands(this.body); this.body.update(dt, st);
    st.face = feel;
    if (this.under) for (const o of this.body.group.children) o.visible = true; if (this.level) { this.body.group.updateMatrixWorld(true); this.level(dt); }
  }
  /** Not to be seen yet, but drawn, deep under the floor: a body that is first drawn when it is needed comes late by as long as its shader takes. Every size of a finished head too, or she stands there without one when the finest is wanted */
  hide(on: boolean): void {
    // (only what the lens may leave out at other times: a finished head never is, for its bounds are measured once, standing, and hang over her when she sits)
    if (on) this.body.group.traverse((o) => { if (o.frustumCulled) { this.culled.add(o); o.frustumCulled = false; } }); else { for (const o of this.culled) o.frustumCulled = true; this.culled.clear(); }
    this.under = on ? 40 : 0; this.warm = 0; this.body.group.visible = true;
  }
  private readonly culled = new Set<THREE.Object3D>(); private under = 0; private warm = 0;
  /** for good */ stop(): void { this.scene.remove(this.body.group); ends(this.body.group); }
}
