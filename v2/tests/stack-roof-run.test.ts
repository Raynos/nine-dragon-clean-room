import { expect, it } from 'vitest';
import { SpringCamera } from '../src/actors/camera';
import { TRESTLE } from '../src/places/stack/trestle';
import { rig } from './bot';
import { towerCrossing } from '../src/cityscape/tower-crossing';
import { roofRun } from '../src/cityscape/roof-run';
import { StackCity } from '../src/ground/stack';
import { Geo } from '../src/look/geo';
import type { Look } from '../src/look';

function look(phone:boolean) {
  return {tier:{name:phone?'phone':'desktop'},lamp(){}} as unknown as Look;
}

function clear(g:Geo, name:string, x0:number,x1:number, y0:number,y1:number, z0:number,z1:number, rise?:(x:number,z:number)=>number) {
  const {idx,pos:p}=g;
  for (let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
    if (Math.max(p[a],p[b],p[c])<x0 || Math.min(p[a],p[b],p[c])>x1 ||
        (!rise && (Math.max(p[a+1],p[b+1],p[c+1])<y0 || Math.min(p[a+1],p[b+1],p[c+1])>y1)) ||
        Math.max(p[a+2],p[b+2],p[c+2])<z0 || Math.min(p[a+2],p[b+2],p[c+2])>z1) continue;
    // Clip the triangle to the floor's footprint before projecting onto
    // the slope. A pipe spanning the entire stair can have one end over
    // a landing, while its lower end is a full storey below that landing.
    let poly=[a,b,c].map(j=>p.slice(j,j+3));
    for(const [axis,start,end] of [[0,x0,x1],[2,z0,z1]]) {
      for(const d of [1,-1]) {
        const plane=d===1?start:end;
        const next:number[][]=[];
        for(let j=0;j<poly.length;j++) {
          const u=poly[j],v=poly[(j+1)%poly.length];
          const l=(u[axis]-plane)*d, r=(v[axis]-plane)*d;
          if(l>=0)next.push(u);
          if(l*r<0)next.push(u.map((q,k)=>q+(v[k]-q)*l/(l-r)));
        }
        poly=next;
      }
    }
    if (!poly.length)continue;
    const gaps=poly.map(([x,y,z])=>y-(rise?.(x,z)??0));
    if(Math.min(...gaps)>y1 || Math.max(...gaps)<y0)continue;
    throw new Error(`${name} blocked near (${poly[0].join(',')})`);
  }
}

it('fits the service backs to the roof walk, leaving a reveal around the changing public broadcast', () => {
  const {parts,walls} = new StackCity().builds.get('dragon-gate-square')!;
  for(const phone of [true,false]) {
    const g=new Geo();
    roofRun(g,look(phone),{parts,walls});
    expect(g.pos.every(Number.isFinite)).toBe(true);
    expect(g.triangleCount).toBeGreaterThan(2000);
    clear(g,'escape path',-72,-8,261.9,268,-62,-54);
    clear(g,'ascent to the loft',-72,-68,261.9,268,-54,-38);
    clear(g,'pigeon walk',-72,-60,264,269.5,-38,-28);
    clear(g,'Shan’s third sash',-74,-71.16,267.4,274.03,-37.1,-34.29);
    clear(g,'television',-21.32,-16.68,264.01,266.86,-48,-45.75);
  }
});

it('supports the two stacked crossings without cutting through the platform, stairs or ticket hall', () => {
  for(const phone of [true,false]) {
    const g = new Geo();
    towerCrossing(g,look(phone));
    expect(g.pos.every(Number.isFinite)).toBe(true);
    clear(g,'Train Street',8,18,250,258,-10,19);
    clear(g,'Train Street stair',8,18,250,258,19,30,(_,z)=>(z-19)*5/11);
    clear(g,'Train Street upper landing',8,18,255,263,30,34);
    clear(g,'ticket counter',18,22,255,259,26,34);
    clear(g,'Car Shed',18,22,243,254,1,14);
    clear(g,'train',-2,36,259,266,3,6.93);
    clear(g,'platform',18,60,261,266,7,16.8);
    clear(g,'covered bridge',-38,18,264,274,29,33);
    clear(g,'concourse stair',18,34,264,269,29,33,x=>-(x-18)*9/16);
    clear(g,'food deck',-20,-10,248,256,8,62);
    clear(g,'underpass',5,8,240,244,28,62);
  }
});

it('keeps the lens on the stair side of all four new piers',async()=>{
  const {solids,veils}=new StackCity().geo;
  const near=(p:{x:number,z:number})=>p.x>0&&p.x<22&&p.z>=14&&p.z<=40;
  const place=await rig(solids.filter(near),{veils:veils?.filter(near)});
  for(const z of [...TRESTLE.homes,...TRESTLE.bridge]) {
    const pos={x:9.25,y:250.03+Math.min(5,(z-19)*5/11),z};
    for(const yaw of [85,90,95])for(const pitch of [0,14])for(const aspect of [1320/780,844/390,402/874]) {
      const cam=new SpringCamera(place.phys);
      cam.yaw=-yaw*Math.PI/180;cam.pitch=pitch*Math.PI/180;
      for(let i=0;i<6;i++)cam.update(.17,pos,aspect);
      const label=JSON.stringify({yaw,pitch,aspect,z,eye:cam.eye});
      expect(cam.eye.x,label).toBeGreaterThan(TRESTLE.x+.86);
      expect(cam.heroShown,label).toBe(true);
    }
  }
});
