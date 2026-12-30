// An old woman is bringing her bird back from the market. It startles
// on the first word, lands and answers in the gap before the next.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { clamp, smooth } from '../core/rng';
import { STRAPS } from '../look/kit/car';
import { Shape, type V3 } from '../look/parts/shape';
import { BLUE_RIM, BRASS } from '../look/things/make';
import { birdCage } from '../look/things/market';
import { CANARY_GAP } from '../sound/calls';
import { colour, Plumage } from './plumage';

interface Ride {
  readonly camera: THREE.PerspectiveCamera;
  readonly hero: { readonly pos: Vec };
  readonly scene: THREE.Scene;
  cityOf?(p: Vec): Vec;
  sound?(id: string, at?: Vec): void;
}
const DROP = .03, BAR = -.39 - DROP, HOP = .19, ANSWER = .5;
const hook = { x: -STRAPS.x, y: STRAPS.y, z: -STRAPS.at(STRAPS.free) };

function hanging(): THREE.BufferGeometry {
  const s = new Shape();
  // The top ring closes over the 30 mm rail. A second link goes
  // through both that ring and the cage's existing small brass hook.
  for (let i = 0; i < 2; ++i) {
    const loop = Array.from({ length: 13 }, (_, j): V3 => {
      const a = j * Math.PI / 6, x = Math.cos(a), y = Math.sin(a);
      return i ? [0, -.026 + .0086 * y, .011 * x] : [.021 * x, .021 * y - .0028, 0];
    });
    s.tube(loop, .0032, BRASS, 5);
  }
  s.at([-.007, -DROP, 0], 0, () => {
    birdCage(s, { seed: 15, bird: 'none' });
    for (const sign of [-1, 1]) {
      const lip = Array.from({ length: 10 }, (_, j): V3 => {
        const a = j * Math.PI * 2 / 9;
        return [sign * .16 * .82 + .019 * Math.cos(a), -.402, -.03 + .019 * Math.sin(a)];
      });
      s.tube(lip, .002, BLUE_RIM, 3);
    }
  });
  return colour(s);
}

export class Canary {
  private readonly material = new THREE.MeshStandardNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .57 });
  readonly group = new THREE.Mesh(hanging(), this.material);
  private readonly plumage = new Plumage(this.material);
  readonly bird = this.plumage.mesh;
  readonly at = new THREE.Vector3();
  private clock = 0;
  private jump = -1;
  private sang = -1;
  private previous?: number;
  private speed = 0;
  private rate = 0;
  constructor(private readonly game: Ride) {
    this.group.name = 'a bamboo cage by the old woman';
    this.group.position.copy(hook);
    this.group.add(this.bird);
    this.group.receiveShadow = this.bird.receiveShadow = true;
    game.scene.add(this.group);
    this.tick(0, null);
  }

  tick(dt: number, officer: number | null): void {
    this.clock += dt;
    const { game, group, bird, clock } = this;
    // A .36 m pendulum turns under acceleration of the train. A jump
    // in the car's position at restart is not a physical impulse.
    const z = game.cityOf?.(hook).z ?? hook.z;
    const v = dt > 0 && this.previous !== undefined ? (z - this.previous) / dt : 0;
    this.previous = z;
    if (dt > .1 || Math.abs(v) > 24) this.speed = this.rate = group.rotation.x = 0;
    else {
      this.rate += clamp(v - this.speed, -.053, .053) / .36;
      this.speed = v;
      // The links bind progressively near the ends of their travel.
      const angle = group.rotation.x;
      this.rate -= dt * (9.81 / .36 * Math.sin(angle) + 2.12 * this.rate + 1700 * angle ** 3);
      group.rotation.x += this.rate * dt;
    }
    if (officer !== null && officer >= .11 && this.jump < 0) this.jump = clock;
    const t = this.jump < 0 ? -1 : clock - this.jump, air = clamp(t - .09, 0, HOP);
    const across = air / HOP;
    bird.position.set(-.048 + .08 * across, BAR + 4.905 * air * (HOP - air), .02);
    const crouch = smooth(0, .06, t) * (1 - smooth(.06, .11, t)) + smooth(.255, .294, t) * (1 - smooth(.294, .39, t));
    bird.scale.y = 1 - .22 * crouch + .012 * Math.sin(14 * clock);
    // A little recoil to the left on takeoff and a diminishing return.
    group.rotation.z = -.014 * Math.sin(5.2 * Math.max(0, t)) * Math.exp(-Math.max(0, t));
    this.at.copy(bird.position).y += .094 * bird.scale.y;
    this.at.applyEuler(group.rotation).add(group.position);
    if (t >= .09 && t - dt < .09) game.sound?.('cage-wings', game.cityOf?.(this.at) ?? this.at);
    if (this.sang < 0 && officer !== null && officer >= ANSWER) {
      this.sang = clock;
      game.sound?.('cage-chirp', game.cityOf?.(this.at) ?? this.at);
    }
  }

  /** Suppress a foreground cage by the same rule as the people on the benches. */
  draw(walking: boolean): void {
    const { camera, hero } = this.game, eye = camera.position, d = eye.distanceTo(this.at);
    const dx = hero.pos.x - eye.x, dz = hero.pos.z - eye.z;
    const k = clamp(((this.at.x - eye.x) * dx + (this.at.z - eye.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const near = walking && Math.hypot(this.at.x - eye.x - dx * k, this.at.y - eye.y - (hero.pos.y + 1.1 - eye.y) * k, this.at.z - eye.z - dz * k) < .46;
    if (!(this.group.visible = d < 16 && !near)) return;
    const { clock } = this, since = this.jump < 0 ? -1 : clock - this.jump, note = this.sang < 0 ? -1 : clock - this.sang;
    const chirp = (t: number) => Math.sin(Math.PI * clamp(t / .115, 0, 1));
    const flap = smooth(.04, .12, since) * (1 - smooth(.26, .34, since)) * (.61 + .36 * Math.sin(59 * since));
    const turn = .58 * Math.tanh(5 * Math.sin(3.4 * clock + .9 * Math.sin(2 * clock)));
    const still = smooth(0, .09, since) * (1 - smooth(.72, .89, since));
    this.plumage.pose(.28 + turn * (1 - still), .09 * Math.sin(8 * clock) - .15 * still, chirp(note) + chirp(note - CANARY_GAP), flap);
  }

  stop(): void {
    this.group.removeFromParent();
    this.group.geometry.dispose();
    this.bird.geometry.dispose();
    this.material.dispose();
  }
}
