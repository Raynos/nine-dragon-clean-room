// One film with all that is on the station's screens, in parts, and two players of it: while one is on, the other stands ready at the
// next part, so a picture is there with its first word. No sound: the voices are the captions'.
import * as THREE from 'three/webgpu';
import type { Source } from '../../screens/channel';
import { comesAgain } from '../../screens/again';

/** where a part lies in the film (s), and what comes after it by itself. `then` its own name: it goes round */
export interface Part { at: number; lasts: number; then?: string; /** what is most likely wanted next */ next: string }
/** what of a video element is used here */
export type Player = Pick<HTMLVideoElement, 'currentTime' | 'readyState' | 'seeking' | 'paused' | 'pause' | 'play'>;
interface Side { video: Player; picture: THREE.Texture; part: string }
/** the last picture of a part, and not the first of the next one (s) */
const SHORT = 0.06;

function player(url: string): { video: HTMLVideoElement; picture: THREE.Texture } {
  const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto'; video.crossOrigin = 'anonymous'; video.src = url; /* (whoever is on asks it to play with every picture) */ comesAgain(video, () => false);
  const picture = new THREE.VideoTexture(video); picture.colorSpace = THREE.SRGBColorSpace; picture.name = 'Screens • the station'; return { video, picture };
}
export class Reel implements Source {
  private readonly two: [Side, Side]; private on = 0; private seen = -1; private asked: string | null = null; private waits: string | null = null; private shown = false;
  constructor(url: string, readonly parts: Readonly<Record<string, Part>>, make: (url: string) => { video: Player; picture: THREE.Texture } = player) {
    const first = Object.keys(parts)[0]; this.two = [{ ...make(url), part: '' }, { ...make(url), part: '' }]; this.stand(this.two[0], first); this.play(this.two[0]); this.stand(this.two[1], parts[first].next);
  }
  /** which part is on */
  get part(): string { return this.two[this.on].part; }
  get picture(): THREE.Texture | null { return this.shown ? this.two[this.on].picture : null; }
  private stand(s: Side, part: string): void { s.part = part; s.video.pause(); s.video.currentTime = this.parts[part].at; }
  // (a browser may refuse to play before the first click: asked again as long as it stands still)
  private play(s: Side): void { if (s.video.paused) void s.video.play().catch(() => { /* again with the next picture */ }); }
  /** Once a picture: the line that is being said, or null. A line that has no part here changes nothing */
  follow(line: string | null): void {
    if (line !== this.asked) { this.asked = line; if (line && line in this.parts) this.waits = line; }
    const now = this.two[this.on], p = this.parts[now.part], over = now.video.currentTime >= p.at + p.lasts - SHORT;
    // (a line keeps its last picture until its caption is gone)
    if (!this.waits && over && p.then && this.asked !== now.part) this.waits = p.then;
    if (this.waits) {
      const other = this.two[1 - this.on]; if (other.part !== this.waits) this.stand(other, this.waits);
      if (other.video.readyState >= 2 && !other.video.seeking) { this.on = 1 - this.on; this.seen = -1; this.waits = null; this.play(other); this.stand(now, this.parts[other.part].next); return; }
    }
    if (over) now.video.pause(); else this.play(now);
  }
  fresh(): boolean { const { video } = this.two[this.on], t = video.currentTime; if (video.readyState < 2 || t === this.seen) return false; this.seen = t; return this.shown = true; }
  stop(): void { for (const s of this.two) { s.video.pause(); s.picture.dispose(); if ('removeAttribute' in s.video) { (s.video as HTMLVideoElement).removeAttribute('src'); (s.video as HTMLVideoElement).load(); } } }
}
