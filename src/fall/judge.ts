// Who falls. It keeps what stands, and when pieces are lost it asks again, round by round, until nothing more goes. It gives the
// answer settle() gives, but asks only of the buildings that can have changed: it starts at what was lost, and goes on to the
// neighbours of whatever changed, until a round at the edge of all that changes nothing. In a big tower that still takes many
// pictures, so the game keeps its judge in a thread of its own (asker.ts), and each round falls as soon as it is known.
import { copy, solve, touched, type Graph, type State } from './graph';
import { tips } from './steady';

export class Judge {
  /** all that is lost: blasted, fallen, crushed */
  readonly dead: Uint8Array;
  state: State;
  /** owners where something changed since it was last asked whether anything goes over */
  private readonly unsure = new Set<string>();
  constructor(readonly graph: Graph) { this.dead = new Uint8Array(graph.pieces.length); this.state = solve(graph, this.dead); }

  /** These are gone. Each round it gives is what goes next: with nothing under it, crushed, or over its edge. (The first is not `ids` themselves) */
  *lose(ids: readonly number[]): Generator<number[]> {
    const { graph: g, dead } = this, own = new Set<string>(), lost = (l: readonly number[]): void => { for (const i of l) { dead[i] = 1; own.add(g.pieces[i].owner); } };
    lost(ids);
    for (;;) {
      const asked = this.again(own), go = new Set<number>(this.state.over);
      for (const f of this.state.overFrames) for (const i of g.frames[f].ids) go.add(i);
      for (const l of asked) for (const i of g.layers[l]) if (!this.state.stands[i]) go.add(i);
      let now = [...go].filter((i) => !dead[i]);
      if (!now.length) { const near = new Set(this.unsure); for (const o of this.unsure) for (const q of g.near.get(o) ?? []) near.add(q); this.unsure.clear(); now = [...new Set(tips(g, this.state, near))].filter((i) => !dead[i]); }
      if (!now.length) return; lost(now); yield now;
    }
  }
  /** it stands without these, as a save left it: nothing is asked to fall */
  without(ids: readonly number[]): void { const own = new Set<string>(); for (const i of ids) { this.dead[i] = 1; own.add(this.graph.pieces[i].owner); } if (own.size) this.again(own); }
  /** stands, loads and reaches again, for these owners and whoever they change. Returns the layers it asked */
  private again(own: Set<string>): number[] {
    const { graph: g, state: was } = this;
    for (;;) {
      const only = touched(g, own), st = solve(g, this.dead, copy(was), only), n = own.size;
      for (const l of only) for (const i of g.layers[l]) if (st.stands[i] !== was.stands[i] || st.mode[i] !== was.mode[i] || st.load[i] !== was.load[i] || st.used[i] !== was.used[i] || st.past[i] !== was.past[i]) own.add(g.pieces[i].owner);
      if (own.size === n) { this.state = st; for (const o of own) this.unsure.add(o); return only; }
    }
  }
}
