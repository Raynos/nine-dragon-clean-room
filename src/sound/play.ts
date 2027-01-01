// One sound at a time, by name: a step on tile, a hook that bites, a door. Never the same take twice in a row, and never at
// quite the same pitch, so that forty steps are not one step forty times. The files are found by book.ts.
import { takes } from './book';
import { clip } from './loops';

/** what somebody walks on */
export const FLOORS = ['stone', 'wood', 'metal', 'tile', 'water', 'dirt'] as const;
export type Floor = (typeof FLOORS)[number];

export interface How { /** 1 is as it was mixed */ gain?: number; /** seconds from now */ wait?: number; /** seconds into the take */ offset?: number; /** -1 left to 1 right */ pan?: number; /** 1.1 is a tenth higher */ pitch?: number; /** how much the pitch wanders, 0.04 each way unless said */ wander?: number }

/** which of `n` takes comes next: any but the last one */
export function another(n: number, last: number, dice: number): number { return n < 2 ? 0 : last < 0 ? Math.floor(dice * n) % n : (last + 1 + (Math.floor(dice * (n - 1)) % (n - 1))) % n; }

export class Sounds {
  private readonly last = new Map<string, number>();
  constructor(private readonly ctx: AudioContext, private readonly out: AudioNode, private readonly dice: () => number = Math.random) {}
  /** fetches them beforehand, so that the first step is not late */
  async ready(...names: string[]): Promise<void> { await Promise.all(names.flatMap((n) => takes('effects', n).map((url) => clip(this.ctx, url)))); }
  /** null when there is no such sound */
  async play(name: string, { gain = 1, wait = 0, offset, pan = 0, pitch = 1, wander = 0.04 }: How = {}): Promise<AudioBufferSourceNode | null> {
    const all = takes('effects', name);
    if (!all.length) return null;
    const at = this.ctx.currentTime + wait, take = another(all.length, this.last.get(name) ?? -1, this.dice());
    this.last.set(name, take);
    const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
    source.buffer = await clip(this.ctx, all[take]);
    source.playbackRate.value = pitch * (1 + (this.dice() * 2 - 1) * wander);
    level.gain.value = gain * (1 + (this.dice() * 2 - 1) * wander * 3);
    source.connect(level);
    if (pan) { const side = this.ctx.createStereoPanner(); side.pan.value = pan; level.connect(side).connect(this.out); } else level.connect(this.out);
    const start = Math.max(at, this.ctx.currentTime);
    if (offset) source.start(start, offset);
    else source.start(start);
    return source;
  }
  step(floor: Floor, how?: How): Promise<AudioBufferSourceNode | null> { return this.play(`step-${floor}`, how); }
}
