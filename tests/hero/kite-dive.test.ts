import { Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Eyes } from '../../src/actors/eyes';
import { KiteDay } from '../../src/districts/dragon-gate/kite-day';
import { STRING } from '../../src/districts/dragon-gate/kite-paper';
import { Kites } from '../../src/districts/dragon-gate/kites';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { spread } from '../../src/move/canopy';
import { keepSilk, type Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';

it.each([
  ['red','hero',30,false], ['jade','heroPhone',20,false], ['red','heroPhone',60,false],
  ['red','hero',30,true], ['jade','heroPhone',20,true], ['red','heroPhone',60,true],
] as const)(
  'keeps the %s wish on one flexing rib through a dive in %s at %i Hz, eye level %s', (silk,tier,hz,eyeLevel) => {
    const scene = new Scene(), taken: Silk[] = [], st = idleState();
    const him = create(HIM.params,HIM.seed,tier);
    const hero = { pos: st.pos, vel: st.vel, st: 'glide', facing: Math.PI, grounded: false };
    const view = { scene, hero, him, eyeLevel, sound() {} };
    const game = view as unknown as Game;
    const day = new KiteDay(game,{ caught: id => taken.push(id), both() {} });
    const off = keepSilk(scene,{ available: () => !taken.length, hook: () => null, take() {} });
    const index = silk === 'red' ? 0 : 1;
    const p = day.pair[index], tip = new Vector3(), inHat = new Matrix4(), k = him.rig.m.hk;
    const u = him.umbrella!, cloth = u.geometry.getAttribute('position');
    day.begin();
    st.armed = true; st.facing = hero.facing; st.grounded = false;
    // The suspended torso leads a bank as the traveller follows the tail.
    if (eyeLevel) hero.facing += index ? -.56 : .56;
    const art = new Kites(tier === 'heroPhone'), eyes = new Eyes();
    const pos = art.mesh.geometry.getAttribute('position');
    // Last embroidered slip ends in a row of three, before the suspension cord.
    const end = (index+1)*pos.count/2 - 2*(STRING+1) - 2;
    const camera = new PerspectiveCamera(66,tier === 'heroPhone' ? 402/874 : 1.6);
    const look = { yaw: 0, pitch: .65 };
    let fall = 0, nearest = 2, raised = 0;
    st.pos.x = index ? 4.88 : 2.13;
    st.pos.z = index ? 114.8 : 111.33;
    st.pos.y = 247.85;
    let rib = -1, clearance = 1, max = 0, seen = 0, lifting = 0;
    for (let i=0; i<hz*5; i++) {
      const t = i/hz - 3.4;
      st.mode = hero.st = t >= 0 && t < .6 ? 'dive' : 'glide';
      st.vel.y = t < 0 ? 3.5 : t < .6 ? -39*t : Math.min(9,-23.4+39*(t-.6));
      st.pos.y += st.vel.y/hz;
      lifting = st.mode === 'glide' ? lifting+1/hz : 0;
      if (t > .25) view.eyeLevel = !eyeLevel;
      day.tick(1/hz,spread(lifting));
      him.update(1/hz,st);
      him.group.updateMatrixWorld(true);
      day.seat();
      if (t < (eyeLevel ? -.28 : -.1)) continue;
      const last = p.tail.at(-1)!;
      const gap = (j: number) => tip.fromBufferAttribute(cloth,j).applyMatrix4(u.matrixWorld).distanceTo(last);
      if (rib < 0) rib = u.frame.layout.tips.reduce((a,b)=> gap(a) < gap(b) ? a : b);
      max = Math.max(max,gap(rib));
      const lens = eyes.step(1/hz,st.pos,look,false,camera.aspect,0,true);
      art.draw(1/hz,day.paper,lens.eye,false);
      for (let j = end-13; j <= end+1; j++) {
        tip.fromBufferAttribute(pos,j).add(art.mesh.position);
        nearest = Math.min(nearest,tip.distanceTo(lens.eye));
      }
      tip.fromBufferAttribute(pos,end).add(art.mesh.position);
      if (t < 0 && eyeLevel && last.y-tip.y > .19) {
        camera.fov = lens.fov;
        camera.position.copy(lens.eye);
        camera.rotation.set(look.pitch,look.yaw,0,'YXZ');
        camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        tip.project(camera);
        if (Math.abs(tip.x) < .95 && Math.abs(tip.y) < .95 && Math.abs(tip.z) < 1) fall++;
      } else if (t > .15 && t < .45 && tip.y > last.y+.09) raised++;
      inHat.copy(him.sockets.head.matrixWorld).invert();
      for (const q of p.tail) {
        tip.copy(q).applyMatrix4(inHat);
        const r = Math.hypot(tip.x,tip.z-.004);
        const brim = Math.max(r-.294*k,tip.y-k*(.07-.15*(r/(.294*k))**.92),-tip.y-.09*k);
        clearance = Math.min(clearance,brim,Math.hypot(r,tip.y+.137*k)-.135*k);
      }
      seen += Number(p.held && u.visible);
    }
    off(); art.dispose();
    expect(taken).toEqual([silk]);
    expect(seen).toBeGreaterThan(hz*1.5);
    if (eyeLevel) expect.soft(fall).toBeGreaterThanOrEqual(Math.floor(.18*hz));
    expect.soft(nearest).toBeGreaterThan(.325);
    expect.soft(raised).toBeGreaterThan(.15*hz);
    expect.soft(max).toBeLessThan(.004);
    expect.soft(clearance).toBeGreaterThan(.036);
  });
