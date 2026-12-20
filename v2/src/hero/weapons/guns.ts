// The same working parts go on the back and under the lens. The bore points
// down -Z. The action has its own pivot for a third-turn drum or sliding rails.
import * as T from 'three/webgpu';
import { Fittings } from '../../cityscape/fixtures';
import type { RangedId } from '../../combat/data';
import { S, V3 as v } from '../../look/geo';
import { propMaterial } from '../../look/props';

export type Gun = Exclude<RangedId, 'crossbow'>;
export interface GunDress {
  coat?: number;
  cuff?: number;
  accent?: number;
}
const INK = 0x121c24,
  STEEL = 0x455260,
  BLUE = 0x223c4b,
  SILVER = 0xc3cdce;
const BRASS = 0xc1863e,
  GOLD = 0xefd493,
  RED = 0xa62b19,
  WOOD = 0x482316;
const metal = (g: Fittings, tint = STEEL) => g.hex(tint).surf(S.bareMetal);
const bronze = (g: Fittings, tint = BRASS) => g.hex(tint).surf(S.gold);

function ring(g: Fittings, z: number, r: number, wall: number, tint: number) {
  const p = [];
  for (let i = 0; i <= 20; i++) p.push(v(r * Math.cos((Math.PI * i) / 10), r * Math.sin((Math.PI * i) / 10), z));
  g.hex(tint).tube(p, wall, 6);
}

/** Laminated stock, brass heel plate and a leather-wrapped pistol grip. */
function stock(g: Fittings, ink: number, gilt: number) {
  g.hex(WOOD).surf(S.timber).box(0.064, 0.076, 0.152, 0, -0.033, 0.146);
  metal(g, INK).box(0.067, 0.079, 0.023, 0, -0.033, 0.234);
  bronze(g, gilt).box(0.065, 0.076, 0.008, 0, -0.033, 0.212);
  g.hex(ink).surf(S.lacquer).box(0.068, 0.063, 0.112, 0, -0.033, 0.144);
  g.at(0, -0.106, 0.062, 0, 0.24);
  metal(g, INK).box(0.051, 0.137, 0.056);
  for (let i = 0; i < 7; i++)
    g.hex(i % 2 ? 0x49281d : 0x653626)
      .surf(S.cloth)
      .box(0.056, 0.014, 0.061, 0, 0.05 - i * 0.016);
  bronze(g).box(0.061, 0.013, 0.065, 0, -0.064);
  g.pop();
  metal(g, STEEL).tube([v(0, -0.046, -0.053), v(0, -0.112, -0.038), v(0, -0.119, 0.046)], 0.007, 6);
  bronze(g, GOLD).tube([v(0, -0.061, -0.009), v(0, -0.092, -0.003), v(0, -0.1, -0.011)], 0.005, 6);
  // Bolt heads remain legible in silhouette along the rear sight.
  for (const side of [-1, 1]) {
    metal(g).box(0.012, 0.044, 0.108, side * 0.047, 0.007, 0.039);
    for (const z of [0.008, 0.063]) {
      bronze(g, gilt).drum(0.009, 0.009, 0.01, 10, 0.054 * side, 0.011, z, 'x');
      metal(g, INK).box(0.004, 0.002, 0.011, 0.059 * side, 0.011, z);
    }
  }
}

function launcher(g: Fittings, moving: Fittings, accent: number) {
  // An enamel receiver built round a three-tube firework drum.
  g.hex(RED).surf(S.lacquer).drum(0.085, 0.071, 0.218, 18, 0, 0, -0.017, 'z');
  metal(g, INK).drum(0.069, 0.073, 0.03, 18, 0, 0, 0.105, 'z');
  for (const z of [-0.115, -0.057, 0.049, 0.086, 0.12]) {
    const r = z < 0 ? 0.088 : z > 0.116 ? 0.075 : 0.08;
    bronze(g, z === 0.049 ? accent : BRASS).drum(r, r, 0.012, 20, 0, 0, z, 'z');
  }
  // A pair of engraved scales. The broad ivory lozenges are the loaded
  // chambers, the narrow ticks mark how far to turn the indexing collar.
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      g.at(0, 0, -0.066 + 0.014 * i, 0, 0, side * (0.82 + 0.079 * Math.cos(i * 0.78)));
      g.at(0, 0.084 - i * 0.0006, 0, 0, side * 0.42);
      g.hex(i % 3 === 0 ? GOLD : BRASS)
        .surf(S.lacquer)
        .box(i % 3 === 0 ? 0.03 : 0.017, 0.004, 0.004);
      g.pop().pop();
    }
  // Three hot lamps nested inside radial vents on the breech cap.
  for (let i = 0; i < 12; i++) {
    g.at(0, 0, 0.123, 0, 0, (i * Math.PI) / 6);
    metal(g, INK).box(0.012, 0.034, 0.009, 0, 0.046, 0);
    bronze(g, GOLD).box(0.004, 0.027, 0.007, 0, 0.05, 0.004);
    g.pop();
  }
  bronze(g).drum(0.032, 0.036, 0.014, 16, 0, 0, 0.132, 'z');
  g.hex(INK).surf(S.lacquer).drum(0.027, 0.027, 0.009, 16, 0, 0, 0.142, 'z');
  for (let i = 0; i < 3; i++)
    g.surf(S.emissive)
      .color(3.1, 0.48, 0.054)
      .box(0.008, 0.014, 0.003, 0.014 * (i - 1), 0.002, 0.148);
  metal(g, INK).drum(0.038, 0.038, 0.62, 12, 0, 0, -0.405, 'z');
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const m = moving.at(0, 0, -0.406, 0, 0, a);
    m.at(0, 0.049, 0);
    m.hex(i === 2 ? 0x91211e : 0xb82e1b)
      .surf(S.lacquer)
      .drum(0.04, 0.041, 0.539, 14, 0, 0, 0, 'z');
    bronze(m).drum(0.049, 0.042, 0.062, 14, 0, 0, -0.282, 'z');
    metal(m, INK).drum(0.041, 0.041, 0.012, 14, 0, 0, -0.314, 'z');
    for (const z of [-0.26, -0.184, -0.146, 0.127, 0.196, 0.25]) bronze(m, z === -0.146 ? accent : BRASS).drum(0.043, 0.043, 0.013, 14, 0, 0, z, 'z');
    m.hex(0x632417).surf(S.cloth).drum(0.045, 0.045, 0.063, 12, 0, 0, 0.044, 'z');
    for (let j = 0; j < 5; j++)
      m.hex(j % 2 ? RED : 0xef9b4b)
        .surf(S.cloth)
        .drum(0.046, 0.046, 0.004, 12, 0, 0, 0.018 + j * 0.013, 'z');
    for (const side of [-1, 1]) bronze(m, GOLD).box(0.0037, 0.005, 0.187, 0.021 * side, 0.035, -0.058);
    m.surf(S.emissive).color(2.72, 0.31, 0.042).box(0.011, 0.005, 0.081, 0, 0.04, -0.068);
    m.pop().pop();
  }
  // A long guard slopes down from the fixed sight, clear of the drum.
  for (const sign of [-1, 1]) {
    metal(g, INK).tube(
      [v(sign * 0.057, -0.019, 0.036), v(sign * 0.1, -0.034, -0.194), v(sign * 0.097, -0.046, -0.546), v(sign * 0.073, -0.051, -0.657)],
      0.012,
      7
    );
    bronze(g).tube([v(sign * 0.073, -0.014, 0.021), v(sign * 0.106, -0.029, -0.197), v(sign * 0.105, -0.044, -0.526)], 0.004, 5);
  }
  g.hex(WOOD).surf(S.timber).box(0.072, 0.041, 0.161, 0, -0.117, -0.339);
  for (const z of [-0.295, -0.38]) bronze(g).box(0.079, 0.042, 0.009, 0, -0.117, z);
  g.at(0, 0.128, -0.031);
  ring(g, 0, 0.031, 0.0034, BRASS);
  g.surf(S.emissive).color(3, 0.73, 0.08).box(0.0018, 0.01, 0.0018, 0, -0.022, 0);
  g.pop();
  bronze(g).box(0.014, 0.035, 0.01, 0, 0.097, -0.032);
}

function rail(g: Fittings, moving: Fittings, accent: number) {
  // Independently sprung paired rails, with copper windings under ceramic
  // shoes and a cold strip along each inside edge.
  metal(g, INK).box(0.114, 0.104, 0.28, 0, -0.001, -0.038).box(0.052, 0.058, 0.764, 0, -0.022, -0.49);
  g.hex(BLUE).surf(S.lacquer).box(0.118, 0.071, 0.227, 0, 0.002, -0.032);
  for (const side of [-1, 1]) {
    const x = side * 0.048;
    metal(moving).box(0.028, 0.045, 0.711, x, 0.021, -0.51);
    metal(moving, SILVER).box(0.006, 0.031, 0.72, 0.035 * side, 0.023, -0.509);
    moving
      .surf(S.emissive)
      .color(0.072, 2.4, 4)
      .box(0.006, 0.005, 0.663, 0.038 * side, 0.046, -0.531);
    for (let j = 0; j < 5; j++) {
      const z = -0.211 - 0.125 * j;
      metal(g, BLUE).box(0.053, 0.078, 0.064, x, 0.004, z);
      for (let i = -2; i <= 2; i++) bronze(g, i === 0 ? accent : 0xa56139).box(0.058, 0.084, 0.007, x, 0.006, z + i * 0.012);
      metal(g, INK).box(0.047, 0.012, 0.081, x, 0.051, z);
      g.surf(S.emissive).color(0.056, 0.87, 1.47).box(0.022, 0.004, 0.052, x, 0.058, z);
    }
    metal(moving, SILVER).box(0.028, 0.063, 0.104, x, 0.021, -0.875);
    for (const z of [-0.898, -0.871, -0.84]) metal(moving, INK).box(0.006, 0.032, 0.011, side * 0.063, 0.021, z);
    g.hex(0x385261)
      .surf(S.lacquer)
      .box(0.018, 0.084, 0.147, side * 0.067, -0.012, -0.016);
    for (let i = 0; i < 4; i++) {
      const z = 0.016 - i * 0.023;
      g.at(side * 0.078, -0.003, z, 0, -0.36);
      metal(g, INK).box(0.009, 0.051, 0.014);
      g.surf(S.emissive).color(0.014, 1.3, 2.5).box(0.01, 0.048, 0.005);
      g.pop();
    }
  }
  // The central cell runs through the two rails.
  g.surf(S.emissive).color(0.034, 2.2, 4.2).drum(0.014, 0.014, 0.677, 10, 0, 0.013, -0.53, 'z');
  for (const z of [-0.235, -0.376, -0.526, -0.684, -0.814]) metal(g).box(0.046, 0.007, 0.012, 0, 0.038, z);
  metal(g).box(0.086, 0.039, 0.222, 0, -0.059, -0.332);
  for (let i = 0; i < 9; i++)
    g.hex(INK)
      .surf(S.rubber)
      .box(0.089, 0.014, 0.009, 0, -0.079, -0.427 + i * 0.024);
  // Hollow reflex sight with a narrow upper bar and luminous datum marks.
  metal(g, INK).box(0.075, 0.018, 0.139, 0, 0.06, -0.093);
  for (const s of [-1, 1]) {
    g.at(0.036 * s, 0.098, -0.051, 0, 0, s * 0.135);
    metal(g, BLUE).box(0.008, 0.077, 0.039);
    bronze(g, accent).box(0.009, 0.009, 0.038, 0, 0.017);
    g.surf(S.emissive).color(0.1, 1.9, 3).box(0.006, 0.01, 0.003, 0, 0.008, 0.021);
    g.pop();
  }
  metal(g).box(0.068, 0.007, 0.037, 0, 0.136, -0.051);
  // Shoulder of the receiver. A milled edge and an oxidised strip make
  // the breech readable even out of the sun.
  for (const side of [-1, 1]) {
    g.hex(0x678899)
      .surf(S.lacquer)
      .box(0.005, 0.008, 0.254, 0.048 * side, 0.039, -0.033);
    g.hex(0xa8643e).box(0.015, 0.017, 0.162, 0.063 * side, 0.027, -0.018);
    for (let i = 0; i < 7; i++) metal(g, STEEL).box(0.019, 0.021, 0.008, 0.063 * side, 0.027, 0.052 - i * 0.022);
    g.hex(0x8da7a2)
      .surf(S.lacquer)
      .box(0.009, 0.005, 0.11, 0.028 * side, 0.044, 0.041);
    for (let i = 0; i < 3; i++) bronze(g).drum(0.006, 0.006, 0.005, 8, 0.045 * side, 0.044, 0.081 - i * 0.033);
  }
  metal(g, BLUE).box(0.067, 0.033, 0.017, 0, 0.029, 0.104);
  for (let i = 0; i < 4; i++)
    g.surf(S.emissive)
      .color(0.08, 1.93, 2.8)
      .box(0.009, 0.021, 0.002, (i - 1.5) * 0.015, 0.029, 0.114);
}

// A trigger hand and a supporting palm. The wrapped fingers bend round the
// grips. Forearms fall away from the eye so neither wrist clips the lens.
function hands(trigger: Fittings, support: Fittings, dress: GunDress) {
  const finger = 0xb9805c,
    nail = 0xd9ae8c,
    hide = 0x40291e,
    coat = dress.coat ?? 0x1b2d50;
  const hand = (g: Fittings, side: number, x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    const front = side === -1;
    g.at(x, y, z);
    g.hex(hide).surf(S.cloth).sphere(0.045, 0, 0, 0, 10, 8, 1.16, 0.76, 1.1);
    for (let i = 0; i < 4; i++) {
      const row = 0.027 - i * 0.02,
        k = front ? 0.013 * (i - 1) : 0.004 * i;
      const a = v(-0.009 * side, row, -0.023 + k),
        b = v(-0.025 * side, row, -0.043 + k);
      const c = v(-0.055 * side, row - 0.005, -0.042 + k),
        end = v(-0.075 * side, row - 0.008, -0.026 + k);
      if (!front && !i) {
        b.set(-0.018, 0.027, -0.041);
        c.set(-0.025, 0.024, -0.063);
        end.set(-0.04, 0.021, -0.07);
      }
      g.hex(hide).tube([a, b], 0.012, 8, true);
      g.hex(finger)
        .tube([b, c, end], 0.0092 - 0.0004 * i, 8, true)
        .sphere(0.009, end.x, end.y, end.z, 8, 5);
      g.hex(nail).sphere(0.0055, end.x - 0.003 * side, end.y, end.z - 0.003, 7, 4, 1.2, 0.65, 1.11);
    }
    const thumb = [v(0.013 * side, 0.008, 0.026), v(0.008 * side, 0.037, 0.012), v(-0.003 * side, 0.054, -0.024), v(-0.013 * side, 0.056, -0.043)];
    if (!front) {
      g.hex(hide).tube(thumb.slice(0, 2), 0.019, 8);
      g.hex(finger)
        .tube(thumb.slice(1), 0.014, 8, true)
        .sphere(0.013, -0.013 * side, 0.056, -0.043, 8, 5);
      g.hex(nail).sphere(0.008, -0.008 * side, 0.065, -0.04, 8, 5, 0.45, 0.98, 1.33);
    }
    if (front) {
      const leather = -0.029;
      // The open thumb rides the side of the shroud, clear of the rails.
      const arc = [v(-0.019, 0.013, 0.006), v(leather, 0.04, 0.009), v(leather, 0.071, -0.008), v(leather + 0.006, 0.081, -0.032)];
      g.hex(hide).surf(S.cloth).tube(arc.slice(0, 3), 0.019, 9, true);
      g.hex(finger)
        .tube(arc.slice(2), 0.014, 8, true)
        .sphere(0.013, leather + 0.006, 0.081, -0.032, 8, 6);
      g.hex(nail).sphere(0.008, leather - 0.004, 0.086, -0.027, 8, 6, 0.46, 0.94, 1.24);
      for (let i = 0; i < 3; i++)
        g.hex(i === 1 ? 0x976d44 : 0x281d16)
          .surf(S.cloth)
          .drum(0.045, 0.047, 0.006, 11, -0.002, 0.008, 0.009 + i * 0.009, 'z');
    }
    const direction = v(dx, dy, dz).normalize();
    const matrix = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(v(0, 1, 0), direction));
    g.push(matrix);
    g.hex(0x361e13).surf(S.lacquer).drum(0.037, 0.054, 0.15, 12, 0, 0.093, 0);
    for (let i = 0; i < 5; i++) {
      g.at(0, 0.06 + i * 0.021, 0, 0, 0.117);
      g.hex(i % 2 ? 0x503522 : 0x301b13)
        .surf(S.cloth)
        .drum(0.044 + i * 0.002, 0.045 + i * 0.002, 0.018, 12);
      g.pop();
    }
    bronze(g, dress.cuff ?? BRASS).drum(0.055, 0.057, 0.014, 14, 0, 0.149);
    g.hex(coat).surf(S.cloth).drum(0.061, 0.085, 0.29, 13, 0, 0.296, 0);
    for (let i = 0; i < 5; i++) {
      g.at(0, 0.183 + i * 0.045, 0, 0, -0.164 + i * 0.09);
      g.hex(coat).drum(0.068 + i * 0.004, 0.071 + i * 0.004, 0.021, 11);
      g.pop();
    }
    g.pop().pop();
  };
  hand(trigger, 1, 0.044, -0.092, 0.066, 0.51, -0.59, 0.59);
  hand(support, -1, 0, 0, 0, -0.77, -0.27, 0.56);
}

export class LongGun extends T.Group {
  readonly frame: T.Mesh;
  readonly support?: T.Mesh;
  readonly action: T.Mesh;
  readonly lamp: T.Mesh;
  private third = 0;
  private target = 0;
  constructor(
    readonly kind: Gun,
    firstPerson = false,
    dress: GunDress = {}
  ) {
    super();
    this.name = kind;
    const fixed = new Fittings(),
      moving = new Fittings(),
      live = new Fittings();
    const fire = kind === 'firework',
      accent = dress.accent ?? (fire ? GOLD : 0x92c3bf);
    stock(fixed, fire ? RED : BLUE, accent);
    if (fire) launcher(fixed, moving, accent);
    else rail(fixed, moving, accent);
    if (firstPerson) {
      const hand = new Fittings();
      hands(fixed, hand, dress);
      this.support = new T.Mesh(hand.build(), propMaterial());
      this.add(this.support);
    }
    this.frame = new T.Mesh(fixed.build(), propMaterial());
    this.action = new T.Mesh(moving.build(), propMaterial());
    live.surf(S.emissive);
    if (fire) live.color(4.1, 1.09, 0.083).box(0.05, 0.003, 0.004, 0, 0, 0);
    else live.color(0.17, 2.65, 4.11).box(0.061, 0.004, 0.004);
    this.lamp = new T.Mesh(live.build(), propMaterial());
    this.lamp.position.set(0, fire ? 0.039 : 0.052, fire ? 0.139 : 0.109);
    this.lamp.visible = false;
    this.add(this.frame, this.action, this.lamp);
    this.frame.castShadow = this.action.castShadow = !firstPerson;
    if (firstPerson) this.traverse(o => (o.frustumCulled = false));
    this.drive(0, 0, 0, 0);
  }
  fire() {
    if (this.kind === 'firework') this.target += (Math.PI * 2) / 3;
  }
  drive(dt: number, energy: number, recoil: number, reload: number) {
    if (this.kind === 'firework') {
      this.third += (this.target - this.third) * (1 - Math.exp(-dt * 15));
      this.action.rotation.z = this.third - 0.76 * reload;
      this.action.position.z = -(0.052 * reload + 0.014 * recoil);
    } else {
      this.action.position.z = 0.087 * recoil + 0.064 * reload - 0.027 * energy;
    }
    // Slide down to the breech, pull the bolt and shoulder the weapon again.
    if (this.support) {
      const fire = this.kind === 'firework';
      this.support.position.set(
        (fire ? -0.089 : -0.066) - 0.022 * reload,
        (fire ? -0.084 : -0.061) + 0.043 * reload,
        -0.312 + 0.215 * reload + 0.026 * recoil
      );
      // The stock rolls into the crook of the hand. Keep the elbow low.
      this.support.rotation.z = 1.04 * reload;
    }
    this.lamp.visible = energy > 0.018;
    this.lamp.scale.x = Math.max(0.01, energy);
  }
  release() {
    this.removeFromParent();
    this.support?.geometry.dispose();
    for (const m of [this.frame, this.action, this.lamp]) m.geometry.dispose();
  }
}
