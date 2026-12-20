// The voice clips in memory, in two steps. `near`: the files of what comes soon (a quest), small, fetched two at a time in
// the order given. `want`: unpacked and ready to sound (a scene, the next few things said), large, so few. What nobody names
// is let go. A clip that will not load leaves its line silent and everything else as it was.
import { analyseSpeech, type MouthTrack as Heard } from '../../hero/anim/lipsync';
import type { MouthTrack } from '../../scene/mouth';
import type { LineId } from './lines';

/** one take of one line, as `ling.tease.2` */
export type TakeKey = `${LineId}.${number}`;
/** where clips come from: files beside the game, or a fake in a test */
export interface VoiceSource {
  clip(key: string, stop: AbortSignal): Promise<ArrayBuffer>;
  track(key: string, stop?: AbortSignal): Promise<MouthTrack>;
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
/** files held packed, in bytes: a second of speech is 6.4 KB, a whole quest under half a megabyte */
const PACKED = { phone: 1.5e6, desktop: 6e6 } as const;
/** and fetched at once, so a quest's voices never crowd out the city's own files */
const AT_ONCE = 2;
interface File { key: string; buf: ArrayBuffer | null; got: Promise<ArrayBuffer>; stop: AbortController; failed: boolean }

export class Shelf {
  private slots = new Map<string, Slot>();
  private wants = new Map<string, readonly string[]>();
  private wanted = new Set<string>();
  private files = new Map<string, File>();
  private ahead: string[] = [];
  private clock = 0;
  readonly failures: string[] = [];

  constructor(private from: VoiceSource, private unpack: (b: ArrayBuffer) => Promise<AudioBuffer>, private tier: keyof typeof SPARE = 'desktop') {}

  /** The takes whose files to have at hand, soonest first; all of them, every time. */
  near(keys: Iterable<string>): void {
    this.ahead = [...new Set(keys)];
    const keep = new Set(this.ahead);
    for (const [k, f] of this.files) if (f.failed || (!keep.has(k) && !this.wanted.has(k))) { if (!f.buf) f.stop.abort(); this.files.delete(k); }
    this.pump();
  }
  /** bytes of files held packed */
  get packed(): number { let n = 0; for (const f of this.files.values()) n += f.buf?.byteLength ?? 0; return n; }
  private pump(): void {
    let open = 0;
    for (const f of this.files.values()) if (!f.buf && !f.failed) open++;
    for (const k of this.ahead) {
      if (open >= AT_ONCE || this.packed > PACKED[this.tier]) return;
      if (!this.files.has(k) && !this.slots.get(k)?.buf) { this.file(k); open++; }
    }
  }
  private file(key: string): File {
    const had = this.files.get(key);
    if (had && !had.failed) return had;
    const stop = new AbortController(), f: File = { key, buf: null, stop, failed: false, got: this.from.clip(key, stop.signal) };
    this.files.set(key, f);
    f.got.then((b) => { f.buf = b; }, () => { f.failed = true; }).then(() => { if (this.files.get(key) === f) this.pump(); });
    return f;
  }

  /**
   * The takes that may be spoken next: all that this asker (`by`) may need, every time. What is new is fetched and unpacked,
   * what is no longer named may go.
   */
  want(keys: Iterable<string>, by = 'scene'): void {
    this.wants.set(by, [...keys]);
    this.wanted = new Set([...this.wants.values()].flat());
    this.clock++;
    for (const k of this.wanted) { const s = this.slots.get(k); if (s) s.used = this.clock; else this.fetch(k); }
    for (const [k, s] of this.slots) if (!s.done && !this.wanted.has(k)) { s.stop.abort(); this.slots.delete(k); if (!this.ahead.includes(k)) { this.files.get(k)?.stop.abort(); this.files.delete(k); } }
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
    const ahead = this.ahead.includes(key), file = this.file(key);
    // (unpacking takes the bytes away, so a file to be kept is copied)
    const clip = file.got.then((b) => {
      if (!ahead && this.files.get(key) === file) this.files.delete(key);
      return s.stop.signal.aborted ? null : this.unpack(ahead ? b.slice(0) : b);
    }).catch(failed('clip')).then((buf) => { s.buf = buf; });
    const mouth = this.from.track(key, s.stop.signal).catch(failed('track')).then((track) => { s.track = track; });
    void Promise.all([clip, mouth]).then(() => {
      if (this.slots.get(key) !== s) return; // let go meanwhile
      s.heard = s.buf && !s.track ? analyseSpeech(s.buf.getChannelData(0), s.buf.sampleRate) : null;
      s.done = true;
      this.trim();
    });
  }
  private trim(): void {
    let spare = 0;
    const idle = [...this.slots.values()].filter((s) => s.done && !this.wanted.has(s.key)).sort((a, b) => b.used - a.used);
    for (const s of idle) { spare += s.buf?.duration ?? 0; if (spare > SPARE[this.tier] || !s.buf) this.slots.delete(s.key); }
  }
}
