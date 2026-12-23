// The beat of the blades: how far each wheel has turned, and from that alone when its shadow crosses the street and when the gust comes behind it.
// Shadow first, always: whoever watches has a third of a second and more. With the brake on a wheel runs down, and the wind with it.
export const BLADES = 10, STEP = 2 * Math.PI / BLADES;
/** s from one blade to the next while it turns freely */
export const BEAT = 2.4;
/** of one beat: the shadow lies on the street, then nothing, then the gust */
export const SHADOW = [.02, .36] as const, WIND = [.52, .84] as const;
/** where in the beat before it one hears the blade come: a third of a second before its shadow lies there */
export const HEARD = .88;
/** has the beat gone past `at` between these two ticks? */
export const passed = (was: number, is: number, at: number): boolean => (was <= is ? was < at && is >= at : was < at || is >= at);
/** m/s at which the middle of a gust takes along whoever stands in it */
export const FORCE = 3.4;
/** s in which a wheel runs down once its brake is on, and in which it comes up again */
const DOWN = 5, UP = 7;

export class Wheel {
  /** rad */ turned: number; /** 0 still, 1 as fast as it goes */ pace: number; braked = false;
  constructor(readonly id: string, pace = 1, turned = 0) { this.pace = pace; this.turned = turned; this.braked = pace === 0; }
  tick(dt: number): void { this.pace = this.braked ? Math.max(0, this.pace - dt / DOWN) : Math.min(1, this.pace + dt / UP); this.turned += STEP / BEAT * this.pace * dt; }
  /** 0 to 1 from one blade to the next */
  get beat(): number { const b = this.turned / STEP; return b - Math.floor(b); }
  /** where its shadow is on its way across the street, 0 to 1; null: none lies there */
  get shadow(): number | null { const k = (this.beat - SHADOW[0]) / (SHADOW[1] - SHADOW[0]); return k > 0 && k < 1 ? k : null; }
  /** m/s of its gust now, 0 between two. A slow wheel hardly blows */
  get gust(): number { const k = (this.beat - WIND[0]) / (WIND[1] - WIND[0]); return k > 0 && k < 1 ? Math.sin(k * Math.PI) * FORCE * this.pace * this.pace : 0; }
}
