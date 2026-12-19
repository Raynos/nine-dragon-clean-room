// The voice clips in memory: only the ones asked for, and few of the last. The caller says which takes it may need
// soon; the rest are let go. A clip that will not load leaves its line silent and everything else as it was.
import { analyseSpeech, type MouthTrack as Heard } from '../../hero/anim/lipsync';
import type { MouthTrack } from '../../scene/mouth';
import type { LineId } from './lines';

/** one take of one line, as `ling.tease.2` */
export type TakeKey = `${LineId}.${number}`;
/** where clips come from: files beside the game, or a fake in a test */
export interface VoiceSource {
  clip(key: string, stop: AbortSignal): Promise<ArrayBuffer>;
  track(key: string): Promise<MouthTrack>;
}
export interface Voiced {
  buf: AudioBuffer | null;
  track: MouthTrack | null;
  /** only for a clip with no baked track: the mouth worked out from its sound, rougher */
  heard: Heard | null;
}
interface Slot extends Voiced { key: string; stop: AbortController; done: boolean; used: number }

/** seconds of sound kept after use, in case it is said again: a minute is 10 MB once unpacked */
const SPARE = { phone: 20, desktop: 120 } as const;

export class Shelf {
  private slots = new Map<string, Slot>();
  private wanted = new Set<string>();
  private clock = 0;
  readonly failures: string[] = [];

  constructor(private from: VoiceSource, private unpack: (b: ArrayBuffer) => Promise<AudioBuffer>, private tier: keyof typeof SPARE = 'desktop') {}

  /** the takes that may be spoken soon: all of them, every time. What is new is fetched, what is no longer named may go. */
  want(keys: Iterable<string>): void {
    this.wanted = new Set(keys);
    this.clock++;
    for (const k of this.wanted) { const s = this.slots.get(k); if (s) s.used = this.clock; else this.fetch(k); }
    for (const [k, s] of this.slots) if (!s.done && !this.wanted.has(k)) { s.stop.abort(); this.slots.delete(k); }
    this.trim();
  }
  get(key: string): Voiced | null { return this.slots.get(key) ?? null; }
  /** loaded, or known not to load */
  ready(key: string): boolean { return this.slots.get(key)?.done ?? false; }
  /** seconds of unpacked sound held now */
  get seconds(): number { let n = 0; for (const s of this.slots.values()) n += s.buf?.duration ?? 0; return n; }

  private fetch(key: string): void {
    const s: Slot = { key, buf: null, track: null, heard: null, stop: new AbortController(), done: false, used: this.clock };
    this.slots.set(key, s);
    const failed = (what: string) => (e: unknown) => { if (!s.stop.signal.aborted) this.failures.push(`${key} ${what}: ${(e as Error)?.message ?? e}`); return null; };
    // apart: a mouth without its sound still moves, and a sound without its mouth is still heard
    const clip = this.from.clip(key, s.stop.signal).then((b) => (s.stop.signal.aborted ? null : this.unpack(b))).catch(failed('clip'));
    void Promise.all([clip, this.from.track(key).catch(failed('track'))]).then(([buf, track]) => {
      if (this.slots.get(key) !== s) return; // let go meanwhile
      s.buf = buf; s.track = track; s.heard = buf && !track ? analyseSpeech(buf.getChannelData(0), buf.sampleRate) : null; s.done = true;
      this.trim();
    });
  }
  private trim(): void {
    let spare = 0;
    const idle = [...this.slots.values()].filter((s) => s.done && !this.wanted.has(s.key)).sort((a, b) => b.used - a.used);
    for (const s of idle) { spare += s.buf?.duration ?? 0; if (spare > SPARE[this.tier] || !s.buf) this.slots.delete(s.key); }
  }
}
