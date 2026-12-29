import type { Group } from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { BLUE, FLAME, INK, IRON, JADE, MILK, PLANK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import { china } from '../../../districts/meal-rail/kitchen';
import { cable } from '../../../districts/meal-rail/line';
import { stops } from '../../../districts/meal-rail/site';
import type { Shape } from '../../../look/parts/shape';
import { ball, BRASS, can } from '../../../look/things/make';
import type { Zone } from '../../open';
import { Props } from '../../stories/props';
import type { Life } from '../work';
import { balanceAt, dorm, felt, loadAt, onLine, pinAngle } from './line';
import { BALANCE, BOWL, TILE } from './orders';
import { Hatch } from './hatch';

function spoon(s: Shape): void {
  s.tube([[0, -.042, 0], [0, -.314, 0]], .017, BRASS, 6, true);
  ball(s, [0, -.374, 0], .06, BRASS, 7, 1.36);
  s.tube([[0, -.359, .041], [0, -.359, .067]], .017, INK, 6, true);
}

function basket(s: Shape): void {
  // The wheel has two lips round the wire, the bridle hangs from its axle.
  s.tube([[0, .059, -.151], [0, .059, .151]], .06, BRASS, 9, true);
  for (const z of [-.079, .079]) {
    s.tube([[0, .059, z - .025], [0, .059, z + .025]], .124, JADE, 10, true);
    for (const side of [-1, 1]) s.tube([[0, .059, z], [0, -.138, z * 1.48], [side * .36, -.621, z * 2.6]], .015, IRON, 6);
  }
  s.box([-.433, -.681, -.236], [.436, -.614, .236], WOOD, { top: JADE });
  s.box([-.426, -.614, -.222], [-.398, -.413, .219], FLAME);
  s.box([.398, -.614, -.221], [.426, -.413, .219], FLAME);
  for (const x of [-.195, .195]) china(s, [x, -.614, -.016], x > 0, 10);
  s.tube([[0, -.678, 0], [0, -.744, 0]], .015, IRON, 7);
  can(s, [0, -.813, 0], .044, .075, SILK, 7, BRASS);
}

function beam(s: Shape): void {
  s.box([-.671, -.04, -.047], [.671, .04, .047], FLAME, { top: BRASS });
  s.box([-.026, .039, -.045], [.026, .379, .047], MILK);
  for (const x of [-.557, .557]) {
    const p = x < 0 ? MILK : BLUE;
    for (const d of [-1, 1]) s.tube([[x, 0, 0], [x + d * .124, -.233, 0]], .009, IRON, 5);
    can(s, [x, -.249, 0], .131, .021, BRASS, 8);
    can(s, [x, -.228, 0], .084, x > 0 ? .196 : .085, p, 7);
  }
}

function common(s: Shape): void {
  for (const x of [-1.4, 0, 1.4]) s.box([x - .061, .01, -.24], [x + .061, .444, .24], IRON);
  for (let i = 0; i < 3; i++) s.box([-1.74, .44, -.255 + .175 * i], [1.74, .495, -.091 + .175 * i], PLANK);
  s.box([-1.78, .806, .194], [1.78, .877, .498], WOOD);
  for (const x of [-1.6, 1.6]) s.box([x - .042, .267, .193], [x + .042, .855, .305], JADE);
  for (let i = 0; i < 6; i++) china(s, [-1.47 + .584 * i, .878, .34], i % 2 === 0, 8);
}

function insulated(s: Shape): void {
  for (let k = 0; k < 3; k++) {
    const x = 2.097 * k;
    s.box([x, .18, 0], [x + 1.87, 2.552, .047], k === 2 ? JADE : BLUE);
    s.box([x, .18, .041], [x + 1.87, .27, .077], MILK);
    for (let i = 0; i < 4; i++) s.box([x + .361 * i, 2.288, .04], [x + .247 + .361 * i, 2.404, .066], IRON);
  }
}

function folded(s: Shape): void {
  for (let i = 0; i < 3; i++) s.box([-.203 + .011 * i, i * .04, -.17], [.236, .039 + i * .04, .16], i % 2 ? MILK : BLUE);
  china(s, [0, .119, 0], false, 9);
}

export class LineView {
  private readonly props: Props;
  private readonly hatch: Hatch;
  private readonly high: Group;
  private readonly low: Group;
  private readonly trolley: Group;
  private readonly needle: Group;
  private readonly scale: Group;
  private readonly bench: Group;
  private readonly shutters: Group;
  private readonly feltTie: Group;
  private readonly plan: Group;
  private readonly award: Group;
  private readonly extra: Group;
  private readonly quiet: Group;
  private lastTap = -1;

  constructor(private readonly o: Zone, private readonly life: Life, private readonly table: Vec) {
    const p = this.props = new Props(o.game);
    this.hatch = new Hatch(p);
    this.low = p.add((s) => cable(s, dorm));
    this.high = p.add((s) => cable(s, felt));
    this.trolley = p.add(basket);
    this.award = p.add(spoon, { x: .392, y: -.528, z: .204 });
    this.trolley.add(this.award);
    this.needle = p.add((s) => {
      s.box([-.027, .059, -.014], [.027, .52, .014], BRASS);
      s.box([-.084, .464, -.017], [.084, .546, .017], MILK);
    }, { x: 85, y: 207.465, z: 3.959 });
    this.scale = p.add(beam, { x: 79, y: 212.448, z: 2.151 });
    this.bench = p.add(common, { x: 74.825, y: 211.012, z: 2.29 });
    this.shutters = p.add(insulated, { x: 87.89, y: 211, z: -2.574 });
    this.feltTie = p.add((s) => {
      for (let i = 0; i < 4; i++) {
        s.box([-.23, .22 * i, -.31], [.23, .187 + .22 * i, .31], i % 2 ? MILK : BLUE);
        s.box([-.044, .22 * i, -.325], [.044, .187 + .22 * i, .325], JADE);
      }
    }, { x: 92.876, y: 214.461, z: -3.39 });
    this.plan = p.add((s) => {
      s.box([-.322, -.271, 0], [.322, .271, .022], MILK);
      s.tube([[-.27, -.214, .03], [-.133, .191, .03], [.103, .119, .03], [.292, .219, .03]], .014, IRON, 4);
      s.box([-.165, .174, .03], [-.107, .224, .052], SILK);
    }, { x: 82.98, y: 207.5, z: 3.528 });
    this.quiet = p.add(folded, table);
    this.extra = p.add((s) => {
      for (let k = 0; k < 3; k++) s.at([0, 0, 0], k * 120, () => china(s, [0, 0, .218], k === 0, 9));
    }, table);
  }

  ready(): Promise<void> { this.draw(0); return this.props.readies(); }
  stop(): void { this.props.stop(); }
  tick(): void {
    if (!this.o.calm || !this.o.near(stops.cook, 7)) return;
    const clock = this.o.visit.city.clock.now, tap = Math.floor(clock / 11);
    const beat = clock % 11;
    const pair = beat < 5 ? -1 : beat < 5.5 ? 0 : beat < 7 ? 1 : 2;
    const now = tap * 3 + pair;
    if (pair === -1 || now === this.lastTap) return;
    this.lastTap = now;
    if (pair !== 2 || !this.life.read(BOWL)?.result) this.o.game.sound('table_tap', stops.cook);
  }

  draw(dt: number): void {
    const { o, life } = this, order = life.read(BOWL), job = life.read(BALANCE);
    const quiet = order?.choice === 'felt', eat = order?.choice === 'meal';
    const on = o.near(stops.brake, 65);
    this.hatch.draw(on, o.visit.city.clock.now, order?.choice);
    this.quiet.visible = quiet && o.near(this.table, 21);
    this.extra.visible = eat && o.near(this.table, 21);
    this.high.visible = on && quiet;
    this.low.visible = on && !quiet;
    this.bench.visible = this.shutters.visible = on && eat;
    this.feltTie.visible = on && (quiet || order?.load === 'proof' && !order.result);
    this.plan.visible = on && !!life.read(TILE)?.result;
    this.trolley.visible = this.scale.visible = this.needle.visible = on;
    if (!on) return;
    const time = o.visit.city.clock.now;
    const pos = onLine(loadAt(time, order, job), quiet);
    this.trolley.position.set(pos.x, pos.y, pos.z);
    this.trolley.rotation.x = .046 * Math.sin(time * 2.55);
    this.award.visible = !!job && (job.occurrence > 1 || !!job.result);
    const ease = dt ? 1 - Math.exp(-dt * 12) : 1;
    this.needle.rotation.z += (pinAngle(order?.progress ?? 0) - this.needle.rotation.z) * ease;
    const tilt = job?.step === 'level' && !job.result ? balanceAt(o.game.hero.pos.x, job.occurrence).tilt : 0;
    this.scale.rotation.z += (tilt - this.scale.rotation.z) * ease;
  }
}
