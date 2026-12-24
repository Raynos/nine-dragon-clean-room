// Master Lo as she is seen in her fight (rules: lo.ts): the blade in her hand, with how it glows, hangs, smokes and drips; the folded ones on the floor;
// the plain sword off the wall; and the steam. Whether iron is soft is told four times over, for the floor glows as well and not everybody sees red:
// it is bright, it hangs and whips behind her hand, sparks fall from it, and it sounds flat where hard iron rings.
import { smoothstep, uv } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { LO_BODY as LO } from '../../foes/bosses/lo-body';
import { FoeBody } from '../../yard/bodies';
import { headed } from '../standing';
import type { Iron, LoEvent, LoFight } from './lo';
import { bladeGeo, GLOW, GOOD, STEAM } from './room';

const RED = new THREE.Color(0.5, 0.02, 0.004), BRIGHT = new THREE.Color(2.4, 0.42, 0.03), BLACK = new THREE.Color(0, 0, 0);

export { LO };

/** Her blade: a mesh of its own, bent anew in every picture while it is soft */
class Blade {
  readonly mesh: THREE.Mesh; readonly steel: THREE.MeshStandardNodeMaterial; private readonly rest: Float32Array; private bend = 0; private pull = 0;
  constructor(rough: boolean) { const geo = bladeGeo(rough); this.rest = Float32Array.from(geo.attributes.position.array); this.steel = new THREE.MeshStandardNodeMaterial({ color: 0x8d9296, roughness: rough ? 0.5 : 0.16, metalness: 0.9 }); const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.18, 9), new THREE.MeshStandardNodeMaterial({ color: rough ? 0x3a3530 : 0x14100e, roughness: 0.85 })); this.mesh = new THREE.Mesh(geo, this.steel); this.mesh.position.y = 0.085; grip.position.y = -0.09; this.mesh.add(grip); this.mesh.castShadow = grip.castShadow = true; this.mesh.frustumCulled = false; }
  /** `sag`: how soft it is; `swings`: how fast her hand comes round (rad/s) */
  draw(dt: number, sag: number, swings: number, t: number): void {
    // (a soft one comes behind her hand and swings past it; it never quite stands still)
    const want = sag * (0.16 + Math.max(-0.75, Math.min(0.75, swings * 0.09)) + 0.05 * Math.sin(t * 7)); this.pull += ((want - this.bend) * 260 - this.pull * 11) * Math.min(dt, 0.03); this.bend += this.pull * Math.min(dt, 0.03);
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute, { rest } = this; for (let i = 0; i < p.count; i++) { const y = rest[i * 3 + 1], u = y / 0.76, a = this.bend * u * u; p.setXYZ(i, rest[i * 3], y * (1 - 0.32 * a * a), rest[i * 3 + 2] - y * a * 0.8); } p.needsUpdate = true;
  }
}
/** what falls from hot iron and hangs behind it: sparks, and a thread of smoke. One draw each */
class Drops {
  readonly group = new THREE.Group(); private readonly n = 70; private readonly sparks: THREE.InstancedMesh; private readonly smoke: THREE.InstancedMesh; private readonly s = Array.from({ length: this.n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, span: 1 })); private readonly k = Array.from({ length: 48 }, () => ({ p: new THREE.Vector3(), t: 9 })); private i = 0; private j = 0; private due = 0;
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly z = new THREE.Vector3();
  constructor(/** how high the floor lies */ private readonly floor: number) {
    this.sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.007, 5, 4), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 1.7, 0.3) }), this.n); const mat = new THREE.MeshBasicNodeMaterial({ color: 0x6d655f, transparent: true, depthWrite: false, opacity: 0.1 }); /* (soft to its edge: in a dark room, with the lens wide open, a plain disc is a disc) */ mat.opacityNode = smoothstep(0, 0.5, uv().sub(0.5).length()).oneMinus().mul(0.09); this.smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, 48);
    for (const o of [this.sparks, this.smoke]) { o.frustumCulled = false; this.group.add(o); }
  }
  burst(at: THREE.Vector3, many: number): void { for (let i = 0; i < many; i++) this.one(at, 2.4); }
  private one(at: THREE.Vector3, wild: number): void { const d = this.s[this.i++ % this.n]; d.p.copy(at); d.v.set((Math.random() - 0.5) * wild, Math.random() * wild * 0.6, (Math.random() - 0.5) * wild); d.t = 0; d.span = 0.35 + Math.random() * 0.45; }
  draw(dt: number, from: THREE.Vector3 | null, eye: THREE.Quaternion): void {
    const { m, q, z } = this; if (from && (this.due -= dt) < 0) { this.due = 0.035; this.one(from, 0.5); const k = this.k[this.j++ % 48]; k.p.copy(from); k.t = 0; }
    q.identity(); this.s.forEach((d, i) => { d.t += dt; const on = d.t < d.span; if (on) { d.v.y -= 7 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < this.floor + 0.01) { d.p.y = this.floor + 0.01; d.v.set(d.v.x * 0.5, -d.v.y * 0.3, d.v.z * 0.5); } } this.sparks.setMatrixAt(i, m.compose(d.p, q, z.setScalar(on ? 1 - 0.6 * (d.t / d.span) : 0))); }); this.sparks.instanceMatrix.needsUpdate = true;
    this.k.forEach((k, i) => { k.t += dt; const u = k.t / 1.5; if (u < 1) k.p.y += dt * 0.55; this.smoke.setMatrixAt(i, m.compose(k.p, eye, z.setScalar(u < 1 ? 0.12 + 0.5 * u : 0))); }); this.smoke.instanceMatrix.needsUpdate = true;
  }
}
/** a blade as she lets it fall, bent double, still warm */
function folded(): THREE.Mesh {
  const g = bladeGeo(), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) - 0.34; if (y > 0) { const a = Math.min(1, y / 0.09) * 2.1, r = 0.045, x = p.getZ(i); const past = Math.max(0, y - 0.09); p.setY(i, 0.34 + Math.sin(a) * r + Math.cos(a) * past); p.setZ(i, x * Math.cos(a) + (1 - Math.cos(a)) * r + Math.sin(a) * past); } } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: 0x4a4644, roughness: 0.6, metalness: 0.6, emissive: new THREE.Color(1, 0.25, 0.04) })); m.castShadow = true; m.visible = false; return m;
}

/** her, with whatever she has in her hand; and all of it that is heard */
export class LoBody {
  readonly body: FoeBody; readonly group = new THREE.Group(); private readonly rough = new Blade(true); private readonly fine = new Blade(false); private readonly drops: Drops; private readonly down = Array.from({ length: 3 }, folded); private readonly fell = [9, 9, 9]; private n = 0;
  private readonly at = new THREE.Vector3(); private readonly floor: number; private t = 0; private yaw = 0; private readonly tip = new THREE.Vector3(); private readonly was = new THREE.Vector3(); private readonly grip = new THREE.Vector3(); private readonly good: THREE.Object3D | undefined; private steam = 0;
  constructor(private readonly fight: LoFight, private readonly game: Game) {
    this.floor = fight.o.at.y; this.drops = new Drops(this.floor); this.body = new FoeBody(fight.foe, 'npc', { ...LO, holds: true }); const { gripR } = this.body.body.sockets; gripR.add(this.rough.mesh, this.fine.mesh); if (typeof document !== 'undefined') void headed(this.body.body, 'lo');
    this.good = game.scene.getObjectByName(GOOD); this.group.add(this.body.body.group, this.drops.group, ...this.down);
  }
  /** what is heard of it, and what is let fall. Soft iron sounds flat and low, dull iron rings, the black one is thin and high */
  hears(e: LoEvent): void {
    const { game, fight } = this, at = fight.foe.pos, me = game.hero.pos, say = (id: string, p: Vec = at): void => game.sound(id, p);
    if (e.type === 'swings') say(e.iron === 'soft' ? 'guandao_swing' : 'jian_swing'); else if (e.type === 'dulls') say('table_tap'); else if (e.type === 'rings') { say('parry'); this.sparks(12); } else if (e.type === 'folds') { say('groan'); say('hit_metal'); this.sparks(26); this.drop(); }
    else if (e.type === 'takes' || e.type === 'good') say('hit_metal'); else if (e.type === 'dips') { say('tell_smoke'); say('flame_burst'); } else if (e.type === 'black') say('duel_point'); else if (e.type === 'snaps') { say('steel_snap', me); say('parry', me); } else if (e.type === 'clog') say('step_wood', e.at);
    else if (e.type === 'hush') say('duel_breath', e.at); else if (e.type === 'taken') { say('grapple_hit', me); this.drop(); } else if (e.type === 'through') { say('jian_heavy', me); this.sparks(18); }
  }
  private sparks(n: number): void { this.drops.burst(this.tip, n); }
  private drop(): void { const i = this.n++ % 3, m = this.down[i], { foe } = this.fight; m.visible = true; m.position.set(foe.pos.x + Math.cos(foe.facing) * 0.45, this.floor + 0.9, foe.pos.z - Math.sin(foe.facing) * 0.45); this.fell[i] = 0; }
  draw(dt: number, him: Vec): void {
    const { fight, rough, fine } = this, { look } = fight.mind, iron: Iron = look.iron; this.t += dt; this.body.draw(dt, him, '');
    rough.mesh.visible = iron === 'soft' || iron === 'dull' || iron === 'black'; fine.mesh.visible = iron === 'good'; if (this.good) this.good.visible = !(fight.stage === 3 && (iron === 'good' || fight.state === 'won'));
    const { gripR } = this.body.body.sockets; gripR.updateWorldMatrix(true, false); this.grip.setFromMatrixPosition(gripR.matrixWorld); this.tip.set(0, 0.8, 0).applyMatrix4(gripR.matrixWorld);
    const now = Math.atan2(this.tip.x - this.grip.x, this.tip.z - this.grip.z), fast = dt > 0 ? angDiff(this.yaw, now) / dt : 0; this.yaw = now;
    const h = iron === 'soft' ? 0.35 + 0.65 * look.heat : iron === 'dull' ? 0.05 : 0, { steel } = rough; steel.emissive.copy(BLACK).lerp(RED, Math.min(1, h * 2.2)); if (h > 0.3) steel.emissive.lerp(BRIGHT, (h - 0.3) / 0.7); steel.color.setHex(iron === 'black' ? 0x0b0c10 : 0x8d9296); steel.roughness = iron === 'black' ? 0.12 : 0.55;
    rough.draw(dt, look.sag, fast, this.t); GLOW.power = h > 0.1 ? 7 * h : 0; this.at.lerpVectors(this.grip, this.tip, 0.6).toArray(GLOW.at);
    this.was.lerpVectors(this.grip, this.tip, 0.45 + 0.55 * Math.random()); this.drops.draw(dt, iron === 'soft' ? this.was : null, this.game.camera.quaternion);
    this.down.forEach((m, i) => { if (!m.visible) return; const t = (this.fell[i] += dt), y = Math.max(0.012, 0.9 - 4.9 * t * t); m.position.y = this.floor + y; m.rotation.set(Math.PI / 2, y > 0.02 ? t * 5 : 0, 0.7 + i * 2.1); (m.material as THREE.MeshStandardNodeMaterial).emissiveIntensity = Math.max(0, 1.6 - t * 0.35); });
    // (the steam comes in two seconds and goes in three)
    this.steam += ((fight.steam || 0) - this.steam) * Math.min(1, dt * (fight.steam ? 1.6 : 1)); STEAM.light.value = this.steam; /* (upright the lens stands farther back: there he was gone in it as well as she, for seconds, and nothing was left but the signs) */ { const { camera, hero } = this.game, c = camera.position, h = hero.pos; STEAM.clear.value = camera.aspect < 1 ? Math.max(4.4, Math.hypot(c.x - h.x, c.y - h.y - 1, c.z - h.z) + 1.4) : 4.4; } if (STEAM.mesh) STEAM.mesh.visible = this.steam > 0.004 || this.t < 0.6;
  }
  end(): void { STEAM.light.value = 0; GLOW.power = 0; if (this.good) this.good.visible = true; }
}
