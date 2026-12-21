import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import { atWork, TAILORS } from '../../src/places/stack/market';
import { feedCloth } from '../../src/town/silk-work';
import { STALLS } from '../../src/places/stack/counters';
import { COVERED_ROAD } from '../../src/look/street-plan';
import { GRIP } from '../../src/town/instruments';
import { likest, LOOKS, type LookId } from '../../src/town/looks';
import { WORKERS, Workshops } from '../../src/town/service';

it.each(['npc', 'npcPhone'] as const)('stays in contact with the bench across full work cycles on %s', tier => {
  const set = new Workshops(tier === 'npcPhone');
  const rig = new Map<LookId, ReturnType<typeof create>>();
  const point = new Vector3(),
    target = new Vector3();
  for (const { id, key } of WORKERS) {
    const shift = set.station(key)!;
    const stall = STALLS.find(s => s.id === id);
    const hatch = COVERED_ROAD.shops.find(s => s.id === id);
    const role = stall ? likest(stall.sex, stall.age) : id === 'tea' ? 'granny' : id === 'laundry' ? 'shop' : 'skewer';
    if (!rig.has(role)) {
      const { sex, age, seed } = LOOKS[role];
      rig.set(role, create({ sex, age }, seed, tier));
    }
    const actor = rig.get(role)!;
    set.wear(shift, actor, true);
    expect(shift.worn.parent).toBe(actor.bones[actor.rig.id.head]);
    expect(shift.worn.visible).toBe(true);
    const state: HeroState = {
      pos: { x: -10, y: 250, z: 9 },
      facing: (stall ?? hatch)!.yaw,
      vel: { x: 0, y: 0, z: 0 },
      grounded: true,
      mode: 'move',
    };
    let left = 0,
      right = 0,
      travel = 0,
      maxStride = 0,
      detached = 0;
    // A whole outward and return pass across every screw or pad, and one
    // full gaze cycle, including pouring, pressing and the inspection lift.
    const previous = new Vector3();
    for (let i = 0; i < 151; i++) {
      set.begin(1 / 16);
      set.move(shift, state, null);
      actor.update(1 / 16, state);
      actor.group.updateMatrixWorld(true);
      const contact = state.contact!;
      left = Math.max(left, actor.sockets.gripL.getWorldPosition(point).distanceTo(target.copy(contact.left!)));
      right = Math.max(right, actor.sockets.gripR.getWorldPosition(point).distanceTo(target.copy(contact.right!)));
      shift.tool.localToWorld(point.set(...GRIP[id]));
      detached = Math.max(detached, point.distanceTo(target.copy(contact.right!)));
      if (i > 0) {
        travel += previous.distanceTo(point);
        maxStride = Math.max(maxStride, previous.distanceTo(point));
      }
      previous.copy(point);
    }
    // A body can return to the pool with no task on the very next frame.
    expect(shift.worn.visible).toBe(false);
    const other = [...rig.values()].find(h => h !== actor);
    if (other) {
      set.wear(shift, other, true);
      expect(shift.worn.parent).toBe(other.bones[other.rig.id.head]);
      expect(actor.bones[actor.rig.id.head].children).not.toContain(shift.worn);
    }
    expect(detached, id).toBeLessThan(0.0001);
    expect(Math.max(left, right), id).toBeLessThan(0.008);
    expect(maxStride, id).toBeLessThan(0.07);
    expect(travel, id).toBeGreaterThan(0.35);
    expect(shift.tool.geometry.index!.count / 3, id).toBeLessThan(1800);
    expect(shift.worn.geometry.index!.count / 3, id).toBeLessThan(1200);
  }
  expect(WORKERS).toHaveLength(11);
});

it.each(['npc', 'npcPhone'] as const)('feeds a seam and measures a length on both sides of Cloth Way on %s', tier => {
  for (const t of TAILORS) {
    const { sex, age, seed } = LOOKS[t.who === 'girl' ? 'shop' : 'bun'];
    const actor = create({ sex, age }, seed, tier);
    const [x,y,z] = atWork(t);
    const state: HeroState = {
      pos:{x,y,z}, facing:t.side*Math.PI/2, vel:{x:0,y:0,z:0}, grounded:true, mode:'move',
    };
    const at = new Vector3(), target = new Vector3(), last = new Vector3();
    let error = 0, travel = 0, step = 0;
    for (let i = 0; i <= 144; i++) {
      feedCloth(t,state,i/24);
      actor.update(1/24,state);
      actor.group.updateMatrixWorld(true);
      const { left, right } = state.contact!;
      const l = actor.sockets.gripL.getWorldPosition(at).distanceTo(target.copy(left!));
      const r = actor.sockets.gripR.getWorldPosition(at).distanceTo(target.copy(right!));
      error = Math.max(l,r,error);
      if (i) {
        travel += at.distanceTo(last);
        step = Math.max(step, at.distanceTo(last));
      }
      last.copy(at);
    }
    expect(error, t.work).toBeLessThan(.008);
    expect(step,t.work).toBeLessThan(.04);
    expect(travel,t.work).toBeGreaterThan(.3);
  }
});

it('drives the needle to the cloth, clear of the case, and parks high between passes', () => {
  const set = new Workshops(), { machine } = set;
  const [wheel, needle] = machine.group.children;
  machine.set(0);
  const high = needle.position.y;
  let low = high;
  for (let i = 1; i <= 120; i++) {
    const before = wheel.rotation.x;
    machine.set(i/60);
    low = Math.min(low,needle.position.y);
    expect(wheel.rotation.x).toBeGreaterThanOrEqual(before);
    if (i >= 72) {
      expect(needle.position.y).toBeCloseTo(high);
      expect(wheel.rotation.x).toBeCloseTo(8*Math.PI);
    }
  }
  expect(low).toBeCloseTo(.048,3);
  expect(high-low).toBeCloseTo(.052,3);
});
