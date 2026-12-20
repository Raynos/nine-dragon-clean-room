// Camera rig: third-person orbit with collision, a smooth and deliberate blend into first person for ranged
// weapons, trauma shake, recoil kicks and FOV punches.
import * as THREE from 'three';
import type { Physics } from '../core/physics';
import { clamp, damp, lerp, smooth, vnoise } from '../core/rng';

const _piv = new THREE.Vector3();
const _eye = new THREE.Vector3();
const _tp = new THREE.Vector3();

export class CameraRig {
  yaw = 0;
  pitch = -0.08;
  /** 0 third person .. 1 first person (smoothed) */
  fp = 0;
  fpTarget = 0;
  /** 0..1 aiming down sights (narrows FOV, slows look) */
  ads = 0;
  adsTarget = 0;
  dist = 5;
  private wantDist = 5;
  trauma = 0;
  private kickP = 0; private kickY = 0; private kickVP = 0; private kickVY = 0;
  private fovPunch = 0;
  /** extra FOV from speed */
  speedFov = 0;
  private t = 0;
  /** scripted override: when set, the camera eases to this pose (cutscenes, set-piece reveals) */
  cine: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; k: number } | null = null;
  private cineBlend = 0;
  private cinePos = new THREE.Vector3(); private cineLook = new THREE.Vector3(); private cineFov = 50;
  fwd = new THREE.Vector3();
  right = new THREE.Vector3();
  /** current effective vertical FOV */
  fov = 60;
  /** look sensitivity multiplier for the current zoom */
  sens = 1;
  /** time since the player last moved the camera by hand */
  idleLook = 0;
  /** something worth watching (a boss): the camera turns to it when the thumb is off the look pad */
  focus: THREE.Vector3 | null = null;
  portrait = true;
  /** zoom multiplier for third person (wells, vistas pull the camera out) */
  zoom = 1;
  private zoomS = 1;
  /** vertical bob offset applied in first person */
  bob = 0;
  /** seconds; while > 0 the roll oscillates (hard landing) */
  roll = 0;

  constructor(public cam: THREE.PerspectiveCamera, private phys: Physics) {}

  look(dx: number, dy: number) {
    if (dx !== 0 || dy !== 0) this.idleLook = 0;
    this.yaw -= dx * this.sens;
    this.pitch = clamp(this.pitch - dy * this.sens, -1.35, 1.3);
  }
  shake(amount: number) {
    this.trauma = Math.min(1, this.trauma + amount);
  }
  /** recoil: pitch up (radians) and a random yaw nudge, sprung back */
  kick(pitch: number, yaw = 0) {
    this.kickVP += pitch * 28;
    this.kickVY += yaw * 28;
  }
  punch(fov: number) {
    this.fovPunch += fov;
  }
  setFirstPerson(on: boolean) {
    this.fpTarget = on ? 1 : 0;
  }

  /**
   * @param feet player's feet position
   * @param eyeH eye height above the feet
   * @param moveYaw when the player runs and has not touched the camera for a while, drift behind them
   */
  update(dt: number, feet: THREE.Vector3, eyeH: number, aspect: number, follow?: { yaw: number; speed: number }) {
    this.t += dt;
    this.idleLook += dt;
    this.portrait = aspect < 1;
    // the switch is deliberate: ~0.34 s in, ~0.3 s out, eased
    const rate = this.fpTarget > this.fp ? 1 / 0.34 : 1 / 0.3;
    this.fp = clamp(this.fp + Math.sign(this.fpTarget - this.fp) * rate * dt, 0, 1);
    this.ads = damp(this.ads, this.adsTarget, 14, dt);
    const f = smooth(0, 1, this.fp);
    // gentle auto-follow in third person
    if (this.focus && this.fp < 0.01 && this.idleLook > 1.1) {
      const dx = this.focus.x - feet.x, dy = this.focus.y - (feet.y + eyeH), dz = this.focus.z - feet.z, hd = Math.hypot(dx, dz);
      if (hd > 2.5) {
        let d = Math.atan2(-dx, -dz) - this.yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const ease = Math.min(1, (this.idleLook - 1.1) * 1.5);
        this.yaw += d * Math.min(1, dt * 1.9 * ease);
        this.pitch = damp(this.pitch, clamp(Math.atan2(dy, hd) * 0.75 - 0.06, -0.3, 0.5), 1.6 * ease, dt);
      }
    } else if (follow && this.fp < 0.01 && this.idleLook > 1.6 && follow.speed > 3) {
      let d = follow.yaw - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 2.4) this.yaw += d * Math.min(1, dt * 0.9);
      this.pitch = damp(this.pitch, -0.1, 0.5, dt);
    }
    // recoil spring
    this.kickVP += (-this.kickP * 170 - this.kickVP * 20) * dt;
    this.kickVY += (-this.kickY * 170 - this.kickVY * 20) * dt;
    this.kickP += this.kickVP * dt;
    this.kickY += this.kickVY * dt;
    this.fovPunch = damp(this.fovPunch, 0, 9, dt);
    this.zoomS = damp(this.zoomS, this.zoom, 2.5, dt);

    const pit = this.pitch + this.kickP, yw = this.yaw + this.kickY;
    const cp = Math.cos(pit), sp = Math.sin(pit);
    this.fwd.set(-Math.sin(yw) * cp, sp, -Math.cos(yw) * cp);
    this.right.set(Math.cos(yw), 0, -Math.sin(yw));

    // --- third-person pose
    const port = this.portrait ? 1 : 0;
    const pivotH = lerp(1.5, 1.72, port);
    const shoulder = lerp(0.62, 0.0, port);
    const baseDist = lerp(4.3, 5.1, port) * this.zoomS;
    // looking up pulls the camera in and low; looking down pushes it out
    const want = baseDist * (1 + clamp(-pit, -0.9, 1) * 0.28);
    _piv.set(feet.x, feet.y + pivotH, feet.z).addScaledVector(this.right, shoulder);
    // collision: pull in when something is between the pivot and the camera
    let d = want;
    for (let i = 0; i < 3; i++) {
      const ox = i === 0 ? 0 : i === 1 ? 0.28 : -0.28;
      const hit = this.phys.cast(_piv.x + this.right.x * ox, _piv.y + (i === 0 ? 0 : 0.12), _piv.z + this.right.z * ox, -this.fwd.x, -this.fwd.y, -this.fwd.z, want + 0.3);
      if (hit) d = Math.min(d, Math.max(0.5, hit.t - 0.3));
    }
    this.wantDist = d;
    this.dist = this.wantDist < this.dist ? damp(this.dist, this.wantDist, 26, dt) : damp(this.dist, this.wantDist, 4.5, dt);
    _tp.copy(_piv).addScaledVector(this.fwd, -this.dist);
    // --- first-person pose
    _eye.set(feet.x, feet.y + eyeH + this.bob, feet.z).addScaledVector(this.fwd, 0.06);

    const cam = this.cam;
    cam.position.lerpVectors(_tp, _eye, f);
    // FOV: wide in portrait so the street still reads; first person a touch wider; ADS narrows
    const fovTP = lerp(52, 74, port) + this.speedFov;
    const fovFP = lerp(66, 84, port) * lerp(1, 0.72, this.ads);
    this.fov = lerp(fovTP, fovFP, f) + this.fovPunch;
    this.sens = lerp(1, lerp(0.92, 0.5, this.ads), f);

    // shake
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma * this.trauma;
    const n = (o: number) => vnoise(this.t * 34 + o, o * 7.3) * 2 - 1;
    let roll = n(31) * s * 0.05;
    if (this.roll > 0) { this.roll -= dt; roll += Math.sin(this.roll * 30) * this.roll * 0.06; }
    cam.rotation.set(pit + n(1) * s * 0.045, yw + n(11) * s * 0.045, roll, 'YXZ');
    cam.position.x += n(41) * s * 0.12; cam.position.y += n(51) * s * 0.12;

    // --- cinematic override
    const ct = this.cine ? 1 : 0;
    this.cineBlend = damp(this.cineBlend, ct, this.cine ? this.cine.k : 3.5, dt);
    if (this.cine) { this.cinePos.copy(this.cine.pos); this.cineLook.copy(this.cine.look); this.cineFov = this.cine.fov; }
    if (this.cineBlend > 0.002) {
      const k = smooth(0, 1, this.cineBlend);
      const q0 = cam.quaternion.clone();
      cam.position.lerp(this.cinePos, k);
      cam.lookAt(this.cineLook);
      const q1 = cam.quaternion.clone();
      cam.quaternion.copy(q0).slerp(q1, k);
      this.fov = lerp(this.fov, this.cineFov * (this.portrait ? 1.35 : 1), k);
    }
    if (Math.abs(cam.fov - this.fov) > 0.01 || Math.abs(cam.aspect - aspect) > 1e-4) {
      cam.fov = this.fov; cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }
}
