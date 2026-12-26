// The voice of a talk: one line at a time. A tap fades it out in under a tenth of a second, and the next begins.
// The words never wait for it: a clip that is late, missing or switched off leaves the talk as it is.

import { SPARE, unpacks } from '../sound/loops';
import { evens } from './even';

/** a voice is gone this long after the tap (s) */
export const FADE = 0.08;
/** between his reply and the answer to it (s) */
const BREATH = 0.12;
/** so many lines that have been said a phone keeps, for whoever hears one again. The older ones go: a mission has hundreds, and they stayed until the page was closed */
export const KEPT = 10;

export class Voices {
  private readonly clips = new Map<string, Promise<AudioBuffer | null>>();
  private now: { gain: GainNode; sources: AudioBufferSourceNode[] } | null = null;
  private turn = 0; private ends = 0; private last = ''; private readonly even = new WeakMap<AudioBuffer, number>();
  private readonly takes = new Map<string, number>(); /** said already, the last one at the end */ private said: string[] = [];

  /** `find`: where the takes of a voice are, best first. `out`: the speech bus of whoever mixes */
  constructor(private readonly ctx: AudioContext, private readonly find: (voice: string) => readonly string[] | Promise<readonly string[]>, private readonly out: AudioNode = ctx.destination) {}

  /** the name of what is heard now, and null in silence. While a voice is heard everything else steps back (audio/engine.ts, `yields`) */
  get sounds(): string | null { return this.now && this.ctx.currentTime < this.ends ? this.last : null; }

  /** have them ready before they are wanted */
  warm(voices: readonly string[]): void { for (const v of voices) void this.warms(v); }
  /** (only the take that is said next: a line of the first missions has up to three) */
  private async warms(voice: string): Promise<void> { const takes = await this.find(voice), url = takes[(this.takes.get(voice) ?? 0) % takes.length]; if (url) void this.clip(url); }

  /** Says these, one after the other, over whatever was being said. How long it will take (s); 0 when there is no voice, or something else is said by now */
  async say(...voices: string[]): Promise<number> {
    this.stop();
    const turn = ++this.turn;
    const clips = await Promise.all(voices.map(async (v) => {
      const n = this.takes.get(v) ?? 0; this.takes.set(v, n + 1);
      const takes = await this.find(v), url = takes[n % takes.length];
      if (!url) return null; const clip = this.clip(url); /* (what is only ready, and not said yet, isn't counted) */ this.said = [...this.said.filter((u) => u !== url), url]; return clip;
    }));
    if (SPARE.phone) for (const u of this.said.splice(0, Math.max(0, this.said.length - Math.max(KEPT, voices.length)))) this.clips.delete(u);
    if (turn !== this.turn) return 0;
    const gain = this.ctx.createGain(), sources: AudioBufferSourceNode[] = [];
    gain.connect(this.out);
    const from = this.ctx.currentTime + 0.01;
    let at = from;
    for (const clip of clips) {
      if (!clip) continue;
      const source = this.ctx.createBufferSource();
      source.buffer = clip;
      const level = this.ctx.createGain(); level.gain.value = this.even.get(clip) ?? 1; source.connect(level); level.connect(gain);
      source.start(at);
      at += clip.duration + BREATH;
      sources.push(source);
    }
    if (sources.length) { this.now = { gain, sources }; this.ends = at - BREATH; this.last = voices[0]!; } else gain.disconnect();
    sources.at(-1)?.addEventListener('ended', () => gain.disconnect());
    return sources.length ? at - BREATH - from : 0;
  }

  stop(): void {
    this.turn++;
    const was = this.now, at = this.ctx.currentTime;
    this.now = null;
    if (!was) return;
    was.gain.gain.setValueAtTime(1, at);
    was.gain.gain.linearRampToValueAtTime(0, at + FADE);
    for (const s of was.sources) s.stop(at + FADE + 0.01);
  }

  private clip(url: string): Promise<AudioBuffer | null> {
    let clip = this.clips.get(url);
    if (!clip) {
      clip = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => unpacks(this.ctx, b)).then((b) => { this.even.set(b, evens(b.getChannelData(0), b.sampleRate)); return b; }).catch(() => { this.clips.delete(url); return null; });
      this.clips.set(url, clip);
    }
    return clip;
  }
}
