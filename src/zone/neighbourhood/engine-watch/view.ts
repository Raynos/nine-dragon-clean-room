import type { Group } from 'three/webgpu';
import type { Game } from '../../../../pages/one/types';
import { drum, marks } from '../../../districts/engine-watch/hoist';
import { COPPER, OXIDE, PAPER, POST, RED, ROPE, STEEL, TEAL, TIN } from '../../../districts/engine-watch/materials';
import { LINE, LOWER, LOUVRES, stops } from '../../../districts/engine-watch/site';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, can, turned } from '../../../look/things/make';
import type { Zone } from '../../open';
import { Props } from '../../stories/props';
import type { Life } from '../work';
import { origin, position, reading, tooth } from './line';
import { CLASP, RELAY } from './orders';

function slat(s: Shape): void {
  const h = LOUVRES.pitch / 2, w = LOUVRES.half - .008;
  s.box([-.012, -h + .003, -w], [.012, h - .003, w], TIN, { top: BRASS });
  s.box([.012, h - .027, -w], [.027, h - .003, w], OXIDE);
  for (const z of [-.581, .581]) s.box([.012, -h, z - .014], [.025, h, z + .014], COPPER);
}

function hand(s: Shape): void {
  s.box([-.018, -.068, .042], [.018, .199, .067], BRASS);
  s.box([-.023, .148, .048], [.023, .207, .07], RED);
  s.tube([[0, 0, .019], [0, 0, .086]], .045, COPPER, 9, true);
}

function shuttle(s: Shape): void {
  s.tube([[0, .061, -.126], [0, .061, .126]], .041, BRASS, 7, true);
  for (const z of [-.064, .064]) {
    s.tube([[0, .061, z - .022], [0, .061, z + .022]], .117, OXIDE, 12, true);
    s.box([-.066, -.164, z - .052], [.066, .058, z - .026], STEEL);
  }
}

function sling(s: Shape): void {
  for (const n of [-1, 1]) {
    s.tube([[0, 0, n * .095], [0, -.81, n * .116]], .016, ROPE, 6);
    for (const side of [-1, 1]) s.tube([[0, -.81, n * .116], [.254 * side, -1, n * .174]], .012, ROPE, 5);
  }
}

function tray(s: Shape): void {
  s.box([-.308, -.053, -.196], [.308, 0, .196], TIN, { top: POST });
  for (const side of [-1, 1]) {
    const x = .29 * side;
    s.box([x - .018, 0, -.194], [x + .018, .098, .194], OXIDE);
  }
}

function parcel(s: Shape): void {
  for (const k of [-1, 1]) {
    const x = k * .093;
    s.box([x - .075, 0, -.146], [x + .075, .092, .06], ROPE, { bevel: .018 });
    for (let i = 0; i < 4; i++) s.box([x - .066 + i * .034, .006, .032], [x - .036 + i * .034, .083, .152 - .011 * (i % 3)], ROPE);
    s.box([x - .084, .003, -.15], [x + .084, .101, -.068], OXIDE);
  }
  s.box([-.176, .092, -.021], [.176, .104, .032], PAPER);
}

function tin(s: Shape): void {
  turned(s, [0, 0, 0], [[.132, 0], [.12, .025], [.12, .239], [.068, .281], [.048, .29]], TIN, 12);
  can(s, [0, .288, 0], .055, .033, BRASS, 8);
  s.box([-.101, .085, .088], [.108, .21, .128], PAPER);
}

function pin(s: Shape): void {
  can(s, [0, 0, 0], .044, .009, TEAL, 12, BRASS);
  for (let i = 0; i < 5; i++) s.at([0, .009, 0], i * 72, () => {
    s.tube([[0, 0, 0], [.003, .003, .021], [.014, .005, .032]], .006, COPPER, 5);
    s.box([.004, 0, .022], [.02, .007, .038], COPPER, { top: BRASS });
  });
  can(s, [0, .012, 0], .011, .013, RED, 8);
}

/** The pin stays on his actual hat when the district is unloaded. Detach it before disposal. */
export class HatPin {
  private readonly props: Props;
  private readonly badge: Group;
  constructor(game: Game) {
    const { him } = game, h = him.brim;
    this.props = new Props(game);
    const g = this.badge = this.props.add(pin);
    if (!h) return;
    const hk = him.rig.m.hk, r = h.radius * .79, tilt = h.tilt ?? 0;
    // The back slope of garments.hat, in the socket on the crown of the head.
    const y = (.07 - h.height * (r / h.radius) ** .92 + .004) * hk;
    const pivot = (.07 - h.height * (.09 / h.radius) ** .92) * hk;
    const z = .004 - r * hk, offset = z + .01 * hk;
    g.position.set(0, pivot + (y - pivot) * Math.cos(tilt) + offset * Math.sin(tilt),
      -.01 * hk + offset * Math.cos(tilt) - (y - pivot) * Math.sin(tilt));
    g.rotation.x = -Math.atan(.92 * h.height / h.radius) - tilt;
    g.scale.setScalar(hk);
    him.sockets.head.add(g);
    g.visible = true;
  }
  stop(): void { this.props.group.add(this.badge); this.props.stop(); }
}

export class WatchView {
  private readonly props: Props;
  private readonly slats: Group[];
  private readonly tabs: Group[];
  private readonly needles: Group[];
  private readonly trolley: Group;
  private readonly ropes: Group;
  private readonly load: Group;
  private readonly gloves: Group;
  private readonly flask: Group;
  private readonly find: Group;

  constructor(private readonly o: Zone, private readonly life: Life) {
    const p = this.props = new Props(o.game);
    const { x, z, sill, pitch, count } = LOUVRES;
    this.slats = Array.from({ length: count }, (_, i) => p.add(slat, { x, y: sill + pitch * (i + .5), z }));
    this.tabs = Array.from({ length: 3 }, (_, i) => p.add(s => {
      can(s, [0, -.194, 0], .023, .19, BRASS, 8);
      can(s, [0, -.009, 0], .054, .038, RED, 8, BRASS);
    }, { x: x + .315, y: sill, z: z + .15 + i * .15 }));
    this.needles = [LINE.east, LINE.west].map(post => {
      const [x, y, z] = drum(post);
      return p.add(hand, { x, y, z });
    });
    this.trolley = p.add(shuttle);
    this.ropes = p.add(sling);
    this.load = p.add(tray);
    this.trolley.add(this.ropes, this.load);
    this.gloves = p.add(parcel);
    this.flask = p.add(tin);
    this.load.add(this.gloves, this.flask);
    this.find = p.add(pin, { x: -185.17, y: LOWER + .96, z: -125.37 });
  }

  ready(): Promise<void> { this.draw(0); return this.props.readies(); }
  stop(): void { this.props.stop(); }

  draw(dt: number): void {
    const { o, life } = this, job = life.read(RELAY), n = job?.occurrence ?? 1;
    const sending = job?.step === 'receive' && !job.result;
    const stamping = job?.step === 'stamp', open = stamping || sending;
    const ease = dt ? 1 - Math.exp(-dt * 10) : 1;
    const count = reading(n);
    this.slats.forEach((g, i) => {
      g.visible = true;
      g.rotation.z += ((open ? 1.47 - .021 * i : .083) - g.rotation.z) * ease;
    });
    this.tabs.forEach((g, i) => {
      g.visible = true;
      g.position.y += (LOUVRES.sill + (open && i < count ? .18 : .006) - g.position.y) * ease;
    });
    const post = origin(n);
    const feet = stamping && o.near(stops[post], 1.25) ? tooth(o.game.hero.pos.x, n) : 2;
    this.needles.forEach((g, i) => {
      const current = sending ? count : post === (i ? 'west' : 'east') ? feet : 2;
      g.visible = true;
      g.rotation.z += (-marks[current - 1] - g.rotation.z) * ease;
    });
    const q = position(o.visit.city.clock.now, job);
    this.trolley.visible = this.ropes.visible = this.load.visible = true;
    this.trolley.position.set(q.x, q.y, q.z);
    this.ropes.scale.y = q.drop;
    this.load.position.y = -q.drop;
    this.gloves.visible = (stamping || sending) && post === 'east';
    this.flask.visible = (stamping || sending) && post === 'west';
    this.find.visible = !life.read(CLASP) && (!!job?.result || n > 1);
  }
}
