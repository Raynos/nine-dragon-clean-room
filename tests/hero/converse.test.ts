// Nobody who talks or is talked to stands like a post: a speaker's hand comes up and moves, a listener nods and does
// something with the arms, and somebody who does neither keeps their hands where they hang.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import type { HeroState } from '../../src/hero/state';

/** Stand for some seconds in a state; how far each hand got from where it hangs (m), how much it then moved, and how far the head nodded (rad). */
function stand(over: Partial<HeroState>, seconds: number) {
  const h = create(HIM.params, HIM.seed, 'npc'), id = h.rig.id, st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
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
  it('a silent gasp leaves the hands free for the action', () => {
    expect(stand({ face: { jaw: .5, round: .3 }, silentFace: true }, 4).far).toBeLessThan(.1);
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
  it('somebody who stares up at something leans back to see it, and most do something with a hand', () => {
    let hands = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const h = create({}, seed, 'npc'), id = h.rig.id, st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
      const hand = () => Math.max(...['handL', 'handR'].map((n) => new Vector3().setFromMatrixPosition(h.bones[id[n]].matrixWorld).y));
      const nose = () => new Vector3(0, 0, 1).transformDirection(h.bones[id.head].matrixWorld).y;
      for (let i = 0; i < 60; i++) h.update(1 / 60, st);
      h.group.updateMatrixWorld(true);
      const low = hand(), up = { x: 0, y: 14, z: 10 };
      for (let i = 0; i < 150; i++) h.update(1 / 60, { ...st, lookAt: up, gaze: up, stare: 1 });
      h.group.updateMatrixWorld(true);
      // (the thing is 51 degrees up: the face is turned most of the way to it)
      expect(nose(), 'seed ' + seed).toBeGreaterThan(0.6);
      if (hand() - low > 0.3) hands++;
      for (let i = 0; i < 150; i++) h.update(1 / 60, st);
      h.group.updateMatrixWorld(true);
      expect(hand() - low, 'seed ' + seed).toBeLessThan(0.08);
    }
    expect(hands).toBeGreaterThanOrEqual(6);
    expect(hands).toBeLessThan(12);
  });
  it('a body told once does not go on when it is told no more', () => {
    const h = create(HIM.params, HIM.seed, 'npc'), st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
    h.update(1 / 60, { ...st, speak: 1, listen: 1, stare: 1 }); h.update(1 / 60, st);
    const kept = (h as unknown as { st: HeroState }).st;
    expect([kept.speak, kept.listen, kept.stare]).toEqual([0, 0, 0]);
  });
});
