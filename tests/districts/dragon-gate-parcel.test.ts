import { Bone, Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { KiteDay } from '../../src/districts/dragon-gate/kite-day';
import { Parcel } from '../../src/districts/dragon-gate/kite-sash';
import { Kites } from '../../src/districts/dragon-gate/kites';
import { keepSilk, type KitePose, type Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';
import { peg } from '../../src/zone/neighbourhood/dragon-gate/kite-stall';

const loop = (p: KitePose) => new Vector3().copy(p.at).addScaledVector(p.up, .51 * p.size);
const hem = (p: KitePose) => new Vector3().copy(p.at).addScaledVector(p.up, -.51 * p.size);

it.each(['red','jade'] as const)('folds the %s sail around his shoulder without touching his head', silk => {
  // Two rib paths on touchdown. The jade streamer has crossed the centre
  // of the umbrella already when the closing canopy passes the shoulder.
  const hips = new Bone(), eye = new Vector3(0,1.56,0);
  hips.position.y = .94;
  hips.rotation.y = Math.PI;
  const game = { hero: { vel: new Vector3() }, him: { bones: [hips], rig: { id: { hips: 0 } } } } as unknown as Game;
  const red = silk === 'red', at = new Vector3(), end = new Vector3();
  const up = new Vector3(red ? -.24 : .16, .97, red ? -.11 : .14).normalize();
  const normal = new Vector3(red ? -.21 : -.03, red ? .06 : -.14, .98).normalize();
  const tail = Array.from({ length: 10 }, () => new Vector3());
  const p = { at, up, normal, right: new Vector3().crossVectors(up,normal), silk, tail,
    held: true, home: false, size: 1, phase: 0, flutter: 0 };
  const folded = new Parcel(p), kites = new Kites(!red);
  const start = red ? new Vector3(-1.19,2.93,-1.42) : new Vector3(.81,2.95,-.67);
  const finish = red ? new Vector3(-.54,2.07,-.76) : new Vector3(-.01,2.05,-.66);
  const vertex = new Vector3();
  let face = Infinity, chest = Infinity;
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    p.size = .76 - .41 * k;
    at.lerpVectors(start,finish,k);
    end.set(red ? -.68 + .4*k : .37 - .57*k, 1.96 - .35*k, red ? -.78 + .31*k : -.06 - .3*k);
    for (const [j, tip] of tail.entries()) tip.copy(hem(p)).lerp(end, j / (tail.length - 1));
    kites.draw(1/60, [folded.show(game,p,0,k)], eye, false);
    const pos = kites.mesh.geometry.getAttribute('position');
    for (let j = red ? 0 : pos.count/2; j < (red ? pos.count/2 : pos.count); j++) {
      vertex.fromBufferAttribute(pos,j).add(kites.mesh.position);
      face = Math.min(face,vertex.distanceTo(eye));
      if (vertex.y > .9 && vertex.y < 1.69) chest = Math.min(chest, Math.hypot(vertex.x,vertex.z));
    }
  }
  kites.dispose();
  expect(face).toBeGreaterThan(.26);
  expect(chest).toBeGreaterThan(.22);
});
const fixed = () => {
  const scene = new Scene(), hips = new Bone(), pos = new Vector3(-11.8, 250.03, 112.9);
  hips.position.copy(pos).y += .98;
  const hero = { pos, vel: new Vector3(), facing: Math.PI, grounded: true, st: 'move' };
  const him = { group: scene, bones: [hips], rig: { id: { hips: 0 } } };
  let sent = 0;
  const day = new KiteDay({ scene, hero, him } as unknown as Game, { caught() {}, both() { sent++; } });
  const hung = new Set<Silk>(), time: Record<Silk, number | null> = { red: 0, jade: 0 };
  const leave = keepSilk(scene, {
    available: () => false, take() {}, hook: silk => hung.has(silk) ? peg[silk] : null, parcel: silk => time[silk],
  });
  const advance = () => { day.tick(1 / 60, 0); day.seat(); };
  advance();
  return { hips, day, leave, advance, hung, time, sent: () => sent };
};

it('the caught paper rides the hips through a turn and stays there through the next launch', () => {
  const { day, hips, advance, leave, sent } = fixed();
  expect(day.pair.every(p => p.size === 0)).toBe(true);
  expect(day.paper.every(p => p.pleat === 1 && p.size > .3)).toBe(true);
  const a = day.paper.map(p => hips.worldToLocal(loop(p)));
  expect(a[0]!.distanceTo(a[1]!)).toBeGreaterThan(.3);
  hips.position.x -= .7;
  hips.rotation.set(.04,1.14,-.16);
  day.begin(); advance();
  for (const [i, p] of day.paper.entries()) {
    expect(hips.worldToLocal(loop(p)).distanceTo(a[i]!)).toBeLessThan(.001);
    expect(hem(p).distanceTo(p.tail[0]!)).toBeLessThan(.001);
  }
  day.end(); advance();
  expect(sent()).toBe(0);
  leave();
});

it.each([false,true])('the line raises a single paper from the belt to the correct peg without moving the game hook, phone %s', phone => {
  const { day, advance, leave, hung, time, sent } = fixed(), kites = new Kites(phone);
  const eye = { x: -10, y: 251.5, z: 115 }, index = kites.mesh.geometry.index;
  const last = loop(day.paper[0]!);
  hung.add('red');
  for (let i = 0; i <= 66; i++) {
    time.red = i / 60; advance();
    const p = day.paper[0]!;
    expect(loop(day.pair[0]).distanceTo(peg.red.at)).toBeLessThan(.001);
    expect(hem(p).distanceTo(p.tail[0]!)).toBeLessThan(.001);
    expect(loop(p).distanceTo(last)).toBeLessThan(.12);
    last.copy(loop(p));
    if (i === 20) {
      expect(p.cord).toBeDefined();
      expect(new Vector3().copy(p.cord![0]!).distanceTo(loop(p))).toBeLessThan(.001);
      expect(new Vector3().copy(p.cord!.at(-1)!).distanceTo(peg.red.at)).toBeLessThan(.001);
      kites.draw(1/60,day.paper,eye,false);
      expect(kites.mesh.geometry.index).toBe(index);
      const g = kites.mesh.geometry, pos = g.getAttribute('position'), v = new Vector3();
      let gap = Infinity;
      for (let j = 0; j < pos.count / 2; j++) {
        v.fromBufferAttribute(pos,j);
        expect(g.boundingSphere!.containsPoint(v)).toBe(true);
        gap = Math.min(gap,v.add(kites.mesh.position).distanceTo(peg.red.at));
      }
      expect(gap).toBeLessThan(.005);
    }
    expect(day.paper[1]!.pleat).toBe(1);
  }
  expect(day.paper[0]).toBe(day.pair[0]);
  hung.add('jade'); time.jade = .22; advance();
  expect(sent()).toBe(1);
  time.jade = null; advance();
  expect(day.paper[1]).toBe(day.pair[1]);
  expect(sent()).toBe(1);
  leave(); kites.dispose();
});

it('brings the red line around the back of the coat when the peg is on the far side', () => {
  const { day, advance, hips, time, hung, leave } = fixed();
  hips.rotation.y = Math.PI;
  hung.add('red');
  let reach = Infinity;
  const point = new Vector3();
  for (let i = 0; i < 60; ++i) {
    time.red = i / 60; advance();
    const p = day.paper[0]!;
    const knots = [loop(p),p.at,...p.tail];
    if (p.cord) {
      for (let k = 1; k < p.cord.length; k++) {
        for (let n = 0; n < 5; n++) {
          knots.push(point.lerpVectors(p.cord[k-1]!,p.cord[k]!,n/5).clone());
        }
      }
    }
    for (const q of knots) {
      if (q.y < 251.88) reach = Math.min(reach, Math.hypot(q.x - hips.position.x,q.z - hips.position.z));
    }
  }
  expect(reach).toBeGreaterThan(.26);
  leave();
});
