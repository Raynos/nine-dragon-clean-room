import { expect, it } from 'vitest';
import { BANKS, WASH_BANKS, ROAD_SCREEN, WORKROOMS, broadcastCabinet, noodleGallery, shedVents, stairBank, stationFront, tenancy, workroom } from '../src/cityscape/workrooms';
import { nightDesk } from '../src/cityscape/night-desk';
import { laundryWalk } from '../src/cityscape/laundry-walk';
import { rackRide } from '../src/places/stack/rack';
import { BACKROOMS } from '../src/places/stack/backrooms';
import { StackCity } from '../src/ground/stack';
import { RUNS } from '../src/ground/edges';
import { legs } from '../src/ground/atlas';
import { Geo, S } from '../src/look/geo';
import { SIGNS } from '../src/look/signs';
import type { Look } from '../src/look';
import type { KitChunk } from '../src/look/kit';

const kit = {} as KitChunk;
function look(phone: boolean) {
  return {
    tier: { name: phone ? 'phone' : 'desktop' },
    sign() {}, lamp() {}, atlas: { rect(id: string) {
      if (!SIGNS.some(s => s.id === id)) throw new Error('unknown sign ' + id);
      return { aspect: 1.5 };
    } },
  } as unknown as Look;
}

it('fits each set of windows and shutters to a single closed run above the kerb', () => {
  const attached = new Set();
  for (const {floor, from:a, to:b, open} of RUNS) {
    if (open || a[1] !== b[1]) continue;
    const x = (a[0]+b[0])*.5, y = a[1], z = (a[2]+b[2])*.5;
    const width = Math.hypot(b[0]-a[0],b[2]-a[2])-.08;
    if (width < 2.55) continue;
    const lease=tenancy(x,y,z);
    if(!lease) continue;
    expect(attached.has(lease), floor+' shares a backdrop').toBe(false);
    attached.add(lease);
    const h=Math.min(legs(floor)[0].h-.08,6);
    for (const phone of [true,false]) {
      const g = new Geo();
      workroom(g,look(phone),kit,{x,y,z,width,yaw:0,h},lease,99);
      for(let i=0;i<g.pos.length;i+=3) {
        const a=g.pos[i],b=g.pos[i+1],d=g.pos[i+2];
        if (Math.abs(a) > width/2+.03 || b < 0 || b > h || (b < 2.41 && d > .19))
          throw new Error(`${floor} wall ${lease} exceeded at ${a},${b},${d}`);
      }
    }
  }
  expect(WORKROOMS.filter(r => !attached.has(r))).toEqual([]);
});

it('keeps the noodle stair, clock shop entrance and maintenance cage free of fittings', () => {
  const kitchens=new Geo(), yard=new Geo(), view=look(false);
  noodleGallery(kitchens,view,kit); stationFront(yard,view,kit);
  for(let i=0;i<kitchens.pos.length;i+=3) {
    const x=kitchens.pos[i], y=kitchens.pos[i+1];
    if (x>-18.62 && x< -15.38 && y<258.8) throw new Error('gallery obstructed');
  }
  const shop=BACKROOMS.find(r=>r.id==='minute')!;
  for(let i=0;i<yard.pos.length;i+=3) {
    const x=yard.pos[i], y=yard.pos[i+1], z=yard.pos[i+2];
    if (Math.abs(x-shop.x) < shop.door+.22 && z>shop.z && z<shop.z+1 && y<250+shop.h+3.16)
      throw new Error(`clock repairs entrance obstructed at ${x}, ${y}, ${z}`);
    if (x>56.25 && x<59.75 && z>16.8 && z<35) {
      const top=261-Math.min(6,Math.max(0,z-22)*6/11)+3.89;
      if (y<top) throw new Error(`cage obstructed at ${x}, ${y}, ${z}`);
    }
  }
});

it('mounts the news cabinet behind the glass and well above the entrance', () => {
  const [x,y,z,,w] = ROAD_SCREEN;
  expect(z + w * .5 + .16).toBeLessThan(-24);
  for (const phone of [false, true]) {
    const g = new Geo();
    broadcastCabinet(g, phone);
    const box = g.build().boundingBox!;
    expect(box.min.x).toBeGreaterThan(x);
    expect(box.min.y).toBeGreaterThan(253.9);
    expect(box.min.z).toBeLessThan(z - w * .5);
    expect(box.max.z).toBeGreaterThan(z + w * .5);
    expect(box.max.x).toBeGreaterThan(-51.42);
    expect(box.max.y).toBeGreaterThan(257.05);
    expect(y - w * .3125).toBeGreaterThan(4);
  }
});

it('cuts the grilles to the grade and openings of both crossing stairs', () => {
  for (const bank of [...BANKS,...WASH_BANKS]) {
    const [floor,side,x,y,z,count,w,rise,,outer] = bank;
    const run = RUNS.find(e => e.floor===floor && e.side===side && !e.open && e.from[1]!==e.to[1] &&
      x>=e.from[0] && x<=e.to[0] && z>=e.from[2] && z<=e.to[2]);
    if (!run) throw new Error('missing stair wall ' + bank);
    const [a,lo,b] = run.from, [c,hi,d] = run.to, length = Math.hypot(c-a,d-b);
    const at = Math.hypot(x-a,z-b), rate = (hi-lo)/length;
    expect(y+250).toBeCloseTo(lo + rate*at);
    expect(Math.abs(rise)).toBeCloseTo(Math.abs(rate)*w*count);
    for (const phone of [false,true]) {
      const g = new Geo();
      stairBank(g,bank,phone);
      for(let i=0;i<g.pos.length;i+=3) {
        const u = side==='east'||side==='west'?g.pos[i+2]-b:g.pos[i]-a;
        const depth = (side==='east'?a-g.pos[i]:side==='west'?g.pos[i]-a:side==='south'?b-g.pos[i+2]:g.pos[i+2]-b);
        const h=g.pos[i+1]-lo-rate*u;
        if (u<-.02 || u>length+.02 || h<0 || (h<2.4 && depth>.19) || (outer && depth>-.184))
          throw new Error(`stair grille ${floor} ${side} at ${u}, ${h}, ${depth}`);
      }
    }
  }
});

it('leaves a headway under the wash-house beams and a clear line for the rack and ladder', () => {
  const {corners}=rackRide();
  for(const phone of [true,false]) {
    const g=new Geo();
    laundryWalk(g,look(phone));
    for(let i=0;i<g.pos.length;i+=3) {
      const x=g.pos[i],y=g.pos[i+1],z=g.pos[i+2];
      if(x>-105 && x< -92) {
        for(const [mid,d] of [[-51,-1],[-44,1]]) {
          const h=257+(x+105)*7/13*d;
          if(Math.abs(z-mid)<1.675 && y>h && y<h+2.99)throw new Error(`under a beam at ${x},${y},${z}`);
        }
      }
      if (x< -88.5 || x> -74)continue;
      if (Math.abs(x+83)<.603 && z<=-38.121 && z>=-39.46 && y<266)
        throw new Error(`on the folding ladder at ${x},${y},${z}`);
      for(let j=1;j<corners.length;j++) {
        const a=corners[j-1],b=corners[j];
        const t=Math.min(1,Math.max(0,(y-a.y)/(b.y-a.y)));
        if(y>=a.y-.24 && y<=b.y+2.2 && Math.abs(x-a.x-(b.x-a.x)*t)<1.6 && Math.abs(z-a.z-(b.z-a.z)*t)<1.8)
          throw new Error(`in the path of the rack at ${x},${y},${z}`);
      }
    }
  }
});

it('follows the grade below the Car Shed landing and keeps the locker back flush', () => {
  const { parts }=new StackCity().builds.get('through-tower-station')!;
  const wall=parts.find(p=>p.shade==='metal' && !p.soft && Math.abs(p.x-22)<.2 && p.z===7 && p.hz===3)!;
  const skin=wall.x-wall.hx;
  const g=new Geo();
  shedVents(g);
  for(let i=0;i<g.pos.length;i+=3) {
    const x=g.pos[i], y=g.pos[i+1], z=g.pos[i+2];
    if(x<skin-.08 || x>skin || z<4 || z>9 || y<243+(z-1)*7/13+.69 || y>wall.y+wall.hy)
      throw new Error(`Car Shed grille outside the wall at ${x}, ${y}, ${z}`);
  }
});

it('shows all four station names in order along the western platform wall', () => {
  const labels:string[]=[];
  const view={...look(false),sign(_chunk:KitChunk,id:string){labels.push(id)}} as unknown as Look;
  const lease=tenancy(24,261,16.695)!;
  workroom(new Geo(),view,kit,{x:24,y:261,z:16.695,yaw:Math.PI,width:11.92,h:4.92},lease,882);
  expect(labels).toEqual(['station','square','west-market','steps-stop']);
});

it('keeps the corners of the drawn corrugated awnings inside the camera stops',()=>{
  // Read the top faces back from the meshes. This catches the wrong
  // shoulder, swapped axes and a deep lip even when rendering is off.
  const blocks=new StackCity().geo.veils!.filter(b=>b.fixed && !b.rot);
  const byArea:Record<string,number>={}, uncovered:string[]=[];
  const normal={west:[1,0],east:[-1,0],north:[0,1],south:[0,-1]};
  for(const {floor,side,from:a,to:b,open} of RUNS){
    if(open || a[1]!==b[1])continue;
    const [nx,nz]=normal[side],x=(a[0]+b[0])/2+nx*.022,y=a[1],z=(a[2]+b[2])/2+nz*.022;
    const lease=tenancy(x,y,z), width=Math.hypot(b[0]-a[0],b[2]-a[2])-.08;
    if(!lease || width<2.55)continue;
    const block=legs(floor)[0], h=Math.min(block.h-.08,6);
    const g=new Geo();
    workroom(g,look(false),kit,{x,y,z,width,yaw:0,h},lease,99);
    for(let i=0;i<g.vertexCount;i++){
      const j=i*3;
      if(g.col[4*i+3]!==S.corrugated || g.nor[j+1]<.96 || g.nor[j+1]>.97) continue;
      const u=g.pos[j],d=g.pos[j+2],px=x+nz*u+nx*d,py=y+g.pos[j+1],pz=z-nx*u+nz*d;
      byArea[block.district]=(byArea[block.district]??0)+.25;
      if(!blocks.some(s=>Math.abs(s.x-px)<=s.hx && Math.abs(s.y-py)<=s.hy && Math.abs(s.z-pz)<=s.hz))
        uncovered.push([floor,side,px,py,pz].join('/'));
    }
  }
  expect(byArea).toEqual({square:9,station:30,steps:16,market:4,ward:14,vein:6});
  expect(uncovered.length,JSON.stringify(uncovered.slice(0,3))).toBe(0);
});

it('keeps the Ward inn keys, mail and counter inside the kerb on both tiers', () => {
  expect(tenancy(6,220,-44)?.[3]).toBe('night-desk');
  const width = 5.229;
  for (const phone of [false,true]) {
    const g = new Geo();
    nightDesk(g, width, phone);
    let labels = 0, fobs = 0;
    for (let i = 0; i < g.vertexCount; i++) {
      const x = g.pos[i*3], y = g.pos[i*3+1], z = g.pos[i*3+2], surface = g.col[i*4+3];
      if (!(z >= 0 && z < .19 && Math.abs(x) < width/2+.07 && y >= 0 && y < 3.16))
        throw new Error('Night desk outside the wall pocket at ' + [x,y,z]);
      if (x < -1.5 && surface === S.paper && Math.abs(z-.13) < .0001) labels++;
      if (x > 1.5 && surface === S.lacquer && y > 1.25) fobs++;
    }
    expect(labels).toBe(12*4);
    expect(fobs).toBe(9*4);
    expect(g.triangleCount).toBeLessThanOrEqual(phone ? 600 : 3000);
  }
});
