import type { Group } from 'three/webgpu';
import type { Shape } from '../../look/parts/shape';
import { BRASS, DARK, INOX, WOOD, painted, plain } from '../../look/things/make';
import type { Zone } from '../../zone/open';
import { ticket } from '../../zone/rooms/street/waybill';
import { Props } from '../../zone/stories/props';
import { streetLife } from '../../zone/street-life';
import { LEFT, at, claim, middle, recut, shelf } from './casework';

const indigo = painted([.028, .13, .261], { grime: .36, wet: .43 });
const fox = painted([.61, .195, .079], { grime: .29 });
const flax = plain([.76, .58, .32]);
const strap = painted([.25, .128, .069], { grime: .51 });
const angle = (turn: number) => turn * Math.PI / 180;
const ledge = 1.175, wall = recut.wide / 2 - .053;
const returned = at(claim, shelf, .997, .133), lost = at(recut, -wall + .104, ledge, middle);

// The two grips take the same weight. One has lost the binding under
// the hand. Its new braid stays with the case when it goes outside.
function suitcase(s: Shape, one = false) {
  s.box([-.279, 0, -.077], [.279, .304, .074], one ? fox : indigo);
  s.box([-.283, .18, -.078], [.283, .197, .078], DARK);
  for (const k of [-1, 1]) {
    const u = k * .101;
    s.box([u - .014, .304, -.021], [u + .014, .38, .021], BRASS);
    const end = k * .196;
    s.box([end - .026, 0, -.081], [end + .026, .308, .081], strap);
    s.box([end - .03, .16, .081], [end + .03, .212, .097], BRASS);
    for (const y of [0, .264]) {
      const x = k * .26;
      s.box([x - .024, y, -.08], [x + .024, y + .04, .08], INOX);
    }
  }
  s.tube([[-.11, .38, 0], [.11, .38, 0]], .017, one ? strap : INOX, 6, true);
  ticket(s, one ? -.032 : .042, .045, .082, +one);
}
function bind(s: Shape) {
  for (let i = 0; i < 8; i++) {
    const x = -.096 + .024 * i;
    s.tube([[x, .38, 0], [x + .023, .38, 0]], .026, i % 3 ? flax : fox, 7, true);
  }
}

function rack(s: Shape, twine = false) {
  s.box([-.382, -.18, -.057], [.382, .627, .002], indigo);
  s.box([-.399, -.055, -.012], [.399, 0, .209], WOOD);
  for (const k of [-1, 1]) {
    const x = k * .283;
    s.tube([[x, -.158, 0], [x, -.052, .186]], .02, BRASS, 5);
  }
  if (!twine) return;
  s.tube([[-.316, .462, .058], [.316, .462, .058]], .017, BRASS, 6);
  for (const x of [-.316, .316]) s.tube([[x, .462, 0], [x, .462, .058]], .019, BRASS, 6);
  for (let i = 0; i < 4; i++) {
    const x = i * .123 - .232;
    s.tube([[x, .462, .058], [x + .096, .462, .058]], .061, i === 1 ? fox : flax, 9, true);
  }
  s.tube([[.18, .47, .119], [.21, .133, .095], [.125, .022, .109]], .008, flax, 4);
}

export class CaseView {
  private readonly props: Props;
  private readonly life;
  readonly paper: Group;
  readonly blue: Group;
  readonly grip: Group;
  private pending = false;
  private over = false;
  constructor(private readonly o: Zone) {
    const yaw = angle(recut.turn), outer = angle(claim.turn);
    const p = this.props = new Props(o.game);
    this.life = streetLife(o.visit);
    // Set the three fixed brackets in one draw. The ticket is hung from
    // the brass crossbar on the right-hand jamb of Claim.
    const backing = p.add(s => {
      for (const side of [-1, 1]) s.at([side * wall, ledge, middle], -side * 90, () => {
        rack(s);
        if (side > 0) s.at([0, 0, .104], 0, () => suitcase(s, true));
      });
    }, at(recut, 0, 0, 0), yaw);
    backing.visible = true;
    p.add(s => rack(s, true), at(claim, wall, ledge, middle), outer - Math.PI / 2).visible = true;
    this.paper = p.add(s => {
      s.tube([[0, .226, 0], [0, .278, -.023]], .009, flax, 4);
      ticket(s, 0, 0, 0, 0);
    }, at(claim, shelf, 1.424, .106), outer);
    this.blue = p.add(s => suitcase(s));
    this.grip = p.add(bind);
    this.draw();
  }
  async ready() {
    this.pending = true;
    try { await this.props.readies(); }
    finally { this.pending = false; if (this.over) this.props.stop(); }
  }
  draw() {
    if (this.over) return;
    const entry = this.life.read(LEFT), done = entry?.result === 'won';
    const { blue, grip, o } = this;
    this.paper.visible = !entry;
    blue.visible = true;
    if (!entry || entry.step === 'match' || done) {
      const p = done ? returned : lost;
      blue.position.set(p.x, p.y, p.z);
      blue.rotation.y = done ? angle(claim.turn) : angle(recut.turn) + Math.PI / 2;
    } else {
      const { hero, him, armed } = o.game, hand = him?.sockets?.gripR;
      // Leave his hands free for the campaign, an umbrella or a fight.
      const held = him?.umbrella?.visible && (him.umbrella.parent === hand || him.umbrella.parent === him.sockets.gripL);
      blue.visible = !!hand && !armed && !held && o.calm && !o.film && !o.played;
      if (hand && blue.visible) {
        hand.getWorldPosition(blue.position);
        blue.position.y -= .38;
        blue.rotation.y = hero.facing - Math.PI / 2;
      }
    }
    grip.visible = blue.visible && (done || entry?.step === 'return');
    if (grip.visible) {
      grip.position.copy(blue.position);
      grip.rotation.y = blue.rotation.y;
    }
  }
  stop() {
    if (this.over) return;
    this.over = true;
    this.props.group.removeFromParent();
    if (!this.pending) this.props.stop();
  }
}
