// The music player. Each picture the game says how high he is and whether they fight (ear.ts); deck.ts decides what is heard and
// from when, and this plays it. Which piece plays where is one list: score.ts.
import { loopClips } from './book';
import { Deck, type Line, type Tune, type Voice, type Want } from './deck';
import { Ear, type Heard } from './ear';
import { made, render, RATE } from './made';
import { FIGHT, PIECES } from './score';

export interface Piece extends Tune { pad: number; clips: ReadonlyMap<string, AudioBuffer> }
const breath = (): Promise<void> => new Promise((done) => { setTimeout(done, 0); });

/** computes a layer: here, or in a worker (city.ts) */
export type Make = (name: string, layer: string) => ReturnType<typeof render> | Promise<ReturnType<typeof render>>;
/** a line of the list, ready to be played */
export async function openPiece(ctx: BaseAudioContext, play: string, make: Make = render): Promise<Piece> {
  if (!play.startsWith('made:')) { const { loop, clips } = await loopClips(ctx, play); return { ...loop, clips }; }
  const name = play.slice(5), tune = made(name), clips = new Map<string, AudioBuffer>();
  // (a breath between two layers: a picture may be waiting)
  for (const layer of tune.layers) { await breath(); const x = await make(name, layer), b = ctx.createBuffer(1, x.length, RATE); b.copyToChannel(x, 0); clips.set(layer, b); }
  return { secs: tune.secs, bars: tune.bars, bpm: tune.bpm, key: tune.key, layers: tune.layers, pad: 0, clips };
}

interface Sounding { all: GainNode; layers: Map<string, GainNode>; sources: AudioBufferSourceNode[]; ends: number }

export class Music {
  readonly deck: Deck;
  readonly out: GainNode;
  private readonly book = new Map<string, Piece>();
  private readonly ear = new Ear();
  private readonly sounding = new Map<number, Sounding>();
  private last: Want | null | undefined; private hush: number | undefined;

  /** `lean`: for a phone. The fight's piece is there always, any other only once it is wanted and as long as it is heard: all of them together are 34 MB */
  constructor(private readonly ctx: BaseAudioContext, to: AudioNode, private readonly make?: Make, private readonly lean = false) { this.deck = new Deck(this.book); this.out = ctx.createGain(); this.out.connect(to); }
  /** every piece of the list. One that cannot be had is silence */
  async ready(plays: readonly string[] = this.lean ? [FIGHT.play] : PIECES): Promise<void> {
    for (const p of plays) if (!this.book.has(p)) await openPiece(this.ctx, p, this.make).then((x) => this.book.set(p, x), (e: unknown) => console.warn(`no music: ${p}`, e));
    this.last = undefined;
  }
  /** once for each picture */
  hear(h: Heard, dt: number): void { this.wants(this.ear.hear(h, dt)); }
  /** the same, from who has made up his mind already. A shorter `hush` than the one under way holds too */
  wants(w: Want | null, hush?: number): void { if (w === this.last && (w || hush === this.hush)) return; this.last = w; this.hush = hush; this.want(w, undefined, hush); }
  want(w: Want | null, t = this.ctx.currentTime, hush?: number): void {
    this.deck.want(w, t, hush); if (this.lean) this.fetches(w);
    const here = new Set(this.deck.voices.map((v) => v.id));
    for (const [id, s] of this.sounding) if (!here.has(id)) { if (s.ends > t) for (const x of s.sources) x.stop(t); this.sounding.delete(id); }
    for (const v of this.deck.voices) this.play(v, t);
  }

  private readonly coming = new Set<string>();
  /** what is wanted and not here comes, and is asked for again then, if it still is wanted; what nobody hears goes */
  private fetches(w: Want | null): void {
    for (const p of [...this.book.keys()]) if (p !== FIGHT.play && p !== w?.play && !this.deck.voices.some((v) => v.play === p)) this.book.delete(p);
    if (!w || this.book.has(w.play) || this.coming.has(w.play)) return; const { play } = w; this.coming.add(play);
    void openPiece(this.ctx, play, this.make).then((x) => { if (this.last?.play !== play) return; this.book.set(play, x); this.want(this.last); }, (e: unknown) => { console.warn(`no music: ${play}`, e); }).finally(() => { this.coming.delete(play); });
  }

  private play(v: Voice, t: number): void {
    let s = this.sounding.get(v.id);
    if (!s) {
      const piece = this.book.get(v.play)!, all = this.ctx.createGain(), made: Sounding = { all, layers: new Map(), sources: [], ends: Infinity };
      all.connect(this.out);
      for (const [name, clip] of piece.clips) {
        const gain = this.ctx.createGain(), x = this.ctx.createBufferSource();
        x.buffer = clip; x.loop = true; x.loopStart = piece.pad; x.loopEnd = piece.pad + piece.secs;
        x.connect(gain).connect(all); x.start(v.began, piece.pad);
        made.layers.set(name, gain); made.sources.push(x);
      }
      made.sources[0]?.addEventListener('ended', () => all.disconnect());
      this.sounding.set(v.id, (s = made));
    }
    draw(s.all.gain, v.all, t);
    for (const [name, line] of v.layers) { const g = s.layers.get(name); if (g) draw(g.gain, line, t); }
    if (v.ends !== s.ends) { s.ends = v.ends; for (const x of s.sources) x.stop(v.ends + 0.02); }
  }
}
function draw(g: AudioParam, line: Line, t: number): void {
  g.cancelScheduledValues(t); g.setValueAtTime(line.at(t), t);
  for (const [at, v] of line.after(t)) g.linearRampToValueAtTime(v, at);
}
