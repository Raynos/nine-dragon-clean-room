// How it shows that he has to do without (src/kit/less.ts): an arm that hangs, a sword that lies in the ash, half a sword, a
// point that sinks, and the cut that goes on in the other hand. On top of whatever his body does (yard/bodies.ts).
// Cost: two meshes of the sword's own size, and a dozen bones turned a frame.
import { Mesh, MeshBasicNodeMaterial, Quaternion, RingGeometry, type Scene, Vector3 } from 'three/webgpu';
import type { Hero } from '../hero/hero';
import { SWORD } from '../hero/garments';
import type { HeroState } from '../hero/state';
import type { HeroBody } from '../yard/bodies';
import type { Less, Side } from './less';
import { Sounds } from './sounds';

/** the blows of an empty hand, as the clips there are (hero/state.ts): 0 to 1 the wind-up, to 1.25 the blow, to 2 the rest */
const FISTS: Readonly<Record<string, NonNullable<HeroState['action']>['name']>> = { jab: 'shove', cross: 'haymaker', elbow: 'backhand', kick: 'shove' };
const cur = new Vector3(), want = new Vector3(), A = new Quaternion(), B = new Quaternion(), C = new Quaternion(), D = new Quaternion(), NONE = new Quaternion(), P = new Vector3(), S = new Vector3();

/** turns a bone so that what points along `axis` in it points along `want` in the world, by a share of it */
function turn(hero: Hero, name: string, axis: Vector3, k: number): void {
  const bone = hero.bones[hero.rig.id[name]];
  bone.updateWorldMatrix(true, false);
  bone.matrixWorld.decompose(P, A, S);
  cur.copy(axis).applyQuaternion(A).normalize();
  B.copy(NONE).slerp(C.setFromUnitVectors(cur, want), k);
  bone.parent!.getWorldQuaternion(C); D.copy(C).invert();
  bone.quaternion.premultiply(C).premultiply(B).premultiply(D);
}
/** left for right, the whole of him: what was a cut from his right hand is one from his left. For a body whose rest pose is the same on both sides */
function mirror(hero: Hero): void {
  const { bones, rig } = hero, flip = (q: Quaternion): Quaternion => q.set(q.x, -q.y, -q.z, q.w);
  for (const name of rig.names) {
    const id = rig.id[name], b = bones[id];
    if (name.endsWith('R') && rig.id[`${name.slice(0, -1)}L`] !== undefined) {
      const o = bones[rig.id[`${name.slice(0, -1)}L`]];
      A.copy(b.quaternion); B.copy(o.quaternion);
      b.quaternion.copy(flip(B)); o.quaternion.copy(flip(A));
    } else if (!name.endsWith('L')) { flip(b.quaternion); b.position.x *= -1; }
  }
}

export class LessBody {
  private readonly loose: Mesh; private readonly tip: Mesh; private readonly ring: Mesh;
  private spin = 0; private lift = 0; private broke = 9; /** where he stood as it broke: the floor its point falls to */ private ground = 0;
  constructor(inner: HeroBody, private readonly less: Less, scene: Scene) {
    const { body } = inner, update = body.update.bind(body), edge = inner.edge.bind(inner), sword = body.sword!, whole = sword.geometry, half = whole.clone(), rest = whole.clone();
    // broken a little under the middle, on a slant
    const s = body.sockets.gripR.scale.y || 1, at = (SWORD.guard + SWORD.blade * 0.47) * s;
    for (const [g, sign] of [[half, 1], [rest, -1]] as const) {
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const cut = at + p.getZ(i) * 0.9; if ((p.getY(i) - cut) * sign > 0) p.setXYZ(i, p.getX(i) * (sign > 0 ? 1 : 0.2), cut, p.getZ(i) * (sign > 0 ? 1 : 0.2)); }
      p.needsUpdate = true;
    }
    this.loose = new Mesh(whole, sword.material); this.tip = new Mesh(rest, sword.material);
    this.ring = new Mesh(new RingGeometry(0.42, 0.46, 40).rotateX(-Math.PI / 2), new MeshBasicNodeMaterial({ color: 0xd8b46a, transparent: true, opacity: 0.5, depthWrite: false }));
    for (const m of [this.loose, this.tip, this.ring]) { m.visible = false; m.castShadow = m !== this.ring; scene.add(m); }
    less.onEvent((e) => {
      const play = Sounds.now, p = less.fight.hero.pos, pos = { ...p };
      if (e.type === 'snapped') { this.broke = 0; this.ground = less.fight.hero.pos.y; this.tip.position.set(p.x, p.y + 1.3, p.z); play?.play('parry', { volume: 1, pitch: 1.5, pos }); play?.play('table_tap', { volume: 0.9, pitch: 2.2, pos }); }
      if (e.type === 'thrown') play?.play('grapple_zip', { volume: 0.5, pitch: 1.4, pos });
      if (e.type === 'dropped') play?.play('parry', { volume: 0.7, pitch: 0.7, pos });
      if (e.type === 'has' || e.type === 'caught') play?.play('grapple_hit', { volume: 0.7, pitch: 1.3, pos });
      if (e.type === 'openSide') play?.play('dodge', { volume: 0.5, pitch: 0.6, pos });
    });
    inner.edge = () => {
      if (!less.armed) return null;
      const e = edge(); if (!e) return null;
      const grip = less.hand === 'left' ? body.sockets.gripL : body.sockets.gripR, far = less.blade === 'half' ? 0.43 : 0.825;
      grip.updateWorldMatrix(true, false);
      return [e[0].set(0, less.blade === 'half' ? 0.16 : 0.42, 0).applyMatrix4(grip.matrixWorld), e[1].set(0, far, 0).applyMatrix4(grip.matrixWorld)];
    };
    body.update = (dt: number, st: HeroState) => {
      const a = less.fight.fighter.act, fist = a && FISTS[a.move.id];
      if (a && fist) { const m = a.move, t = a.t; st.clip = null; st.action = { name: fist, t: t < m.wind ? Math.max(0, t / m.wind) : t < m.wind + m.active ? 1 + (0.25 * (t - m.wind)) / m.active : 1.25 + 0.75 * Math.min(1, (t - m.wind - m.active) / (m.end - m.wind - m.active)) }; }
      update(dt, st);
      const { armed, hand } = less;
      if (hand === 'left') mirror(body);
      sword.visible = armed;
      const grip = hand === 'left' ? body.sockets.gripL : body.sockets.gripR;
      if (armed && sword.parent !== grip && body.anim.swordInHand) grip.add(sword);
      sword.geometry = less.blade === 'half' ? half : whole; this.loose.geometry = sword.geometry;
      for (const side of ['left', 'right'] as const) this.hang(body, side, less.dead[side], dt);
      if (armed) this.sinks(body, hand, less.sunk * (a ? 0.25 : 1));
      this.lying(dt, body);
    };
  }
  /** The fingers go first and the shoulder last; it comes back the other way round. It swings a little behind him as he goes */
  private hang(hero: Hero, side: Side, k: number, dt: number): void {
    if (k <= 0) return;
    const sd = side === 'left' ? 'L' : 'R', v = this.less.fight.hero.vel, axis = this.along(hero, sd);
    this.lift += dt;
    const sway = Math.sin(this.lift * 2.3) * 0.03;
    for (const [name, from] of [['arm', 0.45], ['fore', 0.2], ['hand', 0]] as const) {
      want.set(-v.x * 0.05 + sway, -1, -v.z * 0.05).normalize();
      const s = Math.min(1, Math.max(0, (k - from) / 0.5));
      turn(hero, name + sd, axis, s * s * (3 - 2 * s) * (name === 'hand' ? 0.75 : 0.94));
    }
  }
  /** which way a bone of the arm runs, in itself: towards the next one */
  private readonly runs = new Map<string, Vector3>();
  private along(hero: Hero, sd: 'L' | 'R'): Vector3 {
    let v = this.runs.get(sd);
    if (!v) this.runs.set(sd, (v = hero.bones[hero.rig.id[`hand${sd}`]].position.clone().normalize()));
    return v;
  }
  private sinks(hero: Hero, hand: Side, k: number): void {
    if (k <= 0) return;
    const sd = hand === 'left' ? 'L' : 'R', f = this.less.fight.hero.facing;
    want.set(Math.sin(f) * 0.6, -0.8, Math.cos(f) * 0.6).normalize();
    turn(hero, `fore${sd}`, this.along(hero, sd), k * 0.4);
  }
  /** through the air, or on the floor with a ring round it that says where */
  private lying(dt: number, body: Hero): void {
    const { less, loose, tip, ring } = this, { flight, lies } = less;
    this.spin += dt; this.broke += dt;
    loose.visible = !less.armed; ring.visible = lies !== null;
    if (flight) {
      const t = Math.min(1, flight.t), y = 4 * t * (1 - t) * 2.2;
      loose.position.set(flight.from.x + (flight.to.x - flight.from.x) * t, flight.from.y * (1 - t) + (flight.to.y + 0.03) * t + y, flight.from.z + (flight.to.z - flight.from.z) * t);
      loose.rotation.set(0, Math.atan2(flight.to.x - flight.from.x, flight.to.z - flight.from.z), 0); loose.rotateX(this.spin * 17);
    } else if (lies) {
      loose.position.set(lies.x, lies.y + 0.03, lies.z); loose.rotation.set(Math.PI / 2, 0, 0.7);
      ring.position.set(lies.x, lies.y + 0.02, lies.z); (ring.material as MeshBasicNodeMaterial).opacity = 0.35 + 0.2 * Math.sin(this.spin * 3);
    } else if (less.falling !== null) {
      // out of the open fingers and down past the other hand
      const from = less.hand === 'left' ? body.sockets.gripL : body.sockets.gripR, u = 1 - less.falling / 0.9, p = less.fight.hero.pos, r = less.fight.hero.facing;
      from.getWorldPosition(P);
      loose.position.set(P.x + (p.x + Math.sin(r) * 0.42 - P.x) * Math.min(1, u * 2), P.y + (p.y + 1.05 - P.y) * Math.min(1, u * 1.5) + 0.25 * Math.sin(Math.PI * u) - Math.max(0, u - 0.65) * 2.6, P.z + (p.z + Math.cos(r) * 0.42 - P.z) * Math.min(1, u * 2));
      loose.rotation.set(0, r + Math.PI / 2, 0); loose.rotateX(0.6 + u * 2.4);
    }
    if (less.blade === 'half') {
      const t = this.broke, y = Math.max(0.02, 1.3 + 2.6 * t - 7 * t * t), p = tip.position; tip.visible = true;
      if (t < 0.8) { p.x += dt * 1.4; p.z += dt * 0.6; tip.rotation.set(t * 15, 0, t * 5); } else tip.rotation.set(Math.PI / 2, 0, 1.1);
      p.y = this.ground + y;
    }
  }
}
