// Lines said outside a scene: a dialogue box's, or somebody talking by the way. One at a time. The caller keeps the time
// (tick) and says where the speaker is; speaking() goes to AudioEngine.speech beside the scenes' own.
import { sampleMouth } from '../../hero/anim/lipsync';
import type { FacePose } from '../../hero/anim/face';
import { mouthAt, mouthPose } from '../../scene/mouth';
import type { Speaking } from '../speech';
import type { Vec3 } from '../types';
import { lengthOf, takesOf } from './files';
import { line, spoken, type LineId } from './lines';
import type { Shelf } from './shelf';

type Where = Vec3 | null | (() => Vec3 | null);

export class Teller {
  now: { id: LineId; key: string; t: number; length: number; at: Where; n: number } | null = null;
  private plays = new Map<LineId, number>();
  private n = 0;
  constructor(private shelf: Shelf, private seed = 0) {}

  /** the take a line will be said with next; they go round */
  take(id: LineId): string { return `${id}.${1 + ((this.plays.get(id) ?? 0) + this.seed) % takesOf(id)}`; }
  /** files to have at hand, soonest first (voices/ahead.ts) */
  ahead(ids: readonly LineId[]): void { this.shelf.near(ids.map((id) => this.take(id))); }
  /** about to be said: unpacked now, so they start on time. A choice: name every answer */
  next(ids: readonly LineId[]): void { this.shelf.want([...(this.now ? [this.now.key] : []), ...ids.map((id) => this.take(id))], 'teller'); }

  /** Says it, instead of what was being said. `at`: the mouth, or null for the hero's own ear. Returns how long it takes (s). */
  say(id: LineId, at: Where = null): number {
    const key = this.take(id), length = lengthOf(id, Number(key.slice(key.lastIndexOf('.') + 1))) || 0.6 + spoken(line(id).text).split(' ').length / 2.6;
    this.plays.set(id, (this.plays.get(id) ?? 0) + 1);
    this.now = { id, key, t: 0, length, at, n: ++this.n };
    this.shelf.want([key], 'teller');
    return length;
  }
  /** stop talking */
  hush(): void { this.now = null; this.shelf.want([], 'teller'); }
  tick(dt: number): void { if (this.now && (this.now.t += dt) >= this.now.length) this.now = null; }

  speaking(): Speaking[] {
    const s = this.now;
    if (!s) return [];
    const l = line(s.id);
    return [{ key: `said/${s.n}`, buf: this.shelf.get(s.key)?.buf ?? null, t: s.t, at: typeof s.at === 'function' ? s.at() : s.at, main: l.kind === 'story', through: l.through, breaks: l.breaks }];
  }
  /** The speaker's mouth now, into their face; returns HeroState's `talk`, for a line with no sound at all. `late`: AudioEngine.latency */
  mouth(face: FacePose, late = 0): number {
    const s = this.now, clip = s && this.shelf.get(s.key);
    if (!s) return 0;
    if (clip?.track) Object.assign(face, mouthAt(clip.track, s.t - late, mouthPose())); else if (clip?.heard) sampleMouth(clip.heard, s.t - late, face); else return 0.6;
    return 0;
  }
}
