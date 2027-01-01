import { expect, it } from 'vitest';
import { Group, Vector3 } from 'three/webgpu';
import { Broth } from '../../src/zone/shops/broth';
import { Vapour } from '../../src/zone/shops/vapour';

function steaming(){
  const dish=new Group(), broth=new Broth(), steam=new Vapour();
  dish.add(steam.mesh);
  dish.position.set(-11.64,251.01,90.995);
  const p=steam.mesh.geometry.getAttribute('aTea');
  const particles=()=>Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i));
  const end=()=>{ broth.dispose(); steam.mesh.geometry.dispose(); steam.mesh.material.dispose(); };
  return { dish, broth, steam, p, particles, end };
}

it('rises off the actual tilted surface without being pulled along by his hands',()=>{
  const {dish,broth,steam,p,particles,end}=steaming();
  dish.rotation.set(-broth.tip(1,2),-.29,0,'YXZ');
  const surface=dish.localToWorld(new Vector3(0,broth.getAttribute('position').getY(0),0));
  steam.step(0,dish,broth);
  const before=particles(), foot=before.reduce((a,b)=>a.y<b.y?a:b);
  expect(foot.y).toBeCloseTo(surface.y,4);
  expect(foot.distanceTo(surface)).toBeLessThan(.035);
  expect(Math.max(...before.map(v=>v.y))-foot.y).toBeGreaterThan(.113);
  // Begin lowering rapidly. The suspended mist continues upward.
  dish.position.y-=.086;
  dish.position.z+=.041;
  steam.step(.05,dish,broth);
  const after=particles();
  let fresh=0;
  for(let i=0;i<after.length;i++){
    const d=after[i].sub(before[i]);
    if(d.y<0){ fresh++; continue; }
    expect(d.y).toBeGreaterThan(.005);
    expect(d.length()).toBeLessThan(.026);
  }
  expect(fresh).toBeGreaterThan(0);
  expect(fresh).toBeLessThan(4);
  expect(p.count).toBeLessThanOrEqual(32);
  expect(steam.mesh.material.depthWrite).toBe(false);
  expect(steam.mesh.material.transparent).toBe(true);
  end();
});

it('deflects the hot air away from his face when the near lip tips down',()=>{
  const samples=[0,1].map(lift=>{
    const {dish,broth,steam,particles,end}=steaming();
    const angle=broth.tip(lift,2);
    dish.rotation.set(-angle,Math.PI/2,0,'YXZ');
    steam.step(1,dish,broth);
    const free=dish.localToWorld(new Vector3(0,broth.getAttribute('position').getY(0),0));
    const drops=particles();
    const mean=drops.reduce((sum,p)=>sum+p.x-free.x,0)/drops.length;
    end();
    return mean;
  });
  expect(samples[1]-samples[0]).toBeGreaterThan(.012);
});

it('lays down the same trail at 20 and 60 Hz, without bridging a skip',()=>{
  const a=steaming(), b=steaming();
  for(const [how,rate] of [[a,20],[b,60]] as const){
    for (let frame=0;frame<=rate;frame++){
      const t=frame/rate;
      how.dish.position.x=-11.5+.172*t;
      how.dish.position.y=251.01+.422*t;
      how.steam.step(t,how.dish,how.broth);
    }
  }
  const A=a.particles(), B=b.particles();
  expect(Math.max(...A.map((p,i)=>p.distanceTo(B[i])))).toBeLessThan(.0001);
  b.dish.position.x+=4;
  b.steam.step(2.52,b.dish,b.broth);
  const points=b.particles();
  expect(Math.max(...points.map(v=>Math.abs(v.x-b.dish.position.x)))).toBeLessThan(.086);
  expect(points.every(v=>v.y>b.dish.position.y+.047 && v.y<b.dish.position.y+.35)).toBe(true);
  a.end();
  b.end();
});
