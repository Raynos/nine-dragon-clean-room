// Sitting still, and listening. Sounds come and go. With `the` among them, that is the one to answer, and the others are only a
// house at night. Without one he hears it all to the end.
import { at, show, USE, type GameKind, type Show, type Wise, type World, Game } from '../game';

interface Heard { /** seconds after it begins */ at: number; sound: string; /** where it begins and ends, from him: how far (m), and on which side, -1 to 1 */ from: number; to: number; side?: number; /** steps it takes, and seconds from one to the next */ steps?: number; every?: number; /** a longer stop before that step */ stops?: { step: number; secs: number }; cue?: string; the?: true; /** shoes that go by, by their hue */ shoes?: number }
interface Data { sounds: readonly Heard[]; /** the light goes out then (s) */ dark: number; /** how long he has to answer (s) */ answer: number; end: number; /** what the button says */ say?: string }
class Listen extends Game {
  private t = 0; private readonly told = new Set<string>(); private near: Heard | null = null; private last = -1;
  private readonly ask: typeof USE;
  constructor(private readonly d: Data) { super(); this.ask = d.say ? { ...USE, say: d.say } : USE; this.start = at(0, 0); this.pinned = this.start; this.view = { from: at(0, -1.02, 1), to: at(0, -2.5, 0.42) }; }
  private when(s: Heard, n: number): number { return s.at + n * (s.every ?? 0.5) + (s.stops && n >= s.stops.step ? s.stops.secs : 0); }
  private get the(): Heard | undefined { return this.d.sounds.find((s) => s.the); }
  private get due(): boolean { const s = this.the; return !!s && this.t >= this.when(s, (s.steps ?? 1) - 1) && this.t <= this.when(s, (s.steps ?? 1) - 1) + this.d.answer; }
  private place(s: Heard, k: number): { x: number; z: number } { const r = s.from + (s.to - s.from) * k, side = (s.side ?? 0) + (s.shoes ? (k - 0.5) * 2 : 0); return { x: side * Math.max(2, r * 0.7), z: -r }; }
  tick(w: World): void {
    if (this.over) return;
    this.t += w.dt; this.last += w.dt;
    for (const [i, s] of this.d.sounds.entries()) for (let n = 0; n < (s.steps ?? 1); n++) {
      if (this.told.has(`${i}.${n}`) || this.t < this.when(s, n)) continue;
      this.told.add(`${i}.${n}`);
      const p = this.place(s, n / Math.max(1, (s.steps ?? 1) - 1)); w.sound(s.sound, at(p.x, p.z), 1);
      if (s.cue && n === (s.the ? (s.steps ?? 1) - 1 : ((s.steps ?? 1) - 1) >> 1)) w.cue(s.cue);
      this.near = s;
    }
    if (this.the) {
      this.light(this.ask);
      if (this.heard(w) === 'done') { if (this.due) { this.over = true; this.dark(); return; } 
        // (it was only the shutter: whoever stands out there has heard him too, and is in no hurry now)
        this.tries++; this.last = 0; this.dark(); this.t = 0; this.told.clear(); return;
      }
      // (nobody answered: whoever it is goes away, and comes back)
      if (this.t > this.d.end) { this.t = 0; this.told.clear(); this.tries++; }
    } else if (this.t > this.d.end) this.over = true;
  }
  show(): Show {
    const s = this.near, n = s?.steps ?? 1, k = s ? Math.min(1, Math.max(0, (this.t - s.at) / Math.max(0.1, this.when(s, n - 1) - s.at))) : 0, there = s?.shoes !== undefined && this.t < this.when(s, n - 1) + 0.6, p = s ? this.place(s, k) : { x: 0, z: 0 };
    const lift = Math.abs(Math.sin((this.t - (s?.at ?? 0)) / (s?.every ?? 0.5) * Math.PI)) * 0.07;
    return show({
      things: [
        // (a cloth hangs in front of him, down to the shins of whoever goes by)
        { at: at(0, -2, 1.75), size: [8, 2.4, 0.04], hue: 0x5a6672 }, { at: at(0, -2.9, 0.01), size: [8, 0.02, 2.2], hue: 0x7a7266 },
        ...(there ? [-0.13, 0.13].map((dx, i) => ({ at: at(p.x + dx, -2.4 + dx * 0.6, 0.06 + (i ? lift : 0.07 - lift)), size: [0.27, 0.11, 0.1] as const, hue: s!.shoes! })) : []),
      ], light: this.t > this.d.dark ? 0.12 : 0.7,
    });
  }
  wise(): Wise { return { press: this.due }; }
}
export default { kind: 'listen', make: (d) => new Listen(d), faults: (d) => [...(d.sounds?.length >= 3 ? [] : ['three sounds or more']), ...(d.sounds?.filter((s) => s.the).length > 1 ? ['only one of them is the one'] : [])] } satisfies GameKind<Data>;
