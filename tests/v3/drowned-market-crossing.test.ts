// A gap in the reflections is only useful if the whole boat can get through.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { bodyBlocked, settle } from '../../src/core/safe-ground';
import { shapes } from '../../src/districts/drowned-market/shapes';
import { AT } from '../../src/districts/drowned-market/where';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf, hollows } from '../../src/zone/city/bodies';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import { Ride, Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { banks, moor, ports, skiff } from '../../src/zone/neighbourhood/drowned-market/boat';
import { Bot, rig } from '../bot';

const film = '.vite/films/' + now.file.split('/').pop()!;
test.runIf(existsSync(film))('Tin’s skiff keeps its crew above the real floor between the piers', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(file);
  const { geo, land } = builtCity(file, places as never);
  const market=shapes({phone:true}).ground.solids.map(q=>({...q,x:q.x+AT.x,y:q.y+AT.y,z:q.z+AT.z}));
  const fixed = [
    ...hollows(geo.solids), ...await edgesOf(now.city), ...await bodiesOf('city'),
    ...market, ...await bodiesOf('drowned-market'),
  ];
  const near=fixed.filter(q=>!q.hollow&&q.y-q.hy<71&&q.y+q.hy>62&&
    Math.hypot(q.x-AT.x,q.z-AT.z)<33+Math.hypot(q.hx,q.hz));
  const place=await rig(near), { phys }=place;
  const verts: number[] = [], idx: number[] = [];
  land.mesh(t => {
    if (t.some(([x,y,z]) => Math.abs(x!-AT.x)<33 && Math.abs(z!-AT.z)<33 && Math.abs(y!-AT.y)<6))
      for (const corner of t) { idx.push(idx.length); verts.push(...corner); }
  });
  if (idx.length) phys.addStatic([], { verts, idx });
  phys.step(); phys.refreshQueries();
  const fleet = new Rides(phys,[]), ride = new Ride(phys,skiff(()=>2.65));
  fleet.rides.push(ride);
  const b = new Bot(place,banks[0]);
  const wait = (n:number,x=0,z=0)=>{
    for(let i=0;i<n;i++){
      ride.dwell({least:2});
      b.stick(x,z); b.hero.tick(b.pad,b.look); fleet.tick(b.hero); phys.step(); b.pad.now+=M.tick;
    }
  };
  const walk=(target:typeof AT)=>{
    for(let i=0;i<300;i++){
      const dx=target.x-b.hero.pos.x,dz=target.z-b.hero.pos.z,d=Math.hypot(dx,dz);
      if(d<.135){wait(24);return;}
      const s=Math.min(.48/d,.85);
      wait(1,dx*s,dz*s);
    }
    throw Error('No way to '+JSON.stringify({target,stopped:b.hero.pos,ground:b.hero.grounded}));
  };
  wait(30);
  let samples=0;
  const faults:string[]=[];
  for(const from of [0,1]){
    const to=1-from;
    const landing=banks[from];
    const q=settle(phys,landing.x,landing.y,landing.z,.7);
    expect(q).toBeTruthy();
    expect(Math.abs(landing.y-q!.y)).toBeLessThan(.31);
    walk(ports[from]);
    expect(fleet.carrying===ride,JSON.stringify(b.hero.pos)).toBe(true);
    expect(ride.send(moor(to))).toBe(true);
    for(let i=0;ride.at!==to && i<1800;i++){
      wait(1);
      const p=ride.cars[0].pose;
      if(fleet.carrying!==ride || !b.hero.grounded || ride.held>0 || Math.abs(p.y-b.hero.pos.y)>.12)
        throw Error('Lost passenger '+JSON.stringify({i,hero:b.hero.pos,p,s:ride.s}));
      if(i%4===0)for(const u of [-.54,0,.54])for(const v of [-1.68,-.84,0,.84,1.68]){
        const x=p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw);
        const z=p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw);
        if(bodyBlocked(phys,x,p.y,z))faults.push([i,u,v].join(' '));
        samples++;
      }
    }
    expect(ride.at).toBe(to);
    walk(banks[to]);
    expect(fleet.carrying===null).toBe(true);
    expect(b.hero.grounded).toBe(true);
  }
  expect(samples).toBeGreaterThan(8000);
  expect(faults.slice(0,6)).toEqual([]);
  ride.retire(fleet);
  expect(fleet.rides.length).toBe(0);
  expect(near.length).toBeGreaterThan(30);
},120000);
