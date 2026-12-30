import { Matrix4, Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { KiteDay } from '../../src/districts/dragon-gate/kite-day';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { spread } from '../../src/move/canopy';
import { keepSilk, type Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';

it.each([['red','hero',30],['jade','heroPhone',20],['red','heroPhone',60]] as const)(
  'keeps the %s wish on one flexing rib through a dive in %s at %i Hz', (silk,tier,hz) => {
    const scene = new Scene(), taken: Silk[] = [], st = idleState();
    const him = create(HIM.params,HIM.seed,tier);
    const hero = { pos: st.pos, vel: st.vel, st: 'glide', facing: Math.PI, grounded: false };
    const game = { scene, hero, him, sound() {} } as unknown as Game;
    const day = new KiteDay(game,{ caught: id => taken.push(id), both() {} });
    const off = keepSilk(scene,{ available: () => !taken.length, hook: () => null, take() {} });
    const index = silk === 'red' ? 0 : 1;
    const p = day.pair[index], tip = new Vector3(), inHat = new Matrix4(), k = him.rig.m.hk;
    const u = him.umbrella!, cloth = u.geometry.getAttribute('position');
    day.begin();
    st.armed = true; st.facing = hero.facing; st.grounded = false;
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
      day.tick(1/hz,spread(lifting));
      him.update(1/hz,st);
      him.group.updateMatrixWorld(true);
      day.seat();
      if (t < -.1) continue;
      const last = p.tail.at(-1)!;
      const gap = (j: number) => tip.fromBufferAttribute(cloth,j).applyMatrix4(u.matrixWorld).distanceTo(last);
      if (rib < 0) rib = u.frame.layout.tips.reduce((a,b)=> gap(a) < gap(b) ? a : b);
      max = Math.max(max,gap(rib));
      inHat.copy(him.sockets.head.matrixWorld).invert();
      for (const q of p.tail) {
        tip.copy(q).applyMatrix4(inHat);
        const r = Math.hypot(tip.x,tip.z-.004);
        const brim = Math.max(r-.294*k,tip.y-k*(.07-.15*(r/(.294*k))**.92),-tip.y-.09*k);
        clearance = Math.min(clearance,brim,Math.hypot(r,tip.y+.137*k)-.135*k);
      }
      seen += Number(p.held && u.visible);
    }
    off();
    expect(taken).toEqual([silk]);
    expect(seen).toBeGreaterThan(hz*1.5);
    expect.soft(max).toBeLessThan(.004);
    expect.soft(clearance).toBeGreaterThan(.036);
  });
