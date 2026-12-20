import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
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
