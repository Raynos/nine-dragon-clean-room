// What a fight asks of a body beyond its blows: it goes with a blow that lands, at once and away from where it came from;
// it falls four ways and lies where each puts it; thrown, it flies chest first or folded round the blow.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { BLOW } from '../../src/hero/anim/animator';
import { ACTIONS } from '../../src/hero/anim/clips';
import { create } from '../../src/hero/hero';
import type { FallWay, HeroState } from '../../src/hero/state';

const stand = (): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });
function body() {
  const hero = create({}, 3, 'npcPhone'), id = hero.rig.id, v = new Vector3();
  const at = (bone: number) => { hero.group.updateMatrixWorld(true); return v.setFromMatrixPosition(hero.bones[bone].matrixWorld).clone(); };
  const run = (st: HeroState, secs: number, each?: (t: number) => void) => { for (let i = 0; i < Math.round(secs * 60); i++) { each?.(i / 60); hero.update(1 / 60, st); } };
  return { hero, id, at, run };
}

describe('a blow that lands', () => {
  it('moves the head within two frames, away from where it came from, and lets him back', () => {
    for (const [from, axis, sign] of [[0, 'z', -1], [Math.PI, 'z', 1], [Math.PI / 2, 'x', -1], [-Math.PI / 2, 'x', 1]] as const) {
      const b = body(), st = stand();
      b.run(st, 1);
      const was = b.at(b.id.chest);
      st.blow = { from, t: 0 };
      b.run(st, 2 / 60, (t) => { st.blow!.t = t + 1 / 60; });
      const now = b.at(b.id.chest);
      expect((now[axis] - was[axis]) * sign, `from ${from.toFixed(2)}`).toBeGreaterThan(0.04);
      b.run(st, 1, (t) => { st.blow!.t = 2 / 60 + t; });
      expect(b.at(b.id.chest).distanceTo(was)).toBeLessThan(0.03);
    }
    expect(BLOW.peak).toBeLessThanOrEqual(2 / 60 + 1e-3);
  });
  it('to the legs takes them from under him, and to the head is mostly neck', () => {
    const drop = (high: number) => { const b = body(), st = stand(); b.run(st, 1); const h0 = b.at(b.id.hips), c0 = b.at(b.id.chest); st.blow = { from: 0, t: 0, high }; b.run(st, 3 / 60, (t) => { st.blow!.t = t + 1 / 60; }); return { hips: h0.y - b.at(b.id.hips).y, chest: c0.z - b.at(b.id.chest).z }; };
    expect(drop(-1).hips).toBeGreaterThan(drop(0).hips + 0.05);
    expect(drop(1).chest).toBeLessThan(drop(0).chest * 0.7);
  });
});

describe('a fall', () => {
  it('a guard loads his knees on the service walk, then drives up without moving the planted boots', () => {
    const { run, at, id } = body(), st = stand();
    st.armed = true;
    run(st, .45);
    const up = at(id.hips), left = at(id.footL), right = at(id.footR), hand = at(id.handL);
    // The upward push adds .62 s of flight above the deck.
    run(st, .265, t => { st.landsIn = 1 - t; });
    const crouch = at(id.hips);
    expect(up.y - crouch.y).toBeGreaterThan(.116);
    expect(hand.z - at(id.handL).z).toBeGreaterThan(.09);
    expect(at(id.footL).distanceTo(left)).toBeLessThan(.03);
    expect(at(id.footR).distanceTo(right)).toBeLessThan(.03);
    run(st, .1, t => { st.landsIn = .735 - t; });
    expect(at(id.hips).y - crouch.y).toBeGreaterThan(.077);
    expect(at(id.handL).z).toBeGreaterThan(hand.z + .05);
  });

  it('gathers for a planned roof landing, reaches with one boot and takes the weight on the deck', () => {
    const b = body(), st = stand(), { id, at } = b;
    st.armed = true;
    b.run(st, .3);
    const upright = at(id.hips).y;
    st.grounded = false;
    const drop = (t: number) => {
      st.landsIn = .55 - t;
      st.vel.y = -40 * t;
      st.pos.y = 6.05 - 20 * t * t;
    };
    b.run(st, .29, drop);
    const gathered = at(id.footL).z - at(id.footR).z;
    expect(gathered).toBeGreaterThan(.33);
    expect(at(id.handL).x - at(id.handR).x).toBeGreaterThan(.73);
    b.run(st, .25, t => drop(t + .29));
    expect(Math.abs(at(id.footL).z - at(id.footR).z)).toBeLessThan(gathered - .14);
    expect(at(id.footL).y - at(id.footR).y).toBeGreaterThan(.045);
    st.grounded = true; st.pos.y = st.vel.y = 0;
    b.run(st, .1, t => { st.landsIn = -t; });
    expect(at(id.hips).y).toBeLessThan(upright - .13);
    expect(at(id.footR).y).toBeGreaterThan(.02);
    st.landsIn = undefined;
    b.run(st, .6);
    expect(at(id.hips).y).toBeGreaterThan(upright - .04);
  });
  it('goes four ways, lies where each puts him, and he gets up from each', () => {
    const lies: Record<FallWay, (head: Vector3, hips: Vector3) => boolean> = {
      back: (h, p) => h.z < p.z - 0.3, front: (h, p) => h.z > p.z + 0.3, left: (h, p) => h.x > p.x + 0.25, right: (h, p) => h.x < p.x - 0.25, knee: (h, p) => h.x > p.x + 0.2,
    };
    for (const way of ['back', 'front', 'left', 'right', 'knee'] as const) {
      const b = body(), st = stand(), secs = way === 'knee' ? 2.4 : 1.2;
      b.run(st, 0.5);
      const stood = b.at(b.id.head).y;
      st.mode = 'down'; st.down = { t: 0, up: secs, way };
      b.run(st, secs, (t) => { st.down!.t = t; });
      const head = b.at(b.id.head), hips = b.at(b.id.hips);
      expect(head.y, way + ' head').toBeLessThan(0.5); expect(hips.y, way + ' hips').toBeLessThan(0.4);
      expect(lies[way](head, hips), way + ' lies its way').toBe(true);
      b.run(st, 1.7, (t) => { st.down!.t = secs + t; });
      st.mode = 'move'; st.down = null;
      b.run(st, 0.8);
      expect(b.at(b.id.head).y, way + ' up again').toBeGreaterThan(stood - 0.08);
    }
  });
  it('thrown forward flies chest first, thrown back flies folded with the head behind', () => {
    for (const dir of [1, -1]) {
      const b = body(), st = stand();
      b.run(st, 0.5);
      st.mode = 'down'; st.grounded = false; st.down = { t: 0 }; st.vel.z = 4 * dir; st.pos.y = 1;
      b.run(st, 0.4);
      const head = b.at(b.id.head), hips = b.at(b.id.hips);
      expect((head.z - hips.z) * dir, 'dir ' + dir).toBeGreaterThan(0.25);
      expect(head.y - hips.y).toBeLessThan(0.55);
    }
  });
  it.each([-1, 1])('a throw across shoulder %i rolls the torso into the flight and gathers both boots', side => {
    const { run, at, id } = body(), st = stand();
    run(st, .4);
    st.mode = 'down'; st.grounded = false; st.down = { t: 0 };
    st.vel.x = 4.1 * side;
    run(st, .27, t => { st.pos.x = st.vel.x * t; st.vel.y = 9 - 32 * t; st.pos.y = (9 - 16 * t) * t; });
    expect((at(id.head).x - at(id.hips).x) * side).toBeGreaterThan(.23);
    expect(Math.min(at(id.footL).y, at(id.footR).y) - st.pos.y).toBeGreaterThan(.19);
    expect(Math.abs(at(id.handL).y - at(id.handR).y)).toBeGreaterThan(.13);
  });
  it('checks both boots against the cabin as the line catches and he hauls himself up', () => {
    const { run, at, id } = body(), st = stand();
    run(st, .4);
    st.mode = 'down'; st.grounded = false; st.down = { t: 0 };
    st.rope = { x: 0, y: 3.3, z: .44, up: false, wall: .38 };
    let near = 0, travel = 0;
    for (let i = 0; i < 120; i++) {
      st.rope.up = i >= 70;
      run(st, 1 / 60);
      if (i < 10) continue;
      near = Math.max(near, at(id.toeL).z, at(id.toeR).z);
      travel = Math.max(travel, Math.abs(at(id.footL).y - at(id.footR).y));
    }
    expect(near).toBeLessThan(.38);
    expect(near).toBeGreaterThan(.27);
    expect(travel).toBeGreaterThan(.09);
  });
});

it('the set pieces are short: a parry is up in two frames, a counter lands inside a quarter of a second, a finisher inside a third', () => {
  expect(ACTIONS.parry.strike).toBeLessThanOrEqual(0.05); expect(ACTIONS.counter.strike).toBeLessThan(0.25);
  expect(ACTIONS.finish1.strike).toBeLessThan(0.34); expect(ACTIONS.finish2.strike).toBeLessThan(0.34);
  expect(ACTIONS.finished1.dur).toBe(ACTIONS.finish1.dur); expect(ACTIONS.finished2.dur).toBe(ACTIONS.finish2.dur);
  // the blade is across his face two frames after he parries
  const b = body(), st: HeroState = { ...stand(), armed: true };
  b.run(st, 1);
  const was = b.at(b.id.handR);
  st.action = { name: 'parry', t: 0 };
  b.run(st, 3 / 60, (t) => { st.action!.t = t + 1 / 60; });
  expect(b.at(b.id.handR).distanceTo(was)).toBeGreaterThan(0.2);
});
