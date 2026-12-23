// A night's work: round a yard at a walk, and call out when something moves. Then the ones who do not answer come over the wall, and
// it is a real fight.
import { at, off, show, wall, WALK, type GameKind, type Show, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Ask } from '../../play/ask';

interface Data { /** the round, x and z, left to right */ round: readonly (readonly [number, number])[]; /** what moves: at which point of the walk, where, and what it was */ moves: readonly { point: number; at: readonly [number, number]; is: 'man' | 'cat' | 'nobody'; dress?: string }[]; foes: readonly { kind: string; at: readonly [number, number] }[]; say: string; cues: { round: string; call: string };
  /** what stands on this yard, where it isn't the one of the plain stage: x, z, half its width, half its depth, how high */ blocks?: readonly (readonly [number, number, number, number, number])[];
  /** where the sergeant stands with his lamp: x, z, how high, which way he looks */ post?: readonly [number, number, number, number] }
const WAIT = guess('guard').wait, BLOCKS: NonNullable<Data['blocks']> = [[0, -3, 3, 1.4, 2.2], [-9, -6, 1.2, 1.2, 1.4], [9, 1, 1.2, 1.2, 1.4]], POST: NonNullable<Data['post']> = [0, -13, 3.1, 0];
class Guard extends Game {
  override readonly fights = true;
  private n = 0; private m = 0; private since = -1; private known = 0; private stood = 0; private fight = false; private begun = false; private readonly ask: Ask;
  constructor(private readonly d: Data) { super(); this.ask = { button: 'interact', say: d.say }; this.pace = WALK * 1.35; this.start = at(d.round[0][0], d.round[0][1] + 1); this.solids.push(...(d.blocks ?? BLOCKS).map(([x, z, hx, hz, high]) => wall(x, z, hx, hz, high))); }
  private point(n: number) { const [x, z] = this.d.round[n % this.d.round.length]; return at(x, z); }
  tick(w: World): void {
    if (this.over) return;
    if (!this.begun) { this.begun = true; w.cue(this.d.cues.round); }
    if (this.fight) { if (!w.left()) this.over = true; return; }
    const { d } = this, move = d.moves[this.m];
    if (this.known > 0) { if ((this.known -= w.dt) > 0) return; this.m++; this.since = -1; if (this.m === d.moves.length) { this.fight = true; this.pace = Infinity; w.send(d.foes.map((f) => ({ kind: f.kind, at: at(f.at[0], f.at[1]) }))); } return; }
    if (this.since >= 0) {
      // (something moved: he calls out, or it moves again)
      this.since += w.dt; this.light(this.ask);
      if (Math.floor(this.since / 1.4) !== Math.floor((this.since - w.dt) / 1.4)) w.sound('rustle', at(move.at[0], move.at[1]));
      if (this.heard(w) === 'done') { this.dark(); w.cue(d.cues.call); this.known = 2.4; if (move.is === 'cat') w.sound('cat', at(move.at[0], move.at[1])); } else if (this.since > WAIT) { this.tries++; this.since = 0; }
      return;
    }
    // the sergeant is watching: whoever stands about is told
    if ((this.stood = w.speed < 0.3 ? this.stood + w.dt : 0) > 5) { this.stood = 0; w.cue(d.cues.round); }
    if (off(w.him, this.point(this.n)) > 1.6) return;
    this.n++; w.sound('step');
    if (move && this.n >= move.point) { this.since = 0; w.sound('rustle', at(move.at[0], move.at[1])); }
  }
  show(): Show {
    const [px, pz, py, looks] = this.d.post ?? POST, move = this.d.moves[this.m], things: Show['things'] = [...this.solids.map((s) => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2] as const, hue: 0x6f6454 })), { at: at(px, pz, py - 0.1), size: [5, 0.2, 1.4], hue: 0x5a5a5e }], men: Show['men'] = [{ id: 'sergeant', at: at(px, pz, py), facing: looks, dress: 'baton', lamp: { far: 0, wide: 0, sure: 0 } }];
    if (move && this.since >= 0) {
      const [x, z] = move.at, shake = this.known > 0 ? 0 : Math.sin(this.since * 30) * 0.05 * Math.max(0, 1 - this.since % 1.4 * 2);
      things.push({ at: at(x + shake, z, 0.55), size: [1.1, 1.1, 1.1], hue: 0x8a7a5a });
      if (this.known > 0 && move.is === 'man') men.push({ id: 'moves', at: at(x - 1.2, z), facing: 0, dress: move.dress ?? 'runner', stance: 'hands_up' });
      if (this.known > 0 && move.is === 'cat') things.push({ at: at(x - 1 - (2.4 - this.known) * 3, z, 0.15), size: [0.4, 0.22, 0.14], hue: 0x2a2624 });
    }
    return show({ men, things, light: 0.4, mark: this.fight || this.since >= 0 ? null : this.point(this.n) });
  }
  wise(): Wise { return this.fight ? { fight: true } : this.since >= 0 ? { press: this.known <= 0 && this.since > 0.5 } : { to: this.point(this.n) }; }
}
export default { kind: 'guard', make: (d) => new Guard(d), faults: (d) => (d.moves?.length && d.foes?.length ? [] : ['something has to move, and somebody has to come']) } satisfies GameKind<Data>;
