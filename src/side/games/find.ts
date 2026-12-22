// The one that is not like the others, and nobody says which: he goes and looks at it close to. A wire that leads to no window,
// a blanket folded in three. A wrong one costs him only the walk.
import { at, off, seen, show, wall, type GameKind, type Line, type Show, type Thing, type Wise, type World, Game } from '../game';
import { guess } from '../guesses';
import type { Vec } from '../../core/hook';
import type { Ask } from '../../play/ask';

interface Data {
  /** what can be looked at. `is`: how it is drawn. `right`: all of these have to be found */
  spots: readonly { at: readonly [number, number]; is: 'bunk' | 'window' | 'drain'; folds?: number; right?: boolean; cue?: string; sound?: string }[];
  /** what leads there, over the ground: x, height, z */
  wires?: readonly (readonly (readonly [number, number, number])[])[];
  boxes?: readonly (readonly [number, number, number, number, number])[];
  /** the way between the rows, x: for the one who plays it by himself */ aisle?: number;
  start: readonly [number, number]; say: string; light?: number;
}
const N = guess('find');
class Find extends Game {
  private readonly seenAlready = new Set<number>(); private on = -1; private wrong = 0; private readonly ask: Ask;
  constructor(private readonly d: Data) { super(); this.start = at(d.start[0], d.start[1]); this.ask = { button: 'interact', how: 'hold', secs: N.looks, say: d.say }; this.solids.push(...(d.boxes ?? []).map(([x, z, hx, hz, high]) => wall(x, z, hx, hz, high))); }
  private p(i: number): Vec { return at(this.d.spots[i].at[0], this.d.spots[i].at[1]); }
  tick(w: World): void {
    if (this.over) return;
    this.wrong = Math.max(0, this.wrong - w.dt);
    const i = this.d.spots.map((_, n) => n).filter((n) => !this.seenAlready.has(n) && off(w.him, this.p(n)) < N.near).sort((a, b) => off(w.him, this.p(a)) - off(w.him, this.p(b)))[0] ?? -1;
    if (i !== this.on) { this.on = i; this.dark(); }
    if (i < 0) return;
    this.light(this.ask);
    if (this.heard(w) !== 'done') return;
    this.dark(); this.on = -1; this.seenAlready.add(i);
    const s = this.d.spots[i]; if (s.sound) w.sound(s.sound, this.p(i)); if (s.cue) w.cue(s.cue);
    if (!s.right) { this.tries++; this.wrong = 1; w.sound('no'); return; }
    w.sound('yes'); if (this.d.spots.every((x, n) => !x.right || this.seenAlready.has(n))) this.over = true;
  }
  show(): Show {
    const things: Thing[] = this.solids.map((s) => seen(s, 0x7a7468)), lines: Line[] = (this.d.wires ?? []).flatMap((w) => w.slice(1).map((b, i) => ({ from: { x: w[i][0], y: w[i][1], z: w[i][2] }, to: { x: b[0], y: b[1], z: b[2] }, hue: 0x15171a, thick: 0.035 })));
    this.d.spots.forEach((s, i) => {
      const { x, z } = this.p(i), looked = this.seenAlready.has(i);
      if (s.is === 'window') things.push({ at: at(x, z - 0.6, 1.5), size: [0.9, 1.1, 0.1], hue: 0xffc070, glow: true });
      else if (s.is === 'drain') things.push({ at: at(x, z - 0.6, 0.7), size: [0.16, 1.4, 0.16], hue: 0x4d5458 });
      else {
        const f = s.folds ?? 0; things.push({ at: at(x, z - 1.5, 0.3), size: [0.95, 0.6, 1.9], hue: 0x55483c }, { at: at(x, z - 2.15, 0.67), size: [0.7, 0.14, 0.4], hue: 0xd8d2c2 });
        // (folded in two is thick, in three is thinner with two lines on it; none at all lies as he left it)
        if (f) for (let k = 0; k < f; k++) things.push({ at: at(x, z - 0.95, 0.66 + k * 0.085), size: [0.74, 0.07, 0.48], hue: k % 2 ? 0x5c7480 : 0x7893a0 }); else things.push({ at: at(x + 0.08, z - 1.3, 0.64), size: [0.9, 0.08, 1.2], hue: 0x6d8794, turn: 0.18 });
      }
      if (looked) things.push({ at: at(x, z - 0.1, 0.02), size: [0.5, 0.02, 0.08], hue: s.right ? 0xe8c468 : 0x4a4a4a, glow: !!s.right });
    });
    return show({ things, lines, light: this.d.light ?? 0.8 });
  }
  wise(him: Vec): Wise { const n = this.d.spots.findIndex((s, i) => s.right && !this.seenAlready.has(i)); if (n < 0) return {};
    const to = this.p(n), x = this.d.aisle;
    if (off(him, to) < N.near * 0.6) return { press: true };
    if (x !== undefined && Math.abs(him.z - to.z) > 1) return { to: Math.abs(him.x - x) > 0.4 ? at(x, him.z) : at(x, to.z) };
    return { to };
  }
}
export default { kind: 'find', make: (d) => new Find(d), faults: (d) => { const r = d.spots?.filter((s) => s.right).length ?? 0; return [...(r ? [] : ['none of them is the right one']), ...(r < (d.spots?.length ?? 0) ? [] : ['all of them are right, so there is nothing to find'])]; } } satisfies GameKind<Data>;
