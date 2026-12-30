// The camera is real, its owner only provides a clock and the collision ray.
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import type { Live } from '../../src/crowd/view';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { inFrame, notice } from '../../src/photos/notice';

function street() {
  const camera = new PerspectiveCamera(54, 1, .08, 100);
  camera.position.set(0, 1.6, 0); camera.updateMatrixWorld();
  const cast = vi.fn<(...args: number[]) => object | null>(() => null);
  const fight = { time: 0, phys: { cast } } as unknown as Fight;
  const person = (seed: number, x = 0): Live => ({
    who: { id: 'local' + seed, seed, role: 'watcher', voice: 'bun', stops: [], walks: [], pace: 0 },
    pos: { x, y: 0, z: -3.2 }, vel: { x: 0, y: 0, z: 0 },
    doing: 'stand', facing: 0, far: 2, look: null, job: null, idle: true, act: null,
  });
  const step = (people: Live[], t: number, raised = true, pressed = false) => {
    fight.time = t;
    notice(fight, camera, raised, pressed);
    const frame = inFrame(fight);
    for (const p of people) {
      p.look = p.gaze = p.expression = null;
      if (typeof p.pose === 'function') p.pose = null;
      frame?.react(p);
    }
  };
  return { step, fight, camera, cast, person };
}

it('needs attention and line of sight, reacts in character, and settles even if the lens stays up', () => {
  const { step, person, cast } = street();
  const shy = person(2), willing = person(1), away = person(4), gone = person(6, 3);
  away.facing = Math.PI;
  const group = [shy, willing, away, gone];
  for (let i = 0; i < 5; i++) step(group, i / 60);
  expect(group.every(p => !p.gaze)).toBe(true);
  for (let i = 5; i < 87; i++) step(group, i / 60);
  expect(willing.gaze?.x).toBeCloseTo(0, 2);
  expect(willing.expression?.smile).toBeGreaterThan(.4);
  expect(typeof willing.pose).toBe('function');
  expect(typeof shy.pose).toBe('function');
  expect(Math.abs(shy.gaze!.x)).toBeGreaterThan(.6);
  expect(shy.expression?.squint).toBeGreaterThan(.17);
  expect(away.look).toBeNull();
  expect(gone.look).toBeNull();
  expect(cast.mock.calls.length).toBeLessThan(40);
  for (let i = 87; i < 330; i++) step(group, i / 60);
  expect(group.every(p => !p.gaze && !p.expression && !p.pose)).toBe(true);
});

it('gives two greeters different smiles and lets the cheeks relax before they look away', () => {
  const { person, step } = street(), wide = person(1), small = person(3);
  const people = [wide, small];
  for (let i = 0; i <= 26; ++i) step(people, i / 48);
  // Recognition first. The mouth should not rise in lockstep with the brow.
  expect(wide.expression?.browUp).toBeGreaterThan(.13);
  expect(wide.expression?.smile).toBeLessThan(.06);
  for (let i = 27; i <= 70; ++i) step(people, i / 48);
  const held = { ...wide.expression };
  expect(held.smile).toBeGreaterThan(.53);
  expect(held.squint).toBeGreaterThan(.21);
  expect(held.jaw! - small.expression!.jaw!).toBeGreaterThan(.075);
  expect(Math.abs(held.smileL! - held.smileR!)).toBeGreaterThan(.013);
  for (let i = 71; i <= 141; ++i) step(people, i / 48);
  expect(wide.expression?.smile).toBeGreaterThan(.36);
  expect(wide.expression?.squint).toBeLessThan(held.squint! - .04);
  expect(wide.expression?.jaw).toBeLessThan(held.jaw! - .05);
});

it('respects the current optical crop and walls and leaves occupied hands at work', () => {
  const { step, person, cast, camera } = street();
  const a = person(1, .88);
  a.holds = ['umbrella']; a.pose = 'umbrella';
  camera.fov = 18; camera.updateProjectionMatrix();
  for (let i = 0; i < 45; i++) step([a], i / 30);
  expect(a.look).toBeNull();
  expect(cast).not.toHaveBeenCalled();
  camera.fov = 53; camera.updateProjectionMatrix();
  cast.mockReturnValue({ t: .5 });
  for (let i = 45; i < 81; i++) step([a], i / 30);
  expect(cast).toHaveBeenCalled();
  expect(a.look).toBeNull();
  cast.mockReturnValue(null);
  for (let i = 81; i < 122; i++) step([a], i / 30);
  expect(a.gaze).not.toBeNull();
  expect(a.pose).toBe('umbrella');
  expect(a.holds).toEqual(['umbrella']);
  a.stare = .56;
  step([a], 4.1);
  expect(a.expression).toBeNull();
});

it('a quick shutter produces a delayed glance without staging the photograph', () => {
  const { step, person, fight, cast } = street();
  const a = person(1);
  step([a], 0, false);
  expect(inFrame(fight)).toBeUndefined();
  expect(cast).not.toHaveBeenCalled();
  step([a], .1, false, true);
  expect(a.look).toBeNull();
  for (let i = 4; i <= 18; i++) step([a], i / 30, false);
  expect(a.look).not.toBeNull();
  expect(a.pose).toBeFalsy();
  step([a], 3, false);
  expect(a.look).toBeNull();
  expect(inFrame(fight)).toBeUndefined();
});

it('the rolling shoulder lifts a real open palm and the timid sitter shades a cheek', () => {
  const { person, step } = street();
  const willing = person(1), shy = person(2);
  const params = resolveParams({ height: 1.69, sex: 0, age: 38 } as Parameters<typeof resolveParams>[0], 12);
  const rig = buildRig(params, .02, false), d = new Doll(rig);
  for (let i = 0; i <= 84; i++) step([willing, shy], i / 60);
  for (const [resident, side] of [[willing, 'R'], [shy, 'L']] as const) {
    d.set(rig.localQ, rig.restPos[rig.id.hips]); d.solve();
    expect(typeof resident.pose).toBe('function');
    if (typeof resident.pose === 'function') resident.pose(d, 0);
    d.solve();
    const index = rig.id['hand' + side], hand = d.wp[index], head = d.wp[rig.id.head];
    expect(hand.z - head.z).toBeGreaterThan(.19);
    expect(hand.y).toBeGreaterThan(head.y - .14);
    const outward = new Vector3(0, 0, -1).applyQuaternion(d.wq[index]);
    expect(outward.z).toBeGreaterThan(.8);
    if (resident === shy) expect(Math.abs(hand.x - head.x)).toBeLessThan(.12);
    else expect(Math.abs(hand.x - head.x)).toBeGreaterThan(.21);
  }
});

it.each([-.84, .84])('a welcoming palm leaves the face clear, even looking across the fruit stall at %s radians', angle => {
  const { person, step } = street(), sitter = person(1);
  sitter.facing = -angle;
  const rig = buildRig(resolveParams({ height: 1.69, sex: 0, age: 38 } as Parameters<typeof resolveParams>[0], 12), .02, false);
  const d = new Doll(rig);
  for (let i = 0; i <= 100; i++) {
    step([sitter], i / 60);
    if (i < 70) continue;
    d.set(rig.localQ, rig.restPos[rig.id.hips]); d.solve();
    if (typeof sitter.pose !== 'function') throw Error('Expected the wave');
    sitter.pose(d, 0); d.solve();
    const palm = rig.id.handR, across = d.wp[palm].clone().sub(d.wp[rig.id.head]);
    const view = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    expect(across.x * view.z - across.z * view.x).toBeLessThan(-.16);
    expect(new Vector3(0, 0, -1).applyQuaternion(d.wq[palm]).dot(view)).toBeGreaterThan(.69);
  }
});
