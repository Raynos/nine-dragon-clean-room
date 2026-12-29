import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Body } from '../../src/crowd/body';
import { CrowdView, type Live } from '../../src/crowd/view';
import { cityRoster, nightDye } from '../../src/crowd/wardrobe';
import { SquareDay } from '../../src/districts/dragon-gate/day-look';
import { Moves } from '../../src/districts/dragon-gate/dragon';
import { beforeLens, clearWay, talksTo } from '../../src/town/clearing';
import type { Day } from '../../src/zone/neighbourhood/dragon-gate/day';
import { followMover } from '../../src/zone/city/dress';

const off = { x: 0, y: -1e6, z: 0 };
const player = { x: 0, y: 0, z: 0 };
function fixture() {
  const camera = new THREE.PerspectiveCamera(50, 402 / 874, .1, 400);
  camera.position.set(0, 1.6, 4); camera.updateMatrixWorld();
  const square = new SquareDay(new Moves(true));
  const view = new CrowdView(new THREE.Scene(), camera, {
    bodies: 1, roster: cityRoster().filter(o => o.key === 'porter 0'), most: 6, dye: nightDye, night: true, player: () => player,
  });
  square.crew.tick({ time: 0, hour: 0, carry: {}, life: { read() {} } } as unknown as Day, player, 0);
  const { seven, sweep } = square.crew;
  Object.assign(seven.pos, player);
  Object.assign(sweep.pos, player);
  const body = () => (view as unknown as { pool: Body[] }).pool[0]!;
  return { view, seven, sweep, square, camera, body };
}

test('a district hand prop follows the posed wrist, clears in the same picture and is released with the batch', async () => {
  const { view, seven, square, camera, body } = fixture();
  const m = new THREE.Matrix4();
  const part = square.kettle;
  let released = false;
  const own: { dispose(): void }[] = [];
  let send = followMover(part, next => { expect(released).toBe(false); m.copy(next); }, own);
  let t = 0;
  const draw = (people: Live[]) => {
    beforeLens(camera, player);
    view.draw(1 / 60, t += 1 / 60, camera.position, people);
    if (!released) send(t);
  };
  try {
    clearWay(off, off); await view.make();
    part.put(0, .9, .33);
    const handle = new THREE.Vector3(), wrist = new THREE.Vector3();
    const contact = () => {
      const { doll, group } = body();
      group.updateMatrixWorld();
      wrist.copy(doll.wp[doll.rig.id.handL]!).applyMatrix4(group.matrixWorld);
      handle.set(.04, .28, 0).applyMatrix4(m);
      expect(handle.distanceTo(wrist)).toBeLessThan(.01);
    };
    for (let n = 0; n < 24; n++) {
      seven.facing += .07; seven.pos.x += .015;
      draw([seven]); contact();
    }
    // Her feet leave the hero, her head fills the lens. The floor and the shadow can still be seen.
    Object.assign(seven.pos, { x: 0, y: 0, z: 2.7 });
    for (let n = 0; n < 40; n++) draw([seven]);
    expect(m.getMaxScaleOnAxis()).toBeLessThan(.01);
    talksTo(seven.pos); draw([seven]); contact();
    talksTo(null); draw([seven]); expect(m.getMaxScaleOnAxis()).toBeLessThan(.01);
    Object.assign(seven.pos, player);
    for (let n = 0; n < 40; n++) draw([seven]);
    contact();
    clearWay(camera.position, { x: 0, y: 1, z: -3 });
    draw([seven]); expect(m.getMaxScaleOnAxis()).toBeLessThan(.01);
    clearWay(off, off); draw([seven]); contact();
    draw([]); expect(m.getMaxScaleOnAxis()).toBeLessThan(.01);
    seven.pos.z = -48; draw([seven]); expect(view.seen.bodies).toBe(0);
    expect(m.getMaxScaleOnAxis()).toBeLessThan(.01);
    expect(own).toHaveLength(1); own[0]!.dispose(); released = true;
    Object.assign(seven.pos, player); draw([seven]);
    send = followMover(part, next => m.copy(next), own); released = false;
    draw([seven]); contact(); own[1]!.dispose();
  } finally { view.stop(); talksTo(null); clearWay(off, off); beforeLens(camera, null); }
}, 30000);


test('the broom follows both grips and the stool does not inherit it when the body changes hands', async () => {
  const { view, square, camera, sweep, body } = fixture();
  const brush = new THREE.Matrix4(), own: { dispose(): void }[] = [];
  const post = followMover(square.broom, m => brush.copy(m), own);
  const grip = new THREE.Vector3(), wrist = new THREE.Vector3();
  const { regular } = square.crew;
  Object.assign(regular.pos, player);
  regular.job = 'sit'; regular.doing = 'sit'; regular.pose = 'cup';
  const frame = (who: Live, step: number) => {
    beforeLens(camera, player);
    view.draw(1 / 60, step / 60, camera.position, [who]);
    post(step / 60);
  };
  try {
    clearWay(off, off); await view.make();
    for (let i = 0; i < 40; i++) {
      sweep.facing += .03; square.crew.stroke = .39 * Math.sin(i / 23);
      frame(sweep, i);
      const { doll, group } = body();
      group.updateMatrixWorld();
      // Both wrists can slide along the pole as an arm straightens.
      const shaft = new THREE.Line3(
        new THREE.Vector3(-.126, 1.36, .03).applyMatrix4(brush),
        new THREE.Vector3(.233, .203, .862).applyMatrix4(brush),
      );
      for (const which of ['handL', 'handR'] as const) {
        wrist.copy(doll.wp[doll.rig.id[which]]!).applyMatrix4(group.matrixWorld);
        shaft.closestPointToPoint(wrist, true, grip);
        expect(grip.distanceTo(wrist), which + ' on frame ' + i).toBeLessThan(.045);
      }
      expect(brush.elements[13]).toBeCloseTo(sweep.pos.y, 3);
    }
    for (let i = 40; i < 90; i++) {
      frame(regular, i);
      expect(view.seen.bodies).toBe(1);
      expect(body().st.seat).toBe(.43);
      expect(body().pose).toBe('cup');
      expect(brush.getMaxScaleOnAxis()).toBeLessThan(.01);
    }
    frame(sweep, 90);
    expect(brush.getMaxScaleOnAxis()).toBeGreaterThan(.8);
  } finally { own.forEach(part => part.dispose()); view.stop(); beforeLens(camera, null); }
}, 30000);

test('the city actually submits the prior crowd pose before asking for its successor', async () => {
  const { square, seven, camera, body, view } = fixture();
  const sent = new THREE.Matrix4(), own: { dispose(): void }[] = [];
  const submit = followMover(square.kettle, m => sent.copy(m), own);
  try {
    clearWay(off, off); await view.make();
    // ground.drawing.draw renders the previous body before town.draw poses the next one.
    beforeLens(camera, player);
    view.draw(1 / 60, 0, camera.position, [seven]);
    expect(body().group.visible).toBe(true);
    const grip = square.kettle.m.clone();
    submit(.01);
    expect(sent.elements).toEqual(grip.elements);
    expect(sent.getMaxScaleOnAxis()).toBeCloseTo(1);
    view.draw(1 / 60, 1 / 60, camera.position, []);
    submit(.02);
    expect(sent.getMaxScaleOnAxis()).toBeLessThan(.01);
  } finally { own.forEach(part => part.dispose()); view.stop(); beforeLens(camera, null); }
}, 30000);
