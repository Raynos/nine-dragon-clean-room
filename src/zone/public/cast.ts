import type { Vec } from '../../core/hook';
import { hairOf } from '../../hero/cuts';
import type { Outfit } from '../../hero/garments';
import type { RGB } from '../../look/things/make';
import type { Zone } from '../open';
import { LampsHeld } from '../people';
import { Cast } from '../stories/cast';
import type { Role } from '../stories/story';
import type { Warm } from '../warm';
import { cable, knot, market, point, quay, road, sites, type NewCause } from './sites';
import { distance } from './work';

const coat: Record<NewCause, RGB> = {
  'last-boat-up': [0.035, 0.17, 0.18], 'lamp-line': [0.18, 0.12, 0.06], 'the-knot': [0.31, 0.045, 0.025],
  payday: [0.055, 0.075, 0.13], runaway: [0.08, 0.12, 0.17], blackout: [0.32, 0.16, 0.05],
};
export function worker(id: NewCause, other: boolean): Role {
  const col = other ? [0.065, 0.1, 0.087] as RGB : coat[id], newCoat = id === 'payday';
  return { seed: 5310 + Object.keys(coat).indexOf(id) * 61 + (other ? 39 : 0),
    params: { height: other ? 1.69 : 1.6, build: other ? 0.13 : -0.08, sex: other || newCoat ? 0 : 1, age: other ? 47 : 31, skin: 0.48 },
    outfit: { coat: { col, trim: newCoat ? [0.53, 0.35, 0.085] : [0.16, 0.09, 0.05], hem: newCoat ? 1.1 : 0.72, flare: 0.06,
      sleeve: newCoat ? 1.8 : 1.35, sash: null, belt: null },
      trousers: [0.055, 0.04, 0.032], boots: { col: [0.033, 0.03, 0.025], top: 1.2, sole: 0.017 },
      bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: hairOf(other || newCoat ? 'fringe' : 'knot'), held: null } as Outfit };
}
const follow = (id: NewCause, i: number, second: boolean): Vec => {
  const n = second ? 1 : 0;
  switch (id) {
    case 'last-boat-up': return quay([-82, -93, -105, -93, -82, -93][i] ?? -93, 12.5 + n * 1.15);
    case 'lamp-line': return sites[id][Math.max(0, Math.min(6, i - n))]!.at;
    case 'the-knot': return [knot(-174.45, -114), knot(-174.35, -110), knot(-174.85, -104), knot(-175.8, -98)][Math.max(0, Math.min(3, i - n))]!;
    case 'payday': return second ? road(-135 + i * 1.1, -1.35) : cable(174.4 + i * 1.5, -125);
    case 'runaway': return second ? point(139 + Math.min(2, i * .55), 422.95, -112) : point(135 + Math.min(1, i * .35), 422.95, -116);
    case 'blackout': return second ? market(-4.5, -5.35 + Math.min(i, 2) * 0.35) : market(-1.4 + Math.min(i, 3), -1.55);
  }
};
/** The two people on the job advance one safe segment at a time. A held light follows its owner's hand. */
export class Crew {
  private readonly cast: Cast;
  private readonly hand: LampsHeld;
  private index = [0, 0];
  private active = false;
  private request = 0;
  private elapsed = 0;
  constructor(private o: Zone, private id: NewCause, private porters = false) {
    this.cast = new Cast(o.game); this.hand = new LampsHeld(o.game.scene);
  }
  private by = (i: number, n: number): Vec => this.porters
    ? point(-236.45 - Math.min(4, i) * 1.42, 250.05, 177.86 + n * 1.72)
    : follow(this.id, i, !!n);
  async prepare(warm: Warm): Promise<void> {
    for (const n of [0, 1]) {
      const name = this.id + n;
      await this.cast.makes(name, worker(this.id, !!n), async () => {});
      warm.adds(this.cast.get(name).body.group);
    }
  }
  place(i: number): void {
    this.active = true; this.request = i; this.index = [i, i];
    for (const n of [0, 1]) {
      const a = this.by(i, n), b = this.by(i + 1, n);
      this.cast.put(this.id + n, { ...a, facing: Math.atan2(b.x - a.x, b.z - a.z) });
    }
  }
  move(dt: number, to: number): Vec | undefined {
    if (!this.active) this.place(to);
    this.elapsed += dt;
    this.request = to;
    for (const n of [0, 1]) {
      const body = this.cast.get(this.id + n), i = this.index[n]!;
      if (i !== this.request && distance(body.pos, this.by(i, n)) < 0.85) {
        const next = this.index[n] = i + Math.sign(this.request - i);
        const at = this.by(next, n), dest = this.by(next + 1, n);
        body.goes(at.x, at.z, Math.atan2(dest.x - at.x, dest.z - at.z), n ? 1.55 : 1.82);
      }
    }
    if (this.id !== 'blackout' && this.id !== 'lamp-line') return;
    const { pos } = this.cast.get(this.id + 0);
    const held = point(pos.x + 0.27, pos.y + 0.71 + Math.cos(this.elapsed * 3.4) * 0.02, pos.z);
    this.hand.holds('public-' + this.id, pos, 0); this.hand.told(); return held;
  }
  hide(): void { this.cast.hide(this.id + 0, this.id + 1); this.active = false; this.hand.told(); }
  stop(): void { this.hand.told(); this.cast.stop(); }
}
