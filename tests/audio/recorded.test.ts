// The recorded takes that stand in for synthesised sounds, and what his body asks for as he moves.
import { describe, expect, it } from 'vitest';
import { BodySounds, type Ground, type Moves } from '../../src/audio/body-sounds';
import { RECORDED } from '../../src/audio/recorded';
import { SFX_IDS } from '../../src/audio/types';
import { takes } from '../../src/sound/book';

type Body = { -readonly [K in keyof Moves]: Moves[K] };
function walker(ground?: () => Ground) {
  const heard: string[] = [], h: Body = { st: 'move', grounded: true, vel: { x: 0, y: 0, z: 0 }, pos: { y: 0 } };
  const sounds = new BodySounds(h, { play: (id) => { heard.push(id); }, loop: () => {} }, ground);
  return { h, heard, run: (secs: number, each?: () => void) => { for (let i = 0; i < Math.round(secs * 60); i++) { each?.(); sounds.update(1 / 60); } } };
}

describe('recorded sounds', () => {
  it('has a take for every name it stands in for', () => {
    for (const [id, [take]] of Object.entries(RECORDED)) { expect(SFX_IDS).toContain(id); expect(takes('effects', take).length, take).toBeGreaterThan(0); }
  });
  it('steps by the metre, on what he stands on, and not when he stands still', () => {
    const w = walker(() => 'wood');
    w.run(2);
    expect(w.heard).toEqual([]);
    w.h.vel.x = 4; w.run(5);
    expect(new Set(w.heard)).toEqual(new Set(['step_wood']));
    // (20 m at a run of 4 m/s: a step every 1.5 m or so)
    expect(w.heard.length).toBeGreaterThan(10); expect(w.heard.length).toBeLessThan(17);
  });
  it('tells a hop from a hard landing by how far he fell', () => {
    const fall = (from: number): string[] => { const w = walker(); w.h.pos.y = from; w.run(0.1); w.h.grounded = false; w.h.vel.y = -8; w.run(3, () => { w.h.pos.y = Math.max(0, w.h.pos.y - 8 / 60); }); w.h.grounded = true; w.h.vel.y = 0; w.run(0.1); return w.heard; };
    expect(fall(1)).toEqual(['land']); expect(fall(9)).toEqual(['land_heavy']); expect(fall(0.2)).toEqual([]);
  });
  it('throws, bites and reels the hook, and opens and shuts the umbrella', () => {
    const w = walker();
    w.h.grounded = false; w.h.st = 'zip'; w.run(0.5); w.h.st = 'glide'; w.run(0.5); w.h.st = 'move'; w.run(0.1);
    expect(w.heard).toEqual(['grapple_fire', 'grapple_hit', 'grapple_zip', 'umbrella_open', 'umbrella_close']);
  });
});
