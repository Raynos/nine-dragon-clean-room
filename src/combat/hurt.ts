// Being hit (row P4): what a blow does to him by how much of his health it took, and the hold of a blow, which stops the two
// it is between and nobody else. Nothing here draws and nothing here is the city's.
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { Tell } from './events';

/** He flinches and fights on; he staggers; he goes down. */
export type Reaction = 'flinch' | 'stagger' | 'down';

export const HURT = {
  /** from this share of his full health on it staggers him, and from this one it puts him on his back */
  staggers: 0.095, floors: 0.22,
  /** a stagger takes his hands and feet from him this long (s) */
  stagger: 0.25,
  /** on the ground this long, up on his feet at the end of it, and from here on he may roll out instead */
  down: 1.2, roll: 0.42,
  /** the last so much of it is getting up */
  rise: 0.55,
  /** he is thrown back at least this fast when he goes down (m/s, for 0.16 s) */
  thrown: 5,
  /** a blow he only flinches at moves him all the same from this knock on (m/s): a shield's shove, a spear's shaft */
  pushes: 6,
  /** hold of a blow on him, in ticks */
  stop: { flinch: 3, stagger: 4, down: 6 },
} as const;

/**
 * By the share of his full health. Foes hit a little harder with each level (`bite` in balance.ts: a quarter more by level 6),
 * and `amount` is without that: by the bare numbers every plain blow would put him on his back from level 5 on (28 blows of
 * 28, in twelve bot fights), and there would be one reaction and not three.
 */
export function reactionTo(amount: number, full: number): Reaction {
  const share = amount / full;
  return share >= HURT.floors ? 'down' : share >= HURT.staggers ? 'stagger' : 'flinch';
}

/** what bruises, burns or catches and does not cut: no blood from these (src/foes/data.ts and src/foes/kinds) */
const BLUNT = new Set(['swing', 'high', 'charge', 'heave', 'hook', 'backhand', 'slam', 'butt', 'shove', 'kick', 'whip', 'club', 'pole', 'shaft', 'press', 'feet', 'lob', 'flame', 'wrench', 'dart']);
export const cuts = (t: Tell): boolean => !BLUNT.has(t.attack.id);

/** where a man who is knocked the way (dx, dz) lies when he faces `facing`: on his back when it took him from the front */
export function fallWay(facing: number, dx: number, dz: number): 'back' | 'front' | 'left' | 'right' {
  const s = Math.sin(facing), c = Math.cos(facing), ahead = dx * s + dz * c, left = dx * c - dz * s;
  return Math.abs(ahead) >= Math.abs(left) * 0.8 ? (ahead < 0 ? 'back' : 'front') : left > 0 ? 'left' : 'right';
}

/** Who stands still for a blow, and for how many ticks more. Everybody else goes on, and so does the clock. */
export class Hold {
  private left = 0;
  private readonly foes = new Map<Foe, number>();
  /** as they are in this tick: `next` has counted them down */
  private still = false;
  private readonly stood = new Set<Foe>();
  begin(ticks: number, foe?: Foe): void {
    this.left = Math.max(this.left, ticks);
    if (foe && ticks > 0) this.foes.set(foe, Math.max(this.foes.get(foe) ?? 0, ticks));
  }
  /** another one the same blow went through: held as long as he still is */
  join(foe: Foe): void { if (this.left > 0) this.foes.set(foe, Math.max(this.foes.get(foe) ?? 0, this.left)); }
  /** one tick goes by */
  next(): void {
    this.still = this.left > 0; if (this.still) this.left--;
    this.stood.clear();
    for (const [f, n] of this.foes) { this.stood.add(f); if (n > 1) this.foes.set(f, n - 1); else this.foes.delete(f); }
  }
  /** he, in this tick; and before the next one begins */
  get himNow(): boolean { return this.still; }
  get him(): boolean { return this.left > 0; }
  has(f: Foe): boolean { return this.foes.has(f); }
  /**
   * A foe who stands still this tick: his warning waits with him, and its blow comes that much later. Without this he would
   * come out of the hold with his blow already due.
   */
  waits(f: Foe): boolean {
    if (!this.stood.has(f)) return false;
    const t = f.act?.tell as { t0: number; strikeAt: number; struck: boolean } | undefined;
    if (t && !t.struck) { t.t0 += M.tick; t.strikeAt += M.tick; }
    return true;
  }
  /** he slips out of it: somebody else's blow is on its way */
  letGo(): void { this.left = 0; this.still = false; }
  clear(): void { this.left = 0; this.still = false; this.foes.clear(); this.stood.clear(); }
}
