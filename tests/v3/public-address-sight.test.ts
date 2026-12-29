// Sight from the adjoining street and from the wearer's side of the counter.
// Use the same bodies as the joined city, including the public story floors.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import type { BoxCol } from '../../src/core/physics';
import { bodyBlocked, settle } from '../../src/core/safe-ground';
import { floors as roof } from '../../src/districts/kite-roofs/floors';
import { floors as gate } from '../../src/districts/dragon-gate/floors';
import { floors as lift } from '../../src/districts/tower-lift/floors';
import { floors as boats } from '../../src/districts/coffin-row/floors';
import { floors as station } from '../../src/districts/first-station/floors';
import { floors as gold } from '../../src/districts/gold-street/floors';
import { floors as gardens } from '../../src/districts/cloud-gardens/floors';
import { solidsOf as hall } from '../../src/districts/porters-row/shapes';
import { solidsOf as market } from '../../src/districts/west-market/shapes';
import { floors as stairs } from '../../src/districts/rope-street/floors';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf, hollows } from '../../src/zone/city/bodies';
import { CARDS, settle as cards, whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import { besideMark } from '../../src/zone/public/receiving';
import { rig } from '../bot';

const grounds: Record<string,[string,()=>BoxCol[]]> = {
  'porters-row':['hall',()=>hall().map(({yaw,...q})=>({...q,rot:{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}}))],
  'rope-street':['road',stairs], 'tower-lift':['head',lift], 'coffin-row':['noodles',boats],
  'first-station':['view',station], 'gold-street':['camp',gold], 'cloud-gardens':['gate',gardens],
  'kite-roofs':['lip',roof], 'dragon-gate':['tea',gate],
};
const film='.vite/films/'+now.file.split('/').pop()!;
test.runIf(existsSync(film))('the received work has an open approach and a view over the hands on the joined floor',async()=>{
  cards(()=>true);
  const file=JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(file);
  const {geo,land}=builtCity(file,places as never);
  const fixed=[...hollows(geo.solids),...await edgesOf(now.city),...await bodiesOf('city')];
  const cases=Object.entries(grounds).map(([district,[spot,ground]])=>{
    const anchor=CARDS.find(c=>c.id===district)!.spots[spot]!;
    return {district,anchor,at:besideMark(anchor),ground};
  });
  const verts:number[]=[], idx:number[]=[];
  land.mesh(t=>{
    if(t.some(([x,,z])=>cases.some(({at})=>Math.abs(x!-at.x)<22 && Math.abs(z!-at.z)<22)))
      for(const corner of t){idx.push(idx.length);verts.push(...corner);}
  });
  const faults:string[]=[];
  for(const {district,at,ground} of cases) {
    const near=(q:BoxCol)=>!q.hollow && Math.abs(q.y-at.y)<q.hy+13 && Math.hypot(q.x-at.x,q.z-at.z)<Math.hypot(q.hx,q.hz)+19;
    const other=district==='porters-row'?'rope-street':district==='rope-street'?'porters-row':undefined;
    const crossing=other ? [...grounds[other]![1](),...await bodiesOf(other),...await bodiesOf('west-market'),
      ...market().map(({yaw,...q})=>({...q,rot:{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}}))] : [];
    const {phys}=await rig([...fixed.filter(near), ...ground().filter(near),...await bodiesOf(district),...crossing.filter(near)]);
    if(idx.length) phys.addStatic([],{verts,idx});phys.step();phys.refreshQueries();
    const seen=(p:Vec,raise:number)=>{
      const x=at.x-p.x,y=at.y+raise-p.y-1.59,z=at.z-p.z,d=Math.hypot(x,y,z);
      return !phys.cast(p.x,p.y+1.59,p.z,x/d,y/d,z/d,d-.035);
    };
    const directions=new Set<number>(), approaches=new Set<number>(), foreign=new Set<number>(), flight=new Set<number>();
    for(let k=0;k<32;k++){
      const angle=k*Math.PI/16;
      for(const r of [.85,1.2,1.56,4.5,7,9,12,15,17]){
        const x=at.x+r*Math.cos(angle),z=at.z+r*Math.sin(angle);
        const a={x,y:at.y+4,z};
        if(r>=7 && whose(a,null)?.id!==district && seen(a,.6)&&seen(a,.85)) flight.add(k);
        const p=settle(phys,x,at.y,z,1.5);
        if(!p || Math.abs(p.y-at.y)>(r<2 ? .16 : 1.46) || bodyBlocked(phys,x,p.y+.035,z) || !seen(p,.65)||!seen(p,.85)) continue;
        const next=whose(p,null)?.id;
        if(r<2) directions.add(k);
        else {
          approaches.add(k);
          if(next!==district) foreign.add(k);
        }
      }
    }
    if(directions.size<16 || approaches.size<3) faults.push(district+' '+directions.size+' near, '+approaches.size+' approaching');
    if(district!=='porters-row') continue;
    expect(foreign.size).toBeGreaterThanOrEqual(6);
    expect(flight.size).toBeGreaterThanOrEqual(6);
    // Keep the browser route honest, sampling the body width from West Market
    // across the line. Test three sight lines before crossing onto Porters’ Row.
    for(const [k,max] of [[19,9],[20,7],[24,9]] as const){
      const angle=k*Math.PI/16;
      for(let i=0;i<=Math.floor((max-1)*8);i++){
        const r=max-i*.125, x=at.x+r*Math.cos(angle), z=at.z+r*Math.sin(angle);
        const p=settle(phys,x,at.y,z,.48);
        if(!p || Math.abs(p.y-at.y)>.15 || bodyBlocked(phys,x,p.y+.035,z)){
          faults.push('Porters’ Row blocked at '+k+' '+r+' m'); break;
        }
        if(i===0) {
          expect(whose(p,null)?.id).toBe('west-market');
          expect(seen(p,.65) && seen(p,.85)).toBe(true);
        }
      }
    }
  }
  expect(faults).toEqual([]);
},120000);
