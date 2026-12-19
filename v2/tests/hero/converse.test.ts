// Nobody who talks or is talked to stands like a post: a speaker's hand comes up and moves, a listener nods and does
// something with the arms, and somebody who does neither keeps their hands where they hang.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { create } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';

/** Stand for some seconds in a state; how far each hand got from where it hangs (m), how much it then moved, and how far the head nodded (rad). */
function stand(over: Partial<HeroState>, seconds: number) {
  const h = create({}, 1, 'npc'), id = h.rig.id, st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
  const at = (b: number) => new Vector3().setFromMatrixPosition(h.bones[b].matrixWorld), nose = () => new Vector3(0, 0, 1).transformDirection(h.bones[id.head].matrixWorld).y;
  for (let i = 0; i < 120; i++) h.update(1 / 60, st);
  h.group.updateMatrixWorld(true);
  const rest = { L: at(id.handL), R: at(id.handR) }, nose0 = nose();
  let far = 0, lo = Infinity, hi = -Infinity, nod = 0;
  for (let i = 0; i < seconds * 60; i++) {
    h.update(1 / 60, { ...st, ...over }); h.group.updateMatrixWorld(true);
    const d = Math.max(at(id.handL).distanceTo(rest.L), at(id.handR).distanceTo(rest.R)), y = Math.max(at(id.handL).y, at(id.handR).y);
    far = Math.max(far, d); nod = Math.max(nod, nose0 - nose());
    if (d > 0.25) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  return { far, moved: hi - lo, nod };
}

describe('talking and listening', () => {
  it('a speaker has a hand up within a few seconds, and it moves', () => {
    const s = stand({ speak: 1 }, 8);
    expect(s.far).toBeGreaterThan(0.3);
    expect(s.moved).toBeGreaterThan(0.06);
  });
  it('a mouth that moves is a speaker too, with nothing else said', () => {
    expect(stand({ face: { jaw: 0.5 } }, 8).far).toBeGreaterThan(0.3);
  });
  it('a listener nods and does something with the arms', () => {
    const s = stand({ listen: 1 }, 16);
    expect(s.nod).toBeGreaterThan(0.12);
    expect(s.far).toBeGreaterThan(0.2);
  });
  it('somebody who does neither keeps their hands where they hang and their head up', () => {
    const s = stand({}, 16);
    expect(s.far).toBeLessThan(0.1);
    expect(s.nod).toBeLessThan(0.08);
  });
  it('a body told once does not go on when it is told no more', () => {
    const h = create({}, 1, 'npc'), st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
    h.update(1 / 60, { ...st, speak: 1, listen: 1 }); h.update(1 / 60, st);
    const kept = (h as unknown as { st: HeroState }).st;
    expect([kept.speak, kept.listen]).toEqual([0, 0]);
  });
});
