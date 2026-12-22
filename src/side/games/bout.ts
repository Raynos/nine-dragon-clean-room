// Nothing but a real fight that belongs to a story as its own step: with one man, or with a few.
import { at, show, wall, type GameKind, type Show, type Wise, type World, Game } from '../game';

interface Data { foes: readonly { kind: string; at: readonly [number, number] }[]; cue?: string; room: number; /** 1 is a day */ light?: number }
class Bout extends Game {
  override readonly fights = true;
  private begun = false; private t = 0;
  constructor(private readonly d: Data) { super(); const r = d.room; this.start = at(0, r * 0.5); this.solids.push(wall(0, -r, r, 0.3, 1.2), wall(0, r, r, 0.3, 1.2), wall(-r, 0, 0.3, r, 1.2), wall(r, 0, 0.3, r, 1.2)); }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt;
    if (!this.begun) { this.begun = true; w.send(this.d.foes.map((f) => ({ kind: f.kind, at: at(f.at[0], f.at[1]) }))); return; }
    if (this.t > 0.5 && !w.left()) { this.over = true; if (this.d.cue) w.cue(this.d.cue); }
  }
  show(): Show { return show({ things: this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x8a7d6a })), light: this.d.light ?? 1 }); }
  wise(): Wise { return { fight: true }; }
}
export default { kind: 'bout', make: (d) => new Bout(d), faults: (d) => (d.foes?.length ? [] : ['nobody comes']) } satisfies GameKind<Data>;
