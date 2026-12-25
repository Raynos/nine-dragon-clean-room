// What is on: a list of films, one after another, with what is said in each and when (row R7; the shows of the missions, K18).
// Two players take turns, so the next film is ready when the last one ends. The film's own sound is its voice, so the lips and
// the words cannot part. Sound stays off until somebody has touched the page: browsers insist.
import * as THREE from 'three/webgpu';
import type { Source } from './channel';
import { comesAgain } from './again';

export interface Said { /** the line in story/lines, as `<quest>/<scene>.<line>` */ line: string; /** seconds into the film, and how long */ at: number; lasts: number }
export interface Film { id: string; url: string; secs: number; says: readonly Said[] }

class Player implements Source {
  /** it is the one on, and runs */ runs = false;
  readonly video = document.createElement('video'); readonly picture: THREE.VideoTexture; private seen = -1; film: Film | null = null; node: MediaElementAudioSourceNode | null = null;
  constructor() { const v = this.video; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; this.picture = new THREE.VideoTexture(v); this.picture.colorSpace = THREE.SRGBColorSpace; this.picture.name = 'Screens • film'; comesAgain(v, () => this.runs); }
  load(f: Film): void { if (this.film === f) return; this.film = f; this.video.src = f.url; this.video.load(); this.seen = -1; }
  get ready(): boolean { return this.video.readyState >= 2; }
  fresh(): boolean { const v = this.video, t = v.currentTime; if (v.readyState < 2 || t === this.seen) return false; this.seen = t; return true; }
}

export class Show implements Source {
  private readonly two = [new Player(), new Player()] as const; private on = 0; private at = 0; private list: readonly Film[] = []; private loud = false; private playing = false;
  /** a line begins: whoever writes the captions, and the streets that answer */
  said?: (line: Said, film: Film) => void; private spoken = -1;
  /** the last film has ended (a show that does not go round) */
  over?: () => void; again = true;
  private get now(): Player { return this.two[this.on]; }
  get picture(): THREE.Texture | null { return this.now.ready ? this.now.picture : null; }
  get film(): Film | null { return this.now.film; }
  /** seconds into the film */
  get time(): number { return this.now.video.currentTime; }
  /** `at`: seconds into the first of them */
  play(list: readonly Film[], from = 0, at = 0): void { this.list = list; this.at = from; this.now.video.pause(); this.now.load(list[from]); this.start(at); }
  private start(at = 0): void { const p = this.now; this.spoken = -1; this.playing = true; for (const x of this.two) x.runs = x === p; p.video.currentTime = at; p.video.muted = !this.loud; void p.video.play().catch(() => { p.video.muted = true; void p.video.play().catch(() => { /* a click will start it */ }); }); const next = this.next(); if (next !== null && this.list[next] !== p.film) this.two[1 - this.on].load(this.list[next]); }
  private next(): number | null { const n = this.at + 1; return n < this.list.length ? n : this.again ? 0 : null; }
  fresh(): boolean {
    const p = this.now, t = p.video.currentTime, f = p.film; if (!f) return false;
    if (this.playing) { f.says.forEach((s, i) => { if (i > this.spoken && t >= s.at) { this.spoken = i; this.said?.(s, f); } });
      if (p.video.ended) { const n = this.next(); if (n === null) { this.playing = p.runs = false; this.over?.(); } else { this.at = n; if (this.list[n] !== p.film) { this.on = 1 - this.on; this.now.load(this.list[n]); } this.start(); } } }
    return this.now.fresh();
  }
  /** Lets it be heard: `into` takes the voice (speakers.ts). Call it from a click or a key. */
  hear(ctx: AudioContext, into: AudioNode): void { this.loud = true; for (const p of this.two) { p.node ??= ctx.createMediaElementSource(p.video); p.node.connect(into); p.video.muted = false; } if (this.playing) void this.now.video.play(); }
  /** stand still at a moment, for photographs */
  async hold(film: number, t: number): Promise<void> { this.playing = false; const p = this.now, v = p.video; p.load(this.list[film]); v.pause(); await new Promise<void>((done) => { const go = (): void => { v.onseeked = () => done(); v.currentTime = t; }; if (v.readyState >= 1) go(); else v.onloadedmetadata = go; }); }
  stop(): void { this.playing = false; for (const p of this.two) p.video.pause(); }
}
