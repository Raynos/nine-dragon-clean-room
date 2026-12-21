// The first person lens carries the same receiver and moving parts as the
// courier's back. The shot and all contacts belong to Fight. This only keeps
// a short exposure of the path and the light that comes off it.
import * as T from 'three/webgpu';
import type { SpringCamera } from '../actors/camera';
import { TAU } from '../core/rng';
import { LongGun, type Gun, type GunDress } from '../hero/weapons/guns';
import { stroke } from '../hero/weapons/rack';
import { WEAPONS } from './data';
import type { FightEvent } from './events';
import type { Fighter } from './fighter';
import type { Shot } from './shots';

type Streak = { from: T.Vector3; to: T.Vector3; age: number; life: number; charged: boolean; rail: boolean; radius: number };
const zAxis = new T.Vector3(0, 0, 1),
  yAxis = new T.Vector3(0, 1, 0),
  xAxis = new T.Vector3(1, 0, 0);
const v = new T.Vector3(),
  a = new T.Vector3(),
  b = new T.Vector3(),
  dir = new T.Vector3();
const side = new T.Vector3(),
  up = new T.Vector3(),
  p = new T.Vector3(),
  size = new T.Vector3();
const axis = new T.Vector3();
const colour = new T.Color(),
  matrix = new T.Matrix4(),
  q = new T.Quaternion(),
  euler = new T.Euler();
const MAX = 224;
function gradient(d: T.Vector3) {
  side.crossVectors(d, Math.abs(d.y) > 0.98 ? xAxis : yAxis).normalize();
  up.crossVectors(d, side);
}

export class Ordnance {
  // One pool and one additive draw for all flying embers and ionised air.
  readonly light = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicNodeMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    MAX
  );
  private guns: Partial<Record<Gun, LongGun>> = {};
  private coat: GunDress = {};
  private muzzle = new T.Vector3();
  private armed?: Gun;
  private kick = 0;
  private swap = 0;
  private marks: Streak[] = [];
  private time = 0;

  constructor(
    private readonly arms: T.Group,
    private readonly handBow: T.Mesh
  ) {
    this.light.name = 'Powder and rails';
    this.light.setColorAt(0, colour.setRGB(0, 0, 0));
    this.light.visible = false;
    this.light.count = 0;
    this.light.frustumCulled = false;
  }

  dress(dress: GunDress) {
    this.coat = dress;
    for (const arm of Object.values(this.guns)) arm.release();
    this.guns = {};
  }

  record(event: Extract<FightEvent, { type: 'fire' | 'blast' }>) {
    if (event.weapon === 'crossbow') {
      if (event.type === 'fire') this.kick = event.charged ? .92 : .52;
      return;
    }
    const rail = event.weapon === 'rail-rifle',
      blast = event.type === 'blast';
    const from = blast ? new T.Vector3().copy(event.at) : this.armed === event.weapon ? this.muzzle.clone() : new T.Vector3().copy(event.from);
    const to = blast ? from : new T.Vector3().copy(event.to);
    if (!blast) {
      this.guns[event.weapon]?.fire();
      this.kick = event.charged ? 1 : 0.72;
    }
    this.marks.push({ from, to, age: 0, life: blast ? 0.64 : rail ? 0.218 : 0.086, charged: event.charged, rail, radius: blast ? event.radius : 0 });
  }

  private span(width: number, r: number, g: number, blue: number, gain: number) {
    const i = this.light.count;
    if (i >= MAX || gain <= 0.001) return;
    v.subVectors(b, a);
    const l = v.length();
    if (l < 0.0001) return;
    p.lerpVectors(a, b, 0.5);
    q.setFromUnitVectors(zAxis, v.multiplyScalar(1 / l));
    matrix.compose(p, q, size.set(width, width, l));
    this.light.setMatrixAt(i, matrix);
    this.light.setColorAt(i, colour.setRGB(r * gain, g * gain, blue * gain));
    this.light.count++;
  }

  private rocket(s: Shot) {
    dir.copy(s.d).normalize();
    gradient(dir);
    a.copy(s.p);
    b.copy(a).addScaledVector(dir, -0.27);
    this.span(0.083, 4, 1.1, 0.15, 1);
    a.copy(b);
    b.addScaledVector(dir, -0.7);
    this.span(0.042, 3.1, 0.37, 0.015, 1);
    const n = s.charged ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const f = (this.time * 5.2 + i / n) % 1,
        angle = f * 4.5 + i * 2.64,
        radius = f * (s.charged ? 0.17 : 0.095);
      a.copy(s.p)
        .addScaledVector(dir, -(0.29 + 1.66 * f))
        .addScaledVector(side, radius * Math.sin(angle))
        .addScaledVector(up, radius * Math.cos(angle));
      b.copy(a).addScaledVector(dir, -0.16 + f * 0.13);
      this.span(0.019, 4, 1.47, 0.19, 1 - f);
    }
  }

  private flash(s: Streak, t: number) {
    dir.subVectors(s.to, s.from).normalize();
    gradient(dir);
    const glow = 1 - t,
      power = glow * glow * (s.charged ? 1.44 : 1);
    // The brief six-point muzzle flash follows the bore. Never draw all the
    // way from the eye to the barrel, where light would fill the screen.
    if (s.age < 0.078)
      for (let i = 0; i < 6; i++) {
        const angle = (i * TAU) / 6,
          r = (i % 2 ? 0.082 : 0.166) * glow * (s.rail ? 1.5 : 1);
        a.copy(s.from);
        b.copy(a)
          .addScaledVector(dir, 0.25 * glow)
          .addScaledVector(side, r * Math.sin(angle))
          .addScaledVector(up, r * Math.cos(angle));
        if (s.rail) this.span(0.018, 0.44, 2.6, 4.8, power);
        else this.span(0.021, 4.8, 1.31, 0.08, power);
      }
    if (!s.rail) return;
    // A ring of displaced air pulls away from the rails. Even looking
    // straight down the sight, the discharge has a visible circumference.
    const rr = 0.087 + 0.33 * t;
    for (let i = 0; i <= 19; i++) {
      const u = (TAU * i) / 19;
      b.copy(s.from)
        .addScaledVector(dir, 0.08 + t * 1.7)
        .addScaledVector(side, rr * Math.sin(u))
        .addScaledVector(up, rr * Math.cos(u));
      if (i) this.span(0.009, 0.14, 1.19, 3.1, power);
      a.copy(b);
    }
    a.copy(s.from);
    b.copy(s.to);
    this.span(s.charged ? 0.033 : 0.019, 1.77, 5, 6, power);
    this.span(s.charged ? 0.105 : 0.068, 0.041, 0.51, 1.7, power);
    // Decouple expansion from distance. A short shot visibly curls apart on
    // a shield and a hundred-metre shot still ends at the simulated impact.
    const length = a.distanceTo(b),
      turns = Math.min(5, length * 0.29),
      n = Math.min(52, Math.ceil(length * 4));
    const fade = Math.min(1, length * 0.24);
    for (let i = 1; i <= n; i++) {
      const u = i / n,
        angle = turns * u * TAU - 5 * t,
        r = fade * (0.052 + 0.16 * t) * Math.sin(u * Math.PI);
      if (i > 1) a.copy(b);
      b.lerpVectors(s.from, s.to, u)
        .addScaledVector(side, r * Math.sin(angle))
        .addScaledVector(up, r * Math.cos(angle));
      this.span(0.014, 0.63, 0.32, 2.82, power);
    }
  }

  private bloom(s: Streak, t: number) {
    // An expanding golden chrysanthemum of sparks. The spaced seed points
    // keep the centre readable once the initial flash has burned away.
    const n = s.charged ? 64 : 44,
      rise = t * (2 - t),
      drop = 0.85 * t * t;
    for (let i = 0; i < n; i++) {
      const y = ((i + 0.5) / n) * 2 - 1,
        r = Math.sqrt(1 - y * y),
        angle = 2.399963 * i;
      dir.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const fraction = 0.62 + 0.38 * (((i * 29) % 41) / 40),
        fade = 1 - t * (1.44 - 0.47 * fraction);
      const length = s.radius * fraction;
      a.copy(s.from).addScaledVector(dir, length * rise);
      a.y -= drop;
      b.copy(a).addScaledVector(dir, -Math.min(rise * length, (0.05 + 0.24 * fade) * length));
      b.y += 0.109 * t;
      this.span(s.charged ? 0.032 : 0.024, 3.8, i % 3 === 0 ? 0.2 : 1.32, i % 3 === 0 ? 0.12 : 0.053, fade * fade);
      b.copy(a).addScaledVector(dir, 0.064);
      this.span(0.044, 6, 2.34, 0.38, fade);
    }
  }

  /** The flight of the outer arc starts at the physical point of the blade. */
  private readonly tip = new T.Vector3();
  private hasTip = false;
  point(tip: T.Vector3) {
    this.tip.copy(tip);
    this.hasTip = true;
  }
  private join(power: number) {
    dir.subVectors(b, this.tip);
    const distance = dir.length();
    if (distance < 0.14 || distance > 3.1) return;
    dir.divideScalar(distance);
    gradient(dir);
    for (let i = 0; i < 9; i++) {
      const u = ((i * 5) % 9) / 9,
        fall = Math.sin(Math.PI * u),
        r = i % 2 ? -0.14 : 0.12;
      a.copy(this.tip)
        .addScaledVector(dir, u * distance)
        .addScaledVector(side, r * fall)
        .addScaledVector(up, Math.cos(i) * 0.053);
      b.copy(a)
        .addScaledVector(dir, distance * 0.1)
        .addScaledVector(side, 0.044 * (1 - 2 * u));
      this.span(0.014, 0.31, 1.43, 1.22, power * (1 - 0.65 * u));
    }
  }

  /** Carry the hiss of the polearm out to the move's reach. The innermost
   * trail is the real edge in FightView. These are glints on displaced air. */
  private gust(f: Fighter, hit: NonNullable<Fighter['act']>) {
    const { move: m, t, arc, yaw } = hit;
    if (!m.id.startsWith('guandao-')) return;
    const strike = stroke(m, t),
      end = m.wind + m.active;
    if (!strike || t > end + 0.11) return;
    const k = strike * strike * (3 - 2 * strike),
      fade = 1 - Math.max(0, t - end) / 0.11;
    const c = f.hero.pos,
      size = Math.min(1, k * 1.85),
      strength = fade * size;
    if (m.id === 'guandao-thrust') {
      axis.set(Math.sin(yaw), 0, Math.cos(yaw));
      gradient(axis);
      dir.copy(c);
      dir.y += 1.075;
      a.copy(dir).addScaledVector(axis, 1.99);
      b.copy(dir).addScaledVector(axis, 1.99 + (m.reach - 1.99) * size);
      this.span(0.028, 0.62, 2.8, 2.51, strength);
      // A collar of fine lines travelling behind the point.
      for (let i = 0; i < 12; i++) {
        const angle = (TAU * i) / 12 + k,
          r = 0.135 + 0.118 * k;
        a.copy(dir)
          .addScaledVector(axis, 1.51 + (m.reach - 1.92) * k)
          .addScaledVector(side, r * Math.sin(angle))
          .addScaledVector(up, r * Math.cos(angle));
        b.copy(dir)
          .addScaledVector(axis, 1.85 + (m.reach - 1.85) * k)
          .addScaledVector(side, r * 0.45 * Math.sin(angle))
          .addScaledVector(up, r * 0.45 * Math.cos(angle));
        this.span(0.009, 0.39, 1.41, 1.23, strength);
      }
      return;
    }
    const n = m.heavy ? 26 : 19,
      spread = (arc * Math.PI) / 180;
    for (let band = 0; band < (m.heavy ? 3 : 2); band++) {
      const radius = m.reach - band * 0.24,
        head = Math.max(0.001, k - 0.043 * band);
      for (let j = 0; j <= n; j++) {
        const u = head * Math.max(0.001, j / n),
          angle = yaw + spread * (u - 0.5);
        const z = m.heavy ? 1.22 - u * 0.39 : 2.11 - u * 1.61;
        b.set(c.x + Math.sin(angle) * radius, c.y + z + band * 0.041, c.z + Math.cos(angle) * radius);
        if (j > 0) {
          const light = strength * (j / n) ** 2;
          this.span(band ? 0.012 : 0.031, 0.36, 1.92, 1.6, light);
          if (!band) this.span(0.098, 0.038, 0.42, 0.31, light);
        }
        a.copy(b);
      }
      if (!band && this.hasTip) this.join(strength);
    }
  }

  draw(dt: number, f: Fighter, cam: SpringCamera, shots: readonly Shot[], combatCamera = true) {
    this.time += dt;
    this.arms.visible = combatCamera && f.fp > 0.5;
    // Keep the selected model through a camera cut so returning doesn't
    // replay the swap motion or interrupt a reload.
    const gun = f.ranged !== 'crossbow' && f.fp > 0.5 ? f.ranged : undefined;
    this.handBow.visible = !gun;
    if (this.armed !== gun) {
      if (this.armed && this.guns[this.armed]) this.guns[this.armed]!.visible = false;
      this.swap = f.fp > 0.99 && f.sights < 0.1 ? 0.135 : 0;
      this.armed = gun;
    }
    if (this.arms.visible) {
      const s = f.sights,
        lift = (f.fp - 1) * 0.5 - 19 * this.swap * this.swap;
      const { position, quaternion } = this.arms;
      quaternion.setFromEuler(euler.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'));
      if (!gun) {
        // Roll the latch into reach during the reload. Keep the bolt on
        // the centreline when sighted, including through camera recoil.
        const reload = Math.sin(Math.PI * f.reloading / WEAPONS.crossbow.reload);
        const low = 1 - s, kick = this.kick;
        v.set(.154 * low + .042 * reload,
          -.183 + .085 * s + lift - .063 * reload + .007 * kick,
          -.446 + .04 * s + .024 * kick);
        this.handBow.rotation.set(.032 + .038 * kick - .12 * reload,
          .088 * low + .18 * reload, -.079 * low - .62 * reload, 'YXZ');
      } else {
        const arm = (this.guns[gun] ??= new LongGun(gun, true, this.coat));
        if (!arm.parent) this.arms.add(arm);
        arm.visible = true;
        const reload = Math.sin((Math.PI * f.reloading) / WEAPONS[gun].reload);
        const hot = gun === 'firework',
          recoil = this.kick * (hot ? 1 : 0.7),
          low = 1 - s;
        const bob = Math.sin(this.time * 2.61) * 0.0019 * low;
        arm.drive(dt, f.charge, this.kick, reload);
        // The camera has its own upward kick. Give at the shoulder under
        // the long rails to keep the shot visible through the sight.
        const give = hot ? 0 : recoil * s;
        v.set(
          (hot ? 0.174 : 0.153) * low + 0.067 * reload,
          -(hot ? 0.128 : 0.104) - 0.074 * low + lift + bob + 0.035 * reload - 0.024 * give,
          -0.51 + 0.037 * recoil + 0.056 * s
        );
        arm.rotation.set(
          0.088 * recoil - 0.222 * give + 0.015 * reload + 0.039 * low,
          0.104 * low + 0.281 * reload,
          -0.73 * reload - 0.084 * low,
          'YXZ'
        );
      }
      position.copy(cam.eye).add(v.applyQuaternion(quaternion));
      if (gun) this.guns[gun]!.localToWorld(this.muzzle.set(0, gun === 'firework' ? 0.062 : 0.015, gun === 'firework' ? -0.737 : -0.928));
    }
    this.swap = Math.max(0, this.swap - dt);
    this.kick *= Math.exp(-dt * 12);
    this.light.count = 0;
    if (f.act?.weapon === 'guandao') this.gust(f, f.act);
    this.hasTip = false;
    for (const s of shots) if (s.weapon === 'firework') this.rocket(s);
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const s = this.marks[i],
        t = s.age / s.life;
      if (s.radius) this.bloom(s, t);
      else this.flash(s, t);
      if ((s.age += dt) >= s.life) this.marks.splice(i, 1);
    }
    this.light.visible = this.light.count > 0;
    if (this.light.count > 0) {
      this.light.instanceMatrix.needsUpdate = true;
      this.light.instanceColor!.needsUpdate = true;
    }
  }
}
