// A sound that goes on for ever, in one or more layers that always fit: music (drums, bass and the rest) or a street.
// tools/sound/loop.py writes each file with a little of its own loop before and after, so that what the encoder adds at
// the ends is never heard. Every layer starts on the same tick; turning one up never moves it.

/** what tools/sound/pack.mjs writes beside the sound files */
export interface Loop { secs: number; pad: number; bpm?: number; bars?: number; /** such as 'A': loops of one key and one bpm may be heard together (deck.ts) */ key?: string; layers: readonly string[] }

export class Loops {
  readonly out: GainNode;
  private readonly gains = new Map<string, GainNode>();
  private sources: AudioBufferSourceNode[] = [];
  private began = 0;

  constructor(private readonly ctx: AudioContext, readonly loop: Loop, private readonly clips: ReadonlyMap<string, AudioBuffer>, out: AudioNode) {
    this.out = ctx.createGain();
    this.out.connect(out);
    for (const name of loop.layers) {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.out);
      this.gains.set(name, gain);
    }
  }

  get playing(): boolean { return this.sources.length > 0; }

  /** starts all layers together, `into` seconds from the loop's beginning. Those not named in `up` are silent */
  start(up: Readonly<Record<string, number>>, into = 0): void {
    this.stop(0);
    const at = this.ctx.currentTime + 0.05, { pad, secs } = this.loop;
    for (const [name, gain] of this.gains) {
      const source = this.ctx.createBufferSource(), clip = this.clips.get(name);
      if (!clip) continue;
      source.buffer = clip;
      source.loop = true;
      source.loopStart = pad;
      source.loopEnd = pad + secs;
      source.connect(gain);
      gain.gain.cancelScheduledValues(0);
      gain.gain.setValueAtTime(up[name] ?? 0, at);
      source.start(at, pad + (into % secs));
      this.sources.push(source);
    }
    this.began = at - (into % secs);
  }

  /** the layers' levels, reached in `secs`. With `bar`, it waits for the next bar line */
  mix(up: Readonly<Record<string, number>>, secs = 0.4, bar = false): number {
    const at = bar ? this.nextBar() : this.ctx.currentTime;
    for (const [name, gain] of this.gains) {
      const g = gain.gain, to = up[name] ?? 0;
      g.cancelAndHoldAtTime ? g.cancelAndHoldAtTime(at) : (g.cancelScheduledValues(at), g.setValueAtTime(g.value, at));
      // (setTargetAtTime is within 2% after four of its times)
      g.setTargetAtTime(to, at, Math.max(0.005, secs / 4));
    }
    return at;
  }

  /** when the next bar begins, on the context's clock */
  nextBar(): number {
    const { secs, bars = 1 } = this.loop, bar = secs / bars, now = this.ctx.currentTime;
    return this.began + Math.ceil((now - this.began + 0.02) / bar) * bar;
  }

  stop(secs = 0.3): void {
    const at = this.ctx.currentTime;
    for (const gain of this.gains.values()) { gain.gain.cancelScheduledValues(at); gain.gain.setTargetAtTime(0, at, Math.max(0.003, secs / 4)); }
    for (const s of this.sources) s.stop(at + secs * 1.3 + 0.01);
    this.sources = [];
  }
}

/** Phones decode at LOW Hz and hold a loop only while it plays.
 * A source the engine places in space needs one channel. A street
 * recording carries the positions of many sources between its ears. */
export const SPARE = { phone: false };
export const /** Hz: what sounds up to 12 kHz stays */ LOW = 24_000;
/** (whoever keeps his clips himself, such as the spoken lines, unpacks them here too) */ export async function unpacks(ctx: BaseAudioContext, bytes: ArrayBuffer, stereo = false): Promise<AudioBuffer> {
  if (!SPARE.phone || typeof OfflineAudioContext === 'undefined') return ctx.decodeAudioData(bytes);
  // (what a context unpacks comes at its own rate; one for a recording can have any, and is gone right after)
  const both = await new OfflineAudioContext(1, 1, LOW).decodeAudioData(bytes), n = both.numberOfChannels; if (n < 2 || (stereo && n === 2)) return both;
  const one = new AudioBuffer({ length: both.length, numberOfChannels: 1, sampleRate: both.sampleRate }), to = one.getChannelData(0);
  for (let c = 0; c < n; c++) { const from = both.getChannelData(c); for (let i = 0; i < to.length; i++) to[i]! += from[i]! / n; } return one;
}

const decoded = new Map<string, Promise<AudioBuffer>>();
/** a clip, fetched and decoded once. `long`: a loop, tens of seconds. On a phone it isn't kept here for the next one who asks */
export function clip(ctx: BaseAudioContext, url: string, long: boolean | 'field' = false): Promise<AudioBuffer> {
  const field = long === 'field', key = SPARE.phone && field ? 'stereo ' + url : url;
  let it = decoded.get(key);
  if (!it) {
    it = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }).then((b) => unpacks(ctx, b, field));
    const goes = (): unknown => decoded.delete(key); it.then(long && SPARE.phone ? goes : () => undefined, goes);
    decoded.set(key, it);
  }
  return it;
}
