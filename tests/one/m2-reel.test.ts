// What is on the station's screens (src/one/m2/reel.ts), with players made of numbers. Each check has a broken twin that must fail it.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { type Part, type Player, Reel } from '../../src/one/m2/reel';
import { SCREENS } from '../../src/one/m2/screens';
import parts from '../../src/one/m2/show/station.json';
import { LINES } from '../../src/talk/book';
import { isSaid } from '../../src/talk/lines';

const SONG: Record<string, Part> = { duet: { at: 0, lasts: 8, then: 'duet', next: 'forty' }, forty: { at: 8, lasts: 5, next: 'hat', then: 'duet' }, hat: { at: 13, lasts: 3, next: 'duet', then: 'duet' } };
/** a player whose seek takes `slow` steps */
class Fake { currentTimeIs = 0; readyState = 4; paused = true; left = 0; constructor(readonly slow = 2) {} get currentTime(): number { return this.currentTimeIs; } set currentTime(t: number) { this.currentTimeIs = t; this.left = this.slow; } get seeking(): boolean { return this.left > 0; } pause(): void { this.paused = true; } play(): Promise<void> { this.paused = false; return Promise.resolve(); } step(dt: number): void { if (this.left > 0) this.left--; else if (!this.paused) this.currentTimeIs += dt; } }
function run(says: (t: number) => string | null, secs: number, slow = 2): { t: number; part: string; at: number }[] {
  const all: Fake[] = [], reel = new Reel('', SONG, () => { const v = new Fake(slow); all.push(v); return { video: v as unknown as Player, picture: new THREE.Texture() }; }), out: { t: number; part: string; at: number }[] = [];
  for (let t = 0; t < secs; t += 1 / 60) { all.forEach((v) => v.step(1 / 60)); reel.follow(says(t)); out.push({ t, part: reel.part, at: all.find((v) => !v.paused)?.currentTime ?? -1 }); } return out;
}
const says = (t: number): string | null => (t > 3 && t < 7 ? 'forty' : t > 7.35 && t < 9.5 ? 'hat' : null), first = (all: ReturnType<typeof run>, part: string): number => all.find((x) => x.part === part)!.t;

describe('the station\'s screens', () => {
  it('has the picture of a line there with its first word, and not half a second later', () => {
    const all = run(says, 14); expect(first(all, 'forty') - 3).toBeLessThan(0.05); expect(first(all, 'hat') - 7.35).toBeLessThan(0.05);
    // the broken way: a player that has to look for its place first
    expect(first(run((t) => (t > 3 && t < 6 ? 'hat' : null), 14, 40), 'hat') - 3).toBeGreaterThan(0.4);
  });
  it('sings before and after, round and round, and never shows a part\'s neighbour', () => {
    const all = run(says, 40); expect(all[0].part).toBe('duet'); expect(all.at(-1)!.part).toBe('duet');
    for (const { part, at } of all) if (at >= 0) { expect(at).toBeGreaterThanOrEqual(SONG[part].at); expect(at).toBeLessThan(SONG[part].at + SONG[part].lasts); }
  });
  it('keeps the last picture of a line as long as its caption stands', () => {
    const all = run((t) => (t > 1 && t < 12 ? 'forty' : null), 13); expect(all.find((x) => x.t > 11.9)!.part).toBe('forty'); expect(all.at(-1)!.part).toBe('duet');
  });
  it('leaves the song on for a line that has no picture', () => { expect(run((t) => (t > 1 ? 'clever' : null), 5).every((x) => x.part === 'duet')).toBe(true); });
  it('has a part for every line the scene gives to a screen, one behind the other in the film', () => {
    const lines = LINES.m2.scenes.find((s) => s.id === 'station')!.lines.filter(isSaid).filter((l) => l.how === 'screen').map((l) => l.id), all = Object.entries(parts as Record<string, Part>); expect(lines.length).toBe(4);
    for (const l of lines) expect(Object.keys(parts)).toContain(l); for (const [, p] of all) { expect(Object.keys(parts)).toContain(p.next); if (p.then) expect(Object.keys(parts)).toContain(p.then); }
    for (let i = 1; i < all.length; i++) expect(all[i][1].at).toBeGreaterThanOrEqual(all[i - 1][1].at + all[i - 1][1].lasts - 1e-6);
  });
  it('hangs where he can see it and nothing else hangs', () => { for (const s of SCREENS) { expect(s.at[1] - s.tall / 2).toBeGreaterThan(2.5); expect(s.at[1] + s.tall / 2).toBeLessThan(7.2); } });
});
