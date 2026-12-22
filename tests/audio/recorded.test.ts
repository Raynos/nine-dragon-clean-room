// The recorded takes that stand in for synthesised sounds, and what his body asks for as he moves.
import { describe, expect, it } from 'vitest';
import { BodySounds, type Ground, type Moves } from '../../src/audio/body-sounds';
import { RECORDED } from '../../src/audio/recorded';
import { SFX_IDS, type PlayOpts } from '../../src/audio/types';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Mover } from '../../src/actors/mover';
import { buildFloors, KINDS, stripAt } from '../../src/page/grounds/floors';
import { takes } from '../../src/sound/book';

type Body = { -readonly [K in keyof Moves]: Moves[K] };
const FLOORS: readonly Ground[] = ['stone', 'wood', 'metal', 'tile', 'wet', 'dirt'];
/** a floor every 10 m along x, each of its own stuff */
const floors = { phys: { below: (x: number) => ({ t: 0.3, floor: FLOORS[Math.floor(x / 10)] }) } };
function walker(place?: Moves['place'], rains?: (x: number) => boolean) {
  const heard: string[] = [], how: (PlayOpts | undefined)[] = [], h: Body = { st: 'move', grounded: true, vel: { x: 0, y: 0, z: 0 }, pos: { x: 0, y: 0, z: 0 }, place };
  const sounds = new BodySounds(h, { play: (id, o) => { heard.push(id); how.push(o); }, loop: () => {} }, rains);
  return { h, heard, how, run: (secs: number, each?: () => void) => { for (let i = 0; i < Math.round(secs * 60); i++) { each?.(); sounds.update(1 / 60); } } };
}

describe('recorded sounds', () => {
  it('has a take for every name it stands in for', () => {
    for (const [id, [take]] of Object.entries(RECORDED)) { expect(SFX_IDS).toContain(id); expect(takes('effects', take).length, take).toBeGreaterThan(0); }
  });
  it('steps by the metre, on what he stands on, and not when he stands still', () => {
    const w = walker({ phys: { below: () => ({ t: 0.3, floor: 'wood' }) } });
    w.run(2);
    expect(w.heard).toEqual([]);
    w.h.vel.x = 4; w.run(5);
    expect(new Set(w.heard)).toEqual(new Set(['step_wood']));
    // (20 m at a run of 4 m/s: a step every 1.5 m or so)
    expect(w.heard.length).toBeGreaterThan(10); expect(w.heard.length).toBeLessThan(17);
  });
  it('sounds different on each of six floors, wet where it rains on him, and like stone where a floor does not say', () => {
    const over = (rains?: (x: number) => boolean): string[] => { const w = walker(floors, rains); w.h.vel.x = 4; w.run(14.9, () => { w.h.pos.x += 4 / 60; }); return w.heard; };
    expect([...new Set(over())]).toEqual(FLOORS.map((f) => `step_${f}`));
    expect(new Set(over((x) => x > 5 && x < 40))).toEqual(new Set(['step_stone', 'step_wet', 'step_dirt']));
    const w = walker({ phys: { below: () => ({ t: 0.3 }) } }); w.h.vel.x = 4; w.run(2); expect(new Set(w.heard)).toEqual(new Set(['step_stone']));
  });
  it('is six different sounds as he himself crosses the six floors of the walk page', async () => {
    const phys = await Physics.create(), hero = new Mover(new Place(phys, buildFloors().geo), stripAt(0)), heard: string[] = [], sounds = new BodySounds(hero, { play: (id) => { heard.push(id); }, loop: () => {} });
    // (set down every 10 cm and not walked: how he walks is not asked here, what lies under him is)
    for (let x = stripAt(0).x; x <= stripAt(5).x; x += 0.1) { hero.pos.x = x; hero.vel.x = 6; hero.grounded = true; hero.st = 'move'; sounds.update(1 / 60); }
    expect([...new Set(heard)]).toEqual(KINDS.map((k) => `step_${k}`));
  });
  it('treads harder and lower under a load, and lands hard with it, on whatever floor it is', () => {
    const go = (heavy?: number) => { const w = walker({ phys: { below: () => ({ t: 0.3, floor: 'wood' }) } }); w.h.heavy = heavy; w.h.vel.x = 3; w.run(2); return w; }, light = go(), full = go(1);
    expect(new Set(full.heard)).toEqual(new Set(['step_wood'])); expect(full.how[0]!.volume!).toBeGreaterThan(light.how[0]!.volume! * 1.5); expect(full.how[0]!.pitch!).toBeLessThan(0.85); expect(light.how[0]!.pitch).toBe(1);
    const w = walker(); w.h.heavy = 0.6; w.h.pos.y = 1; w.run(0.1); w.h.grounded = false; w.run(0.2); w.h.pos.y = 0; w.h.grounded = true; w.run(0.1); expect(w.heard).toEqual(['land_heavy']);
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
