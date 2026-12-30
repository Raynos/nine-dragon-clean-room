// Movable parts stay in the same batch as the main dragon. They use no extra light pools.
import { Matrix4, Vector3 } from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Shape } from '../../look/parts/shape';
import { gateAt, type Day } from '../../zone/neighbourhood/dragon-gate/day';
import { FRUIT, HANDLE, PARADE, SILK, TORN, stops } from '../../zone/neighbourhood/dragon-gate/orders';
import { PIECE } from './dragon-look';
import type { Moves } from './dragon';
import * as form from './repair';
import { LAST, Shift, shiftAt } from './shift';

class Part {
  readonly m = new Matrix4();
  constructor(readonly shape: Shape) { this.hide(); }
  hide(): void { this.m.makeScale(.00001, .00001, .00001).setPosition(1, 248, 124); }
  put(x: number, y: number, z: number, yaw = 0): Matrix4 { return this.m.makeRotationY(yaw).setPosition(x, y, z); }
  readonly at = (_: number, to: Matrix4) => { to.copy(this.m); };
}
// A bound mover defaults to hidden when the crowd had no carrier to pose.
const hidden = new Matrix4().makeScale(.00001, .00001, .00001).setPosition(1, 248, 124);
class Held extends Part {
  send?: (matrix: Matrix4) => void;
  follow(send: (matrix: Matrix4) => void): () => void {
    this.send = send;
    return () => { if (this.send === send) delete this.send; };
  }
  override readonly at = (_: number, to: Matrix4) => { to.copy(this.send ? hidden : this.m); };
}
const pi = Math.PI;

export class SquareDay {
  readonly crew = new Shift();
  readonly head: Part;
  readonly jaw: Part;
  readonly crest = new Part(form.crown());
  readonly shadow = new Part(form.crown(true));
  readonly screen = new Part(form.screen());
  readonly pole = new Part(form.pole());
  readonly post = new Part(form.upright());
  readonly frame = new Part(form.trestles());
  readonly toys = new Part(form.copies());
  readonly counter = new Part(form.stand());
  readonly hatch = new Part(form.hatch());
  readonly netFruit = new Part(form.fruit(2, true));
  readonly oranges = new Part(form.fruit(3));
  readonly paper = new Part(form.fruit(1));
  readonly handle = new Part(form.handle());
  readonly stitch = new Part(form.tabs());
  readonly sleeve = new Part(form.sleeve());
  readonly bill = new Part(form.programme());
  readonly cord = new Part(form.suspension());
  readonly kettle = new Held(form.kettle());
  readonly broom = new Held(form.broom());
  readonly stool = new Part(form.stool());
  readonly cart = new Part(form.cart());
  readonly wheel = new Part(form.wheels());
  readonly first = new Part(form.buns(5));
  readonly last = new Part(form.buns(1));
  readonly movers: Part[];
  private readonly scale = new Vector3();
  private readonly scratch = new Matrix4();
  private readonly group: Part[];
  constructor(dragon: Moves) {
    // The wrist has already followed the body through its turn, gait and idle pose.
    // The upper grip is .04 m to the left on the horizontal part of the handle.
    this.crew.seven.inHands = ({ doll, group }) => {
      const hand = doll.wp[doll.rig.id.handL]!, yaw = group.rotation.y;
      const c = Math.cos(yaw), s = Math.sin(yaw), p = group.position;
      const x = hand.x * group.scale.x - .04, z = hand.z * group.scale.z;
      this.kettle.send?.(this.kettle.put(p.x + c*x + s*z, p.y + hand.y * group.scale.y - .28, p.z + c*z - s*x, yaw));
    };
    this.crew.sweep.inHands = ({ doll, group }) => {
      const { x, y, z } = group.position, { H, sole } = doll.rig.m;
      // Same stature as the two grips in dragon.ts. Leave the broom tips on the stone.
      this.broom.send?.(this.broom.put(x, y, z, group.rotation.y + this.crew.stroke)
        .scale(this.scale.setScalar((H + sole) / 1.7).multiply(group.scale)));
    };
    this.head = new Part(dragon.movers[PIECE.head]!.shape);
    this.jaw = new Part(dragon.movers[PIECE.jaw]!.shape);
    this.group = [this.head, this.jaw, this.crest, this.pole, this.post, this.frame];
    this.movers = [...this.group, this.shadow, this.screen, this.toys, this.counter, this.hatch,
      this.netFruit, this.oranges, this.paper, this.handle, this.stitch, this.cart, this.wheel, this.first, this.last,
      this.sleeve, this.bill, this.cord, this.kettle, this.stool, this.broom];
    // The front of the hatch is clear of the arrow. The rail half a metre away remains passable.
    this.hatch.put(6.6, 231.55, 120.72);
    this.screen.put(-1.61, 250, 132.79);
    this.counter.put(7.52, 226, 108.69);
    this.stitch.put(-10.47, 253.66, 94.4);
    this.stool.put(LAST.x, 250.03, LAST.z);
  }
  begin(game: Game): () => void {
    const stop = this.crew.begin(game.scene);
    this.tick(game, 0);
    return () => {
      stop(); this.crew.live.length = 0;
      // The renderer can keep the district to draw it for another visit.
      for (const part of [...this.group, this.paper, this.toys, this.cart, this.wheel, this.first, this.last,
        this.shadow, this.cord, this.handle, this.bill, this.sleeve, this.netFruit, this.oranges, this.kettle, this.broom]) part.hide();
    };
  }
  tick(game: Game, dt: number): void {
    const day = gateAt(game.scene);
    if (!day) return;
    const p = game.hero.pos, { life, time, cartAt: c } = day;
    this.crew.tick(day, p, dt, game.hero.st === 'glide' && !game.hero.grounded ? game.hero.vel : undefined);
    const { sweep } = this.crew;
    this.broom.put(sweep.pos.x, sweep.pos.y, sweep.pos.z, sweep.facing + this.crew.stroke);
    const { seven } = this.crew, pot = seven.facing;
    this.kettle.put(seven.pos.x + Math.sin(pot) * .33, seven.pos.y + .9, seven.pos.z + Math.cos(pot) * .33, pot);
    const sale = life.read(FRUIT), yaw = game.hero.facing;
    if (sale?.load && !sale.result)
      this.netFruit.put(p.x + Math.sin(yaw) * .44, p.y + .95, p.z + Math.cos(yaw) * .44, yaw);
    else if (sale?.result && day.now - sale.updated < 30) this.netFruit.put(7.52, 226.94, 108.57);
    else this.netFruit.put(5.07, 232.55, 120.78, .1);
    this.sleeve.put(-23.23, 251.03, stops.tailor.z, Math.sin(time * 2.5) * .088);
    if (life.read(SILK)?.result) this.bill.put(-16.56, 259.63, 94.49, -.37);
    else this.bill.hide();
    if (life.read(TORN)?.result && !life.read(HANDLE)) this.handle.put(-12.82, 250.064, 119.64, .42);
    else if (life.read(HANDLE)?.result) this.handle.put(-11.8, 250.95, 91.02, pi).multiply(this.scratch.makeRotationX(pi / 2));
    else this.handle.hide();
    const shift = shiftAt(day.hour);
    if (shift.leg < 26 || shift.leg > 76) this.oranges.put(-5.97, 251, 100.76);
    else this.oranges.hide();
    if (life.read(PARADE)?.result !== 'won') return;
    this.cart.put(c.x, c.y, c.z, c.yaw);
    this.wheel.put(c.x, c.y + .348, c.z, c.yaw).multiply(this.scratch.makeRotationX(c.rolled));
    this.first.m.copy(this.cart.m);
    this.last.m.copy(this.cart.m).multiply(this.scratch.makeTranslation(0, 0, .08))
      .multiply(this.scratch.makeRotationY(pi / 3)).multiply(this.scratch.makeTranslation(0, 0, -.08));
    const receipt = day.cart;
    if (receipt?.load === 'five' && !receipt.result) this.last.hide();
    if (receipt?.result && day.now - receipt.updated < 24) { this.first.hide(); this.last.hide(); }
    this.carry(day, game);
    // A folded orange climbs from alternating hands to the mouth, then disappears inside.
    if (day.carry.outside && day.carry.rest) {
      const f = time / 2.6 % 1, side = Math.floor(time / 2.6) % 2 ? -1 : 1;
      const lift = Math.min(1, f * 1.8);
      this.paper.put(-4 + side * .44 * (1 - lift), 250.68 + .29 * lift, 130.64 + .44 * f);
      this.toys.put(7.52, 226.92, 108.69);
    } else { this.paper.hide(); this.toys.hide(); }
  }
  private carry(day: Day, game: Game): void {
    const q = day.carry, { x, z, yaw, lift } = q, y = (z > 133.3 && x > -6 ? 250.08 : 250);
    const h = this.head.put(x, y + lift, z, yaw);
    this.jaw.m.makeRotationX(q.jaw).setPosition(0, -.13, .34).premultiply(h);
    this.crest.m.copy(h);
    if (q.atDoor) this.shadow.put(-1.61, 250 + lift, 132.75);
    else this.shadow.hide();
    const bar = q.rest ? .93 : Math.min(1.27, lift - .53);
    this.pole.put(x, y + bar, z, yaw);
    this.post.put(x, y + bar, z, yaw).scale(this.scale.set(1, lift - bar - .19, 1));
    if (q.rest) this.frame.put(x, y, z, yaw); else this.frame.hide();
    const eye = game.camera?.position;
    if (eye) {
      const d = Math.hypot(eye.x - x, eye.z - z, Math.max(0, eye.y - y - lift, y - eye.y));
      if (d < 2) for (const piece of this.group) piece.m.scale(this.scale.setScalar(Math.max(.0001, (d - 1.42) / .58)));
    }
    if (q.inside && q.rest) {
      // The shade of the original east-facing lamp starts at 254.30, 1.50 m out from the post.
      this.crest.put(stops.terrace.x, 252.40, stops.terrace.z, Math.sin(day.time * 1.14) * .13);
      this.cord.m.copy(this.crest.m);
    } else this.cord.hide();
  }
}
