// One flyer borrows the district's crowd. The cane follows real wrists,
// the line goes from a fixed eye to the bird, and the bird's own corner
// casts the change on the rock. The old red bundle is the only receipt.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Body } from '../../crowd/body';
import type { Live } from '../../crowd/view';
import { Shape } from '../../look/parts/shape';
import { weather } from '../../zone/city/now';
import { visitRoute } from '../../zone/neighbourhood/residents';
import { brings } from '../../zone/people';
import { cane, ink, POST, red, REEL, silk, STONE } from './sail-court';
import { onRoof } from './sail-court-book';
import { PassingShade, patch, swallow } from './sail-court-silk';

const feet = { x: REEL[0], y: STONE + .03, z: -242.66 };
const spectator = { x: 192.6, y: 396.69, z: -239.7 };
const marks = { x: 191.4, y: STONE, z: -243.33 };
const sight = { x: REEL[0], y: REEL[1], z: REEL[2] };
const flies = (hour: number, wet: number) => hour >= 7 && hour < 20 && wet <= 1;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const xAxis = new Vector3(1, 0, 0), yAxis = new Vector3(0, 1, 0);
const anchor = new Vector3(...POST);
const hidden = new Matrix4().makeScale(.00001, .00001, .00001).setPosition(...POST);

class Piece {
  readonly m = hidden.clone();
  constructor(readonly shape: Shape, private readonly before?: () => void) {}
  readonly at = (_: number, to: Matrix4): void => { this.before?.(); to.copy(this.m); };
}

function broken(): Shape {
  const s = new Shape();
  for (const v of [-1, 1]) {
    const a = v > 0 ? -.01 : -.041;
    s.tube([[a, 0, 0], [.31 * v, .016, 0], [.733 * v, .081, .018]], .021, cane, 6, true);
    s.tube([[.45 * v, .034, .004], [.518 * v, .048, .009]], .025, red, 6);
  }
  s.tube([[-.046, -.012, 0], [.008, -.008, 0]], .006, silk, 4);
  return s;
}
class InHands extends Piece {
  private show?: (m: Matrix4) => void;
  private readonly p = new Vector3();
  private readonly axis = new Vector3();
  private readonly q = new Quaternion();
  private readonly scale = new Vector3(1, 1, 1);
  private readonly pose = new Matrix4();
  constructor() { super(broken()); }
  // Without the carrier in this frame the default pose is hidden.
  follow(send: (m: Matrix4) => void): () => void {
    this.show = send;
    return () => { if (this.show === send) this.show = undefined; };
  }
  readonly held = ({ doll, group }: Body): void => {
    if (!this.show) return;
    const l = doll.wp[doll.rig.id.handL]!, r = doll.wp[doll.rig.id.handR]!;
    this.p.copy(l).add(r).multiplyScalar(.5).multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
    this.axis.copy(l).sub(r).multiply(group.scale).normalize().applyQuaternion(group.quaternion);
    this.q.setFromUnitVectors(xAxis, this.axis);
    this.show(this.pose.compose(this.p, this.q, this.scale));
  };
}

function tether(): Shape {
  const s = new Shape();
  s.tube([[0, 0, 0], [0, 1, 0]], .008, silk, 4);
  s.tube([[0, .116, 0], [0, .195, 0]], .016, red, 5);
  return s;
}
function roll(): Shape {
  const s = new Shape();
  s.tube([[-.913, 0, 0], [.913, 0, 0]], .022, cane, 6, true);
  s.tube([[-.832, 0, 0], [.832, 0, 0]], .096, silk, 10, true);
  for (const x of [-.683, .24, .618]) s.tube([[x, 0, 0], [x + .082, 0, 0]], .099, x > .5 ? red : ink, 10);
  return s;
}

export class FlyingGround {
  // The district submits movers before its draw hook. Start the frame
  // with the first mover so the tether, patch and shade never lag a tick.
  readonly bird = new Piece(swallow(), () => { if (this.eye) this.draw(this.eye); });
  readonly tip = new Piece(patch());
  readonly cord = new Piece(tether());
  readonly furled = new Piece(roll());
  readonly rib = new InHands();
  readonly movers = [this.bird, this.tip, this.cord, this.furled, this.rib];
  readonly shade: PassingShade;
  private readonly turn = new Euler();
  private readonly position = new Vector3();
  private readonly axis = new Vector3();
  private readonly q = new Quaternion();
  private readonly scale = new Vector3();
  private readonly here: Live[] = [];
  private readonly carrier = visitRoute({
    id: 'sail-court', coat: [.083, .34, .355], voice: 'skewer', pace: .91,
    arrives: () => true,
    path: [
      { at: feet, wait: 3.7, facing: -1.88, pose: 'over' },
      { at: feet, wait: 2.3, facing: -.22, pose: 'points' },
      { at: feet, wait: 1.7, facing: 0, pose: 'grips' },
      { at: feet, wait: 1.9, facing: 0, pose: 'push' },
      { at: feet, wait: 2.4, facing: 0, pose: 'winds' },
      { at: feet, wait: 2, facing: -.72, pose: 'up' },
    ],
  });
  private scene?: object;
  private eye?: Vec;
  private retire?: () => void;

  constructor(phone: boolean) {
    this.shade = new PassingShade(phone);
    this.close();
  }
  private close(): void {
    this.bird.m.copy(hidden); this.cord.m.copy(hidden); this.tip.m.copy(hidden);
    this.shade.mesh.visible = false;
    this.furled.m.makeTranslation(195.78, 396.08, -241.687);
  }
  private visitors(): Live[] {
    this.here.length = 0;
    const book = this.scene && onRoof(this.scene);
    if (!book || !flies(book.visit.hour, weather()?.now ?? 0)) return this.here;
    const time = book.visit.city.clock.now, u = time % 14;
    const person: Live = this.carrier(time, book.visit.hour)!;
    // The two quarter turns take time even though both shoes stay put.
    person.facing = -1.88 + 1.66 * ease(clamp((u - 2.95) / .98)) + .22 * ease(clamp((u - 5.32) / .87))
      - 1.88 * ease(clamp((u - 11.78) / 2.22));
    person.look = person.pose === 'over' ? marks : person.pose === 'points' ? spectator :
      person.pose === 'up' ? this.position : sight;
    person.inHands = person.pose === 'over' ? this.rib.held : undefined;
    this.here.push(person);
    return this.here;
  }
  begin({ scene, camera }: { scene: Game['scene']; camera: Pick<Game['camera'], 'position'> }): Extra {
    this.retire?.();
    this.scene = scene;
    this.eye = camera.position;
    const leave = brings(scene, {
      on: 'kite-makers', box: { min: feet, max: feet }, wakes: 24, mute: true, now: () => this.visitors(),
    });
    const stop = () => {
      if (this.retire !== stop) return;
      leave(); this.here.length = 0; this.scene = undefined; this.eye = undefined; this.retire = undefined; this.close();
    };
    this.retire = stop;
    return { stop };
  }
  draw(eye: Vec): void {
    if (!this.scene || Math.abs(eye.x - feet.x) > 66 || Math.abs(eye.z - feet.z) > 66 || Math.abs(eye.y - feet.y) > 58) return;
    const book = onRoof(this.scene);
    if (!book) { this.close(); return; }
    this.fly(book.visit.city.clock.now, book.visit.hour, weather()?.now ?? 0, book.patched());
  }
  fly(t: number, hour: number, wet: number, repaired: boolean): void {
    if (!flies(hour, wet)) { this.close(); return; }
    const day = ease(clamp(Math.min(hour - 7, 18 - hour) / .86));
    const pull = ease(clamp((t % 14 - 6.4) / 2)) * ease(clamp((11.4 - t % 14) / 1.6));
    const a = Math.sin(t * .91), b = Math.sin(t * 1.87 + .61), c = Math.cos(t * .47);
    // Low at the lamp, high across the open stone by day. The line
    // never crosses the running strip at the height of a shoulder.
    this.position.set(191.69 + a * (.89 + day * 1.1), STONE + 2.24 + .08 * b + day * (2.24 + .46 * c) - .078 * pull,
      -242.045 + .089 * c - day * 2.68);
    this.turn.set(-.12 + b * .08 - day * .39, -.32 + .17 * c, .128 * b - a * .126, 'YXZ');
    const m = this.bird.m.makeRotationFromEuler(this.turn).setPosition(this.position);
    this.furled.m.copy(hidden);
    this.tip.m.copy(repaired ? m : hidden);
    const line = this.axis.set(0, 0, -.072).applyMatrix4(m).sub(anchor);
    this.scale.set(1, line.length(), 1);
    this.q.setFromUnitVectors(yAxis, line.normalize());
    this.cord.m.compose(anchor, this.q, this.scale);
    this.shade.project(m, hour, repaired, wet);
  }
}
