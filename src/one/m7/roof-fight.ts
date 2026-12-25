// Mission 7, the fights on the roof of the company's lift (missions/m06-m10.md, "5. The lift"): who comes at which bridge, and when.
// Data and counting only, no picture and no page: the beat (beats.ts) asks every tick and sends whoever is due.
//   bridge 1   two hook men from the walkways at the sides
//   bridge 2   the watcher drone; and one more hook man, so that its light is something to fear
//   bridge 3   the guards: four if it marked him, two if not
//   bridge 4   the winchman, who is after the brake. If he gets there, two more men come
/** left and right: over that edge of the roof. `walk-`: he stays on the walkway at that side, over a gap, and throws from there (his mind's `across`) */
export type Side = 'left' | 'right' | 'rails' | 'open' | 'walk-left' | 'walk-right';
/** the walkways, along both long sides of the car and going up with it: how far their middle is from the roof's edge, how wide and how long (m) */
export const WALK = { off: 2.4, wide: 1.4, long: 4 } as const;
export interface Comer { kind: 'hookman' | 'watcher' | 'baton' | 'shield' | 'winchman'; /** the edge of the roof he comes over */ from: Side; /** s after the bridge */ after: number; /** only if the drone has marked him by then */ marked?: true; /** only once the brake is pulled: s after that */ braked?: true }
export interface Wave { bridge: 1 | 2 | 3 | 4; says: string; men: readonly Comer[] }

export const LEVEL = 7;
/** never more on the roof at once than so many men, and so many machines: whoever is due waits at the edge until there is room */
export const MOST = { men: 4, drones: 1 } as const;
/** s: with nobody left on the roof the next one comes no later than that. (He stood there for seven seconds with nothing to do) */
export const SOON = 1.5;
export const waves: readonly Wave[] = [
  { bridge: 1, says: 'the red rag, and the hook that pulls its own man off', men: [{ kind: 'hookman', from: 'walk-left', after: 1.5 }, { kind: 'hookman', from: 'walk-right', after: 7 }] },
  { bridge: 2, says: 'a light that must not stay on him', men: [{ kind: 'watcher', from: 'open', after: 1 }, { kind: 'hookman', from: 'walk-left', after: 12 }] },
  { bridge: 3, says: 'round the winch, and under the beams', men: [
    { kind: 'baton', from: 'left', after: 1 }, { kind: 'shield', from: 'right', after: 2.5 }, { kind: 'baton', from: 'right', after: 9, marked: true }, { kind: 'baton', from: 'left', after: 11, marked: true }] },
  { bridge: 4, says: 'keep him off the brake', men: [{ kind: 'winchman', from: 'open', after: 1.5 }, { kind: 'baton', from: 'left', after: 1, braked: true }, { kind: 'baton', from: 'right', after: 3, braked: true }] },
];

/** Counts who is due. `at` for each bridge as the car passes it; then `tick` every tick, which names those to send now */
export class Roof {
  /** the drone's light has stayed on him once since bridge 2 */
  marked = false;
  private wave: Wave | null = null; private t = 0; private since = -1; private due: Comer[] = []; private left: Comer[] = [];
  /** the car passes that bridge. Whoever of the last wave has not come by now does not come any more */
  at(bridge: Wave['bridge']): void { this.wave = waves.find((w) => w.bridge === bridge)!; this.t = 0; this.since = -1; this.due = []; this.left = [...this.wave.men]; }
  /** nobody is left to come for the bridge he is at; those the brake would bring are not waited for */
  get out(): boolean { return !this.due.length && this.left.every((c) => c.braked && this.since < 0); }
  tick(dt: number, now: { men: number; drones: number; braked: boolean }): Comer[] {
    this.t += dt; if (now.braked) this.since = this.since < 0 ? 0 : this.since + dt;
    if (!now.men && !now.drones && !this.due.length) {
      const still = this.left.filter((c) => !c.braked), comes = still.filter((c) => !c.marked || this.marked); /* (whom only the drone's mark would bring is not waited for) */
      if (still.length) this.t = Math.max(this.t, comes.length ? Math.min(...comes.map((c) => c.after)) - SOON : Math.max(...still.map((c) => c.after)));
    }
    this.left = this.left.filter((c) => {
      if ((c.braked ? this.since : this.t) < c.after) return true;
      if (!c.marked || this.marked) this.due.push(c); return false;
    });
    const go: Comer[] = []; let { men, drones } = now;
    this.due = this.due.filter((c) => { const drone = c.kind === 'watcher'; if (drone ? drones >= MOST.drones : men >= MOST.men) return true; if (drone) drones++; else men++; go.push(c); return false; });
    return go;
  }
}
