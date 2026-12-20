import { expect, it } from 'vitest';
import { SpringCamera } from '../src/actors/camera';
import { ASCENTS, stairLights } from '../src/cityscape/ascent';
import { DISTRICTS, legs } from '../src/ground/atlas';
import { StackCity } from '../src/ground/stack';
import { Geo } from '../src/look/geo';
import { streetArcade } from '../src/look/street-arcade';
import type { Look } from '../src/look';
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

it('keeps the lens on the pigeon walk side of the service bridge in both orientations', async () => {
  const city = new StackCity();
  const { solids,veils } = city.geo;
  const nearby=(p:{x:number,z:number}) => p.x>=-92 && p.x<=-48 && p.z>=-60 && p.z<=-8;
  const place = await rig(solids.filter(nearby),{veils:veils?.filter(nearby)});
  const feet={x:-62,y:264.03,z:-32};
  for(const aspect of [1320/780,844/390,402/874]) {
    for (const yaw of [258,267,275,283]) for(const pitch of [0,8,15,20]) {
      const cam=new SpringCamera(place.phys);
      cam.yaw=-yaw*Math.PI/180;
      cam.pitch=pitch*Math.PI/180;
      for(let i=0;i<6;i++)cam.update(.17,feet,aspect);
      const msg=JSON.stringify({yaw,pitch,aspect,at:cam.eye});
      expect(cam.eye.x,msg).toBeLessThan(-60.07);
      expect(cam.heroShown,msg).toBe(true);
    }
  }
});

it('walks the west roof route from Kite Ledge to the concourse and back between the homes', async () => {
  const {city,nav} = await walk('roof-bridges');
  const place = await rig(city.geo.solids);
  const route=[
    [-10,12,-57.5],[-70,12,-57.5],[-70,14,-32],[-82,14,-32],[-68,14,-32],
    [-68,14,29.9],[-55,14,30],[-39,14,30],[-12,14,30],[16,14,31],
    [29,7.81,31],[35,5,31],[35,5,38],
  ].map(([x,y,z])=>({x,y:y+250,z}));
  for (const direction of [route,route.slice().reverse()]) {
    const bot=new Bot(place,{ ...direction[0],y:direction[0].y+.11 });
    bot.run(.2);
    for (let i=1;i<direction.length;i++) {
      const prev=direction[i-1],target=direction[i],label=JSON.stringify({prev,target});
      // A route that detours into K1 and climbs back up is a broken bridge.
      expect(nav.path(prev,target),label).toHaveLength(1);
      const ok=bot.run(18,()=>{
        const dx=target.x-bot.hero.pos.x,dz=target.z-bot.hero.pos.z,d=Math.max(1,Math.hypot(dx,dz));
        bot.stick(dx/d,dz/d);
        return dx*dx+dz*dz<.0081;
      });
      bot.stick(0,0);bot.run(.3);
      expect(ok,label).toBe(true);
      expect(bot.hero.grounded,label).toBe(true);
      expect(Math.abs(bot.hero.pos.y-target.y),label).toBeLessThan(.18);
    }
    bot.remove();
  }
});

it('keeps the steel and service panels clear of both routes beneath the arcade', () => {
  const view={lamp(){}} as unknown as Look;
  for (const phone of [true,false]) {
    const g=new Geo();
    streetArcade(g,view,250,phone);
    for(let i=0;i<g.pos.length;i+=3) {
      const x=g.pos[i],y=g.pos[i+1],z=g.pos[i+2];
      if(y>=18 || y<=14)continue;
      const bend=(Math.abs(x+70)<.4 && z<=-32) || Math.abs(z+32)<.4;
      const west=Math.abs(x+68)<.4;
      if(bend || west)throw new Error(`arcade in the way at ${x}, ${y}, ${z}`);
    }
  }
});
