// What the winch men show by what their mind says: the red rag before the throw, an empty fist after it, a hook that stays where it bit on a taut line.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { bodiesOf, thingOf } from '../../src/foes/clips/things';
import { create } from '../../src/hero/hero';

const make = (kind: string) => { const [r] = bodiesOf(kind)!.roles, b = create(r.params, r.seed, 'npc', { outfit: r.outfit, fittings: r.fittings }), thing = thingOf(kind, b); b.group.updateMatrixWorld(true); return { b, shows: thing.shows!, all: b.group.getObjectByName('signal')!, hook: (side: 'L' | 'R') => b.sockets[`grip${side}`].children.find((o) => o.name === 'hook') }; };
const seen = (o: THREE.Object3D): THREE.Object3D[] => o.children.filter((c) => c.visible);

test('a red rag stands over his head within a quarter of a second, and only as long as he says so', () => {
  const { b, shows, all } = make('hookman'); shows({ stance: 'coil' }); expect(seen(all)).toHaveLength(0);
  for (let i = 0; i < 15; i++) shows({ stance: 'rag' }, 1 / 60); b.group.updateMatrixWorld(true);
  const box = new THREE.Box3(); for (const o of seen(all)) box.expandByObject(o); expect(box.max.y).toBeGreaterThan(b.rig.m.H - 0.1); expect(seen(all)).toHaveLength(2);
  shows({ stance: 'coil', line: { x: 0, y: 1, z: 9 } }); expect(seen(all), 'no rope before the throw').toHaveLength(0);
});
test('the hook is out of his left fist while it flies', () => {
  const { shows, hook } = make('hookman'); expect(hook('L')!.visible).toBe(true); shows({ spent: true }); expect(hook('L')!.visible).toBe(false); shows({ spent: false }); expect(hook('L')!.visible).toBe(true);
});
test('the winchman: each hook stays where it bit, on a line from that hand', () => {
  const { b, shows, all, hook } = make('winchman'), at = { x: 1.5, y: 1.2, z: 5 }; shows({ lines: [at, null] }); b.group.updateMatrixWorld(true);
  expect([hook('L')!.visible, hook('R')!.visible]).toEqual([false, true]); expect(seen(all)).toHaveLength(2);
  const near = seen(all).find((o) => o.name === 'hook')!.getWorldPosition(new THREE.Vector3()); expect(near.distanceTo(new THREE.Vector3(at.x, at.y, at.z))).toBeLessThan(0.25);
  shows({ gone: [false, true] }); expect([hook('L')!.visible, hook('R')!.visible]).toEqual([true, false]); expect(seen(all), 'its flight is drawn elsewhere').toHaveLength(0);
  shows({ lines: [at, at], gone: [true, true] }); expect(seen(all)).toHaveLength(4); shows({ lines: [null, null] }); expect(seen(all)).toHaveLength(0); expect(hook('L')!.visible && hook('R')!.visible).toBe(true);
});
