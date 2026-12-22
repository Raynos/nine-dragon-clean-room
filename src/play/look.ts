// What he looks at. The game asks once a tick where his eye is and which way it points, and three things come of it: a
// place he looked at for a full second, and a tower counted down floor by floor as his eye passes.
import type { Vec } from '../core/hook';

/** as long as this, without looking away (s) */
export const FULL = 1;
/** how far from the middle of the view still counts as looking at it (rad): about a hand at arm's length */
const CONE = 0.09;
/** looking away for less than this is a blink (s) */
const BLINK = 0.15;

/** `r`: how big it is (m). `far`: no use from further off (60) */
export interface Sight { id: string; at: Vec; r: number; far?: number }
export interface Eye { at: Vec; /** which way it points, 1 long */ dir: Vec }
export const eyeOf = (at: Vec, yaw: number, pitch: number): Eye => ({ at, dir: { x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) } });

/** how far it is from the middle of the view (rad), less its own size; and how far away (m) */
export function aside(eye: Eye, s: Sight): { off: number; away: number } {
  const x = s.at.x - eye.at.x, y = s.at.y - eye.at.y, z = s.at.z - eye.at.z, away = Math.hypot(x, y, z);
  if (away <= s.r) return { off: 0, away };
  const along = (x * eye.dir.x + y * eye.dir.y + z * eye.dir.z) / away;
  return { off: Math.max(0, Math.acos(Math.max(-1, Math.min(1, along))) - Math.asin(Math.min(1, s.r / away))), away };
}

export class Look {
  private readonly held = new Map<string, { t: number; gone: number }>();
  /** `clear`: nothing stands between the eye and it. Only asked for what he may be looking at */
  constructor(private readonly clear: (eye: Vec, at: Vec) => boolean = () => true) {}
  /** 0 to 1 of a full second, for that one */
  share(id: string): number { return Math.min(1, (this.held.get(id)?.t ?? 0) / FULL); }
  /** What he looks at now: one thing, the nearest to the middle. Returns its name on the tick the full second is up */
  tick(dt: number, eye: Eye, sights: readonly Sight[]): string | null {
    let best: Sight | null = null, least = CONE;
    for (const s of sights) { const { off, away } = aside(eye, s); if (away <= (s.far ?? 60) && (off < least || (off === least && best && away < aside(eye, best).away)) && this.clear(eye.at, s.at)) { best = s; least = off; } }
    for (const [id, h] of this.held) if (id !== best?.id && (h.gone += dt) > BLINK) this.held.delete(id);
    if (!best) return null;
    const h = this.held.get(best.id) ?? { t: 0, gone: 0 }, was = h.t;
    this.held.set(best.id, h);
    h.t += dt; h.gone = 0;
    return was < FULL - 1e-9 && h.t >= FULL - 1e-9 ? best.id : null;
  }
}

/** a tower to count: where it stands, the height of the lowest floor, and of one floor (m) */
export interface Tower { x: number; z: number; low: number; storey: number; /** the highest with a light */ top: number; /** where he and she meet */ meet: number }
/** a floor under his eye for less than this is skipped (s) */
export const SKIM = 0.07;

/** He counts down from the highest light, she comes up from the bottom, and they meet. Each floor ticks as his eye passes
 *  it; too fast, and it skips one. He can look up again and have it. */
export class Floors {
  /** floors he has, by number */
  readonly had = new Set<number>();
  /** the floor he looks at now, if it is one */
  floor: number | null = null;
  private t = 0;
  constructor(readonly tower: Tower) {}
  get done(): boolean { return this.had.has(this.tower.meet); }
  /** the lowest he has */
  get his(): number | null { return this.had.size ? Math.min(...this.had) : null; }
  /** what he says: how many he has. One skipped is one short */
  get count(): number { return this.had.size; }
  /** the floor she is at: she is there when he is */
  get hers(): number { const { top, meet } = this.tower; return this.his === null ? 0 : Math.round(meet * (top - this.his) / (top - meet)); }
  /** those he passed too fast */
  get skipped(): number[] { const out: number[] = []; for (let n = this.tower.top; n > (this.his ?? this.tower.top); n--) if (!this.had.has(n)) out.push(n); return out; }
  /** the floor in the middle of the view */
  at(eye: Eye): number | null {
    const { x, z, low, storey, top } = this.tower, dx = x - eye.at.x, dz = z - eye.at.z, away = Math.hypot(dx, dz), flat = Math.hypot(eye.dir.x, eye.dir.z);
    if (flat < 1e-3 || (dx * eye.dir.x + dz * eye.dir.z) / (away * flat) < 0.97) return null;
    const n = Math.floor((eye.at.y + eye.dir.y / flat * away - low) / storey) + 1;
    return n >= 1 && n <= top ? n : null;
  }
  /** `on`: he holds the button. Returns the floor that ticks now */
  tick(dt: number, eye: Eye, on: boolean): number | null {
    const now = this.at(eye);
    if (now !== this.floor) { this.floor = now; this.t = 0; }
    if (!on || now === null || this.done || this.had.has(now)) return null;
    // (it begins at the highest light, and goes down)
    if (!this.had.size && now !== this.tower.top) return null;
    this.t += dt;
    if (this.t < SKIM - 1e-9 || now < this.tower.meet) return null;
    this.had.add(now);
    return now;
  }
}
