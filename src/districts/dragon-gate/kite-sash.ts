// From the umbrella to the belt and up the shop's line. These are
// render poses. The real catch, saved ownership and peg never move.
import { STRING } from './kite-paper';
import { Vector3 } from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { angDiff, lerp, smooth } from '../../core/rng';
import type { KitePose, Silk } from '../../zone/neighbourhood/dragon-gate/silk';

const { atan2, cos, sin } = Math;
const loop = .51;

export class Parcel implements KitePose {
  readonly at = new Vector3();
  readonly normal = new Vector3();
  readonly right = new Vector3();
  readonly up = new Vector3();
  readonly tail: Vector3[];
  readonly silk: Silk;
  private readonly peg = new Vector3();
  private readonly belt = new Vector3();
  private readonly foot = new Vector3();
  private readonly axis = new Vector3();
  readonly home = false;
  readonly held = false;
  phase = 0;
  flutter = 0;
  size = 0;
  pleat = 0;
  private readonly line = Array.from({ length: STRING + 1 }, () => new Vector3());
  cord?: readonly Vector3[];
  constructor(p: KitePose) {
    this.silk = p.silk;
    this.tail = p.tail.map(() => new Vector3());
  }

  show(game: Game, p: KitePose, time: number | null, clock: number): KitePose {
    if (time === null || time >= 1.08 || (p.held && p.size >= .98)) return p;
    const { hero, him } = game, hips = him.bones?.[him.rig.id.hips];
    if (!hips || (!time && !p.held && !him.group.visible)) return p;
    const side = this.silk === 'red' ? -1 : 1;
    const rest = p.held ? smooth(.98, .28, p.size) : 1;
    const pull = p.home ? smooth(.07, .76, time) : 0;
    const wide = p.home ? smooth(.39, .96, time) : 0;
    this.phase = clock * 6 + side;
    this.flutter = .016 * sin(this.phase);
    this.pleat = rest * (1 - wide);
    this.size = lerp(p.size, lerp(.398,.84,wide), rest);

    // The loop follows the actual hip through turns, crouching and climbing.
    hips.localToWorld(this.belt.set(side * .24, .077, -.221));
    const root = this.at.copy(this.belt);
    this.cord = undefined;
    if (p.home) {
      this.peg.copy(p.at).addScaledVector(p.up, loop * p.size);
      // If the peg is over the far shoulder, bring the line
      // around his coat instead of pulling the knot through him.
      const { x, z } = hero.pos, a = this.belt, b = this.peg;
      const angle = atan2(a.x - x, a.z - z);
      const turn = angDiff(angle,atan2(b.x - x,b.z - z));
      const start = Math.hypot(a.x - x,a.z - z), end = Math.hypot(b.x - x,b.z - z);
      const around = smooth(.54,1.22,Math.abs(turn));
      const high = lerp(a.y,b.y,smooth(.05,.65,time)) + .036 * sin(Math.PI * pull);
      for (let i = 0; i <= STRING; i++) {
        const f = i / STRING, k = lerp(pull,1,f);
        const pos = this.line[i]!.lerpVectors(a,b,k);
        const yaw = angle + turn * (1 - (1 - k) ** 2);
        const radius = lerp(start,end,k) + .114 * sin(Math.PI * k);
        pos.x = lerp(pos.x,x + radius * sin(yaw),around);
        pos.z = lerp(pos.z,z + radius * cos(yaw),around);
        pos.y = lerp(high,b.y,f) - .054 * f * (1 - f) * (1 - pull);
      }
      root.copy(this.line[0]!);
      if (pull < 1) this.cord = this.line;
    } else if (!p.held) {
      hips.localToWorld(this.peg.set(side * .154,.077,-.126));
      for (let i = 0; i <= STRING; i++) this.line[i]!.lerpVectors(this.belt,this.peg,i / STRING);
      this.cord = this.line;
    }

    // Turn the lacquer outwards. The head travels first, then the
    // spar opens and the last few wraps of ribbon fall away below it.
    const across = this.axis.setFromMatrixColumn(hips.matrixWorld,2);
    const yaw = atan2(-across.x,-across.z) - side * .24;
    const other = atan2(p.normal.x, p.normal.z);
    const angle = yaw + angDiff(yaw,other) * (1 - rest * (1 - pull));
    const lag = .15 + Math.min(.44, Math.hypot(hero.vel.x, hero.vel.z) * .035);
    this.normal.set(sin(angle), lag * this.pleat, cos(angle)).normalize();
    this.right.set(cos(angle), 0, -sin(angle));
    this.up.crossVectors(this.normal,this.right)
      .applyAxisAngle(this.normal, this.pleat * (.07 * side + .05 * sin(this.phase)));
    const match = p.home ? wide : 1 - rest;
    this.up.lerp(p.up,match).normalize();
    this.normal.lerp(p.normal,match).normalize();
    this.right.crossVectors(this.up,this.normal).normalize();
    this.up.crossVectors(this.normal,this.right);
    root.addScaledVector(this.up, -loop * this.size);
    if (rest < 1) {
      root.lerp(p.at, 1 - rest);
      // The caught rib is opposite the loop on his belt. Bring the folded
      // wings past that shoulder and round his back, clear of his face.
      const arc = sin(Math.PI * rest);
      this.axis.setFromMatrixColumn(hips.matrixWorld, 0).setY(0).normalize();
      root.addScaledVector(this.axis, -side * .46 * arc);
      this.axis.setFromMatrixColumn(hips.matrixWorld, 2).setY(0).normalize();
      root.addScaledVector(this.axis, -.49 * arc);
    }

    const foot = this.foot.copy(root).addScaledVector(this.up,-loop * this.size);
    const loose = p.home ? smooth(.69,1.08,time) : 1 - rest;
    for (let i = 0; i < this.tail.length; i++) {
      const f = i / (this.tail.length - 1), knot = this.tail[i]!.copy(foot);
      knot.y -= this.size * f * lerp(.65,1.3,wide);
      knot.addScaledVector(this.normal, this.pleat * f * lag * .32);
      knot.addScaledVector(this.right, .024 * f * sin(this.phase - 1.9 * f));
      if (loose) knot.lerp(this.axis.subVectors(p.tail[i]!,p.tail[0]!).add(foot), loose);
    }
    return this;
  }
}
