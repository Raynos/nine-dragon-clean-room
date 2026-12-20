import { expect, it } from 'vitest';
import { ASCENTS, stairLights } from '../src/cityscape/ascent';
import { DISTRICTS, legs } from '../src/ground/atlas';
import { StackCity } from '../src/ground/stack';
import { Geo } from '../src/look/geo';
import { Bot, rig } from './bot';
import { walk } from './chapter/walk';

it('fits both sets of lights to the real stair noses at each rise', () => {
  const city = new StackCity();
  for(const district of ['square','station'] as const) {
    const { parts } = city.builds.get(DISTRICTS[district].id)!;
    for (const flight of ASCENTS[district]) {
      const [id,axis,a,b,centre,width] = flight;
      const slope = legs(id).filter(f=>f.y[0]!==f.y[1]);
      expect(slope,id).toHaveLength(1);
      const [f] = slope, [x0,x1,z0,z1] = f.floor;
      const [p,q] = [Math.min(a,b), Math.max(a,b)], l=centre-width/2, r=centre+width/2;
      expect([x0,x1,z0,z1],id).toEqual(axis==='x'?[p,q,l,r]:[l,r,p,q]);
      expect(Math.sign(f.y[1]-f.y[0]),id).toBe(Math.sign(b-a));
      const count = Math.round(4*Math.abs(f.y[0]-f.y[1]));
      for(const phone of [false,true]) {
        const g = new Geo();
        expect(stairLights(g,parts,flight,phone),id).toBe(count);
        expect(g.pos.every(Number.isFinite)).toBe(true);
        const bounds = g.build().boundingBox!;
        expect(bounds.min.y).toBeGreaterThan(Math.min(...f.y));
        expect(bounds.max.y).toBeLessThan(Math.max(...f.y)+.014);
      }
    }
  }
});

it('lands on the gallery beyond the lintel for straight and oblique approaches', async () => {
  const b = new StackCity().builds.get('dragon-gate-square')!;
  const eyes = b.marks.filter(m=>m.kind==='gallery-eye');
  expect(eyes).toHaveLength(3);
  for (const eye of eyes) {
    const [x,y,z] = eye.at, anchor = b.anchors.find(a=>a.id===eye.id)!;
    expect([anchor.x,anchor.y,anchor.z]).toEqual(eye.at);
    for(const dx of [-3,-1,0,1,3]) {
      const place = await rig(b.parts.filter(p=>!p.soft),{anchors:b.anchors});
      const bot = new Bot(place,{x:x+dx,y:250.08,z:-28.5});
      const h=bot.hero, from=h.eye;
      bot.look.yaw=Math.atan2(from.x-x,from.z-z);
      bot.look.pitch=Math.atan2(y-from.y, Math.hypot(from.x-x,from.z-z));
      bot.run(.3);
      if(dx===0)expect(h.hook?.id).toBe(eye.id);
      // From one side the heading can favour a neighbouring lip. Both
      // pickups must still put the courier behind the guard rail.
      const id = h.hook?.id;
      bot.pad.tap('grapple'); bot.run(2.2);
      const target=JSON.stringify({id,dx,at:h.pos});
      expect(h.grounded,target).toBe(true);
      expect(h.pos.y,target).toBeCloseTo(255,1);
      expect(h.pos.z,target).toBeLessThan(-42.46);
    }
  }
});

it('walks from Train Street into the Car Shed and back through the opening in both guards', async () => {
  const { city, nav } = await walk('shed');
  const b = city.builds.get('through-tower-station')!;
  const street = { x: 13, y: 250, z: 9.1 }, shed = { x: 24, y: 243, z: -1 };
  for (const [from,to] of [[street,shed],[shed,street]]) {
    const path = nav.path(from,to);
    expect(path?.some(p=>Math.abs(p.x-18)<.61 && Math.abs(p.z-13)<.5)).toBe(true);
  }
  for (const lip of [12.85,13,13.15,13.25,13.45]) {
    const place = await rig(b.parts.filter(p=>!p.soft),{anchors:b.anchors});
    const bot = new Bot(place,{x:street.x,y:street.y+.11,z:lip});
    for (const [x,z] of [[20,lip],[20,-1],[shed.x,-1],[20,-1],[20,lip],[street.x,lip]]) {
      const ok = bot.run(6,()=>{
        const dx=x-bot.hero.pos.x, dz=z-bot.hero.pos.z, distance=Math.hypot(dx,dz);
        bot.stick(dx/Math.max(1,distance),dz/Math.max(1,distance));
        return distance<.09;
      });
      bot.stick(0,0);
      bot.run(.3);
      expect(ok,JSON.stringify({lip,x,z,at:bot.hero.pos})).toBe(true);
      if (x===street.x || x===shed.x) {
        expect(bot.hero.grounded).toBe(true);
        expect(bot.hero.pos.y).toBeCloseTo(x===street.x?street.y:shed.y,1);
      }
    }
  }
});
