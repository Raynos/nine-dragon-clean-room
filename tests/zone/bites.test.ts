import { expect, it } from 'vitest';
import { Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { ring } from '../combat/ring';
import type { Extra } from '../../pages/one/types';
import type { Zone } from '../../src/zone/open';
import { eats } from '../../src/zone/open/food';
import { HeroBody } from '../../src/yard/bodies';

it.each(['egg-tart','steamed-buns','fried-dough'])('takes smaller bites from the torn edge of %s', async id => {
  const r = await ring();
  try {
    const him = new HeroBody(r.fight,'hero').body;
    const { hero, fight } = r, scene = new Scene(), extras = new Set<Extra>();
    const bites: number[] = [];
    const sound = (name: string,at:Vector3) => {
      expect(name).toBe('bite');
      expect(at.distanceTo(him.mouth())).toBeLessThan(.001);
      bites.push(t);
    };
    const game = { scene,extras,hero,him,fight,camera:new PerspectiveCamera(),light:{},sound };
    const zone = { game,fight } as unknown as Zone;
    const { pos } = hero;
    const by = { x:pos.x+.84, y:pos.y, z:pos.z+.62 };
    const meal = eats(zone,id,{ id:'cook',at:pos,reach:1.7,by,stand:null });
    const dish = scene.getObjectByName('held dish')!;
    scene.add(him.group);
    const dt=1/30;
    let t=0, support=0, maxSpan=0;
    const hit: number[] = [], length: number[] = [], clearance: number[] = [];
    const p = new Vector3();
    while (meal.tick(dt)!=='done') {
      t+=dt;
      him.update(dt,meal.body!(dt));
      him.group.updateMatrixWorld(true);
      for (const e of extras) e.draw?.(dt);
      if (bites.length===3) expect(dish.visible).toBe(false);
      if (!dish.visible) continue;
      dish.updateMatrixWorld(true);
      const mouth = him.mouth();
      const left = dish.worldToLocal(him.sockets.gripL.getWorldPosition(new Vector3()));
      if (t>=.845 && t<3.32) {
        if(left.y<-.035 && left.y>-.18) support++;
        maxSpan=Math.max(maxSpan,left.length());
      }
      let low=Infinity,high=-Infinity,close=Infinity,inside=-Infinity;
      for (const m of dish.children) {
        if (!(m instanceof Mesh) || !m.visible) continue;
        const g = m.geometry, index = g.index;
        const a = g.getAttribute('position');
        expect(g.drawRange.count).toBeGreaterThan(0);
        const start = g.drawRange.start;
        const end = Math.min(index?.count ?? a.count,start+g.drawRange.count);
        for(let i=start;i<end;i++) {
          p.fromBufferAttribute(a,index?.getX(i) ?? i);
          low = Math.min(low,p.z); high = Math.max(high,p.z);
          p.applyMatrix4(m.matrixWorld);
          close = Math.min(close,p.distanceTo(mouth));
          inside = Math.max(inside,p.y-mouth.y);
        }
      }
      if (high>low) {
        const n=bites.length;
        length[n]=high-low;
        hit[n]=Math.min(hit[n]??Infinity,close);
        clearance[n]=Math.max(clearance[n]??-Infinity,inside);
      }
    }
    expect(bites).toHaveLength(3);
    expect(support).toBeGreaterThan(70);
    expect(maxSpan).toBeLessThan(.18);
    expect(length).toHaveLength(3);
    expect(length[0]-length[1]).toBeGreaterThan(.012);
    expect(length[1]-length[2]).toBeGreaterThan(.012);
    expect(Math.max(...hit)).toBeLessThan(.012);
    // His nose is above the bite. An upright dough stick used to pierce it.
    expect(Math.max(...clearance)).toBeLessThan(.023);
    meal.stop();
    expect(extras.size).toBe(0);
  } finally { r.fight.phys.world.free(); }
});
