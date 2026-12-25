// The railway that crosses the city from cliff to cliff, as data: its track, where the train stops, and when it goes. And the train that he sees pass from far: the one that stands at the platform goes off into the
// western rock and comes back. There is one train on the line, so it goes only while he is far from the platform, where it stands as a solid thing (districts/station-road), and never while a mission runs it (`line.taken`).
// A ride that takes him along can read the same stops and the same times.
import { AHEAD, AT_PLATFORM, line, TRACK } from '../rides/city-train';
import { CAR, CARS, PITCH } from '../rides/train';

export interface Stop { id: string; name: string; /** the middle of the train while it stands there (x) */ x: number; /** s that it stands there at least */ stands: number }
export const LINE = {
  /** the track: along x at this z, the top of its rails, and the cliffs it goes into */ track: TRACK, /** the cars' floor (y) */ floor: TRACK.y + CAR.rails, cars: CARS, pitch: PITCH, /** m/s, and m/s2 to start and to stop */ pace: 15, brakes: .8,
  stops: [{ id: 'station-road', name: 'Station Road', x: AT_PLATFORM, stands: 55 }] as readonly Stop[], /** all of it is in the western rock (x of its middle), and it waits there so long before it comes back (s) */ rock: { x: TRACK.from - AHEAD - PITCH, stands: 24 },
} as const;
/** m gone after `t` seconds on a way of `long` m, from stand to stand */
export function gone(t: number, long: number, pace: number = LINE.pace, brakes: number = LINE.brakes): number { const v = Math.min(pace, Math.sqrt(long * brakes)), ramp = v / brakes, all = long / v + ramp, q = Math.min(all, Math.max(0, t)); return q < ramp ? brakes * q * q / 2 : q > all - ramp ? long - brakes * (all - q) ** 2 / 2 : v * (q - ramp / 2); }
/** s for a way of `long` m */ export const takes = (long: number, pace: number = LINE.pace, brakes: number = LINE.brakes): number => { const v = Math.min(pace, Math.sqrt(long * brakes)); return long / v + v / brakes; };
const FAR = LINE.stops[0]!.x - LINE.rock.x, OUT = takes(FAR), TRIP = 2 * OUT + LINE.rock.stands;
/** the middle of the train, so many seconds after it has left the platform; it is back at `TRIP` */
export const middleAt = (t: number): number => LINE.stops[0]!.x - (t < OUT + LINE.rock.stands ? gone(t, FAR) : FAR - gone(t - OUT - LINE.rock.stands, FAR));
export { TRIP };

/** m from the platform: nearer than this it doesn't leave, and hurries home if it is out */ const LEAVES = 190;
export class Passing {
  /** s since it left; null: it stands at the platform */ since: number | null = null; private waits = 20;
  /** `him`: m from the platform's district; `there`: that district is drawn, with its own train; `west`: Kitchen Line is drawn, over which a train of its own passes (districts/kitchen-line/train.ts). For that one
   *  this one gets out of the way: into the rock, and there it stays as long. The same for a mission that takes the line next, but without hurry */
  tick(dt: number, him: number, there: boolean, west = false): void {
    const { since } = this, away = west || line.wanted, rest = LINE.stops[0]!.stands; let hidden = false;
    if (line.taken) { this.since = null; this.waits = rest; }
    else if (since !== null) { hidden = since > OUT && since < OUT + LINE.rock.stands; if (!away || !hidden) this.since = since + dt * (him < LEAVES || west ? 4 : 1); if (this.since! >= TRIP) { this.since = null; this.waits = rest; } }
    else if (him > LEAVES && !there && (away || (this.waits -= dt) <= 0)) this.since = 0;
    line.out = this.since !== null && !hidden; this.seen = !line.taken && (this.since !== null || !there);
  }
  /** this one is drawn, and not the one at the platform */ seen = false;
  get x(): number { return this.since === null ? LINE.stops[0]!.x : middleAt(this.since); }
}
