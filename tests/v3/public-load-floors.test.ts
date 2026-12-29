// Sight from the adjoining street and from the wearer's side of the counter.
// Use the same bodies as the joined city, including the public story floors.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { BoxCol } from '../../src/core/physics';
import { bodyBlocked, settle } from '../../src/core/safe-ground';
import { solidsOf as hall } from '../../src/districts/porters-row/shapes';
import { solidsOf as market } from '../../src/districts/west-market/shapes';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf, hollows } from '../../src/zone/city/bodies';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import { relay } from '../../src/zone/public/load-route';
import { rig } from '../bot';


const film='.vite/films/'+now.file.split('/').pop()!;
test.runIf(existsSync(film))('both night rounds have room for two people and the crossbar from the scale to the hatch',async()=>{
  const file=JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(file);
  const {geo,land}=builtCity(file,places as never);
  const fixed=[...hollows(geo.solids),...await edgesOf(now.city),...await bodiesOf('city')];
  const plates=[...market(),...hall()].map(({yaw,...q})=>({...q,rot:{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}}));
  const fixedHere=[...fixed,...plates,...await bodiesOf('west-market'),...await bodiesOf('porters-row')];
  const trouble:string[]=[];
  for(const porters of [false,true]){
    const route=relay(porters), at=route.at(1.8,0);
    const near=(q:BoxCol)=>!q.hollow && Math.abs(q.y-at.y)<q.hy+4 && Math.hypot(q.x-at.x,q.z-at.z)<Math.hypot(q.hx,q.hz)+7;
    const verts:number[]=[],idx:number[]=[];
    land.mesh(t=>{
      if(t.some(([x,,z])=>Math.abs(x!-at.x)<7&&Math.abs(z!-at.z)<7))
        for(const corner of t){idx.push(idx.length);verts.push(...corner);}
    });
    const {phys}=await rig(fixedHere.filter(near));
    if(idx.length)phys.addStatic([],{verts,idx});
    phys.step();phys.refreshQueries();
    for(const side of [-.89,-.55,0,.55,.89]){
      for(let i=0;i<=48;i++){
        const {x,y,z}=route.at((route.length+.69)*i/48,side);
        const p=settle(phys,x,y,z,.55);
        if(!p || Math.abs(p.y-y)>.18 || bodyBlocked(phys,x,p.y+.031,z)){
          trouble.push((porters?'hall':'market')+' lane '+side+' at '+i+' '+x+','+z+' floor '+p?.y);break;
        }
      }
    }
  }
  expect(trouble).toEqual([]);
},120000);
