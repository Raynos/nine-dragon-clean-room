import type { Group } from 'three/webgpu';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Zone } from '../../zone/open';
import { Props } from '../../zone/stories/props';
import { streetLife } from '../../zone/street-life';
import { SUMP, bay, groove, reading, stations } from './sump';

const brass: Paint = { scan: 'plain', tint: [.89, .47, .14], wet: .73 };
const red: Paint = { scan: 'metal-flaking', tint: [1.8, .5, .26], wet: .58 };
const salt: Paint = { scan: 'paving-granite', tint: [1.71, 1.61, 1.4], grime: .17, wet: .06 };
const iron: Paint = { scan: 'metal-green', tint: [.56, .88, .84], wet: .72 };
function float(s: Shape, up: boolean) {
  s.box([-.124, -.077, .171], [.124, .077, .247], up ? iron : red);
  s.box([-.148, -.018, .231], [.148, .018, .27], brass);
  s.tube([[0, 0, .269], [0, 0, up ? .376 : .325]], up ? .064 : .047, brass, 8, true);
  if (up) for (const x of [-.094, .094]) s.tube([[x, -.031, .277], [x, -.147, .277]], .038, iron, 6, true);
}
function dry(s: Shape) {
  for (const e of [-1, 1]) {
    const x = e * (bay.width / 2 - .814);
    s.box([x - .542, .046, .064], [x + .542, .062, .232], salt, { skip: 'yz' });
    for (let i = 0; i < 4; i++) {
      const a = x - .533 + i * .267;
      s.box([a, .001, .23], [a + .265, .005, .29 + (i * 17 % 5) * .018], salt, { skip: 'yz' });
    }
  }
  // Flat when clamped, standing up after the last release.
  s.box([-.035, .857, .315], [.035, 1.176, .362], red);
  s.box([-.097, 1.153, .31], [.097, 1.208, .377], brass);
}
export class SumpView {
  private readonly props: Props;
  private readonly life;
  readonly weights: Group[];
  readonly dry: Group;
  private pending = false;
  private over = false;
  constructor(private readonly o: Zone) {
    this.life = streetLife(o.visit);
    const p = this.props = new Props(o.game), yaw = bay.turn * Math.PI / 180;
    const at = stations.map(q => ({ x: bay.x, y: q.y - .04, z: bay.z }));
    this.weights = at.map((q, k) => p.add(s => float(s, k === 1), q, yaw));
    this.dry = p.add(dry, at[0]!, yaw);
    this.draw();
  }
  async ready(): Promise<void> {
    this.pending = true;
    try { await this.props.readies(); }
    finally { this.pending = false; if (this.over) this.props.stop(); }
  }
  draw(): void {
    if (this.over) return;
    const entry = this.life.read(SUMP), drained = entry?.result === 'won';
    this.dry.visible = drained;
    for (const [k, w] of this.weights.entries()) {
      const fixed = k === 1 ? entry?.step === 'drain' : entry?.step === 'pin';
      const level = fixed ? (entry?.progress ?? 1) - 1 : reading(this.o.clock.now, !!k).level;
      w.position.y = stations[k]!.y - .04 + (drained && !k ? .978 : groove(level));
      w.visible = true;
    }
  }
  stop(): void {
    if (this.over) return;
    this.over = true;
    this.props.group.removeFromParent();
    if (!this.pending) this.props.stop();
  }
}
