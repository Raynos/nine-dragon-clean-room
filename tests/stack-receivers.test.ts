import {expect,it} from 'vitest';
import {SpringCamera} from '../src/actors/camera';
import {RECEIVERS} from '../src/chapter/receiver';
import {radioStand} from '../src/places/stack/receivers';
import {M} from '../src/metrics';
import {walk} from './chapter/walk';

it('walks to every tuning dial, stops at the table, tunes the radio and backs away',async()=>{
  for(const r of RECEIVERS) {
    const {game,hero,hand,tick,look,nav}=await walk('tuning-'+r.district);
    for(const flag of ['bounty','market-open','steps-open','ward-open','vein-open'])game.log.raise(flag);
    game.connections!.sync(game.log.save.flags);
    const p=radioStand(r.district),dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
    const approach={x:r.at.x+dx*1.4,y:r.at.y,z:r.at.z+dz*1.4};
    expect(nav.path(approach,r.at),r.title).toHaveLength(1);
    hero.teleport({...approach,y:approach.y+.095});
    look.yaw=p.yaw;
    tick(12);
    hand.move.y=.63;tick(55);
    hand.move.y=0;tick(8);
    const distance=()=>Math.hypot(hero.pos.x-p.x,hero.pos.z-p.z);
    const label=r.district+JSON.stringify({pos:hero.pos,p,prompt:game.prompt?.text});
    expect(hero.grounded,label).toBe(true);
    expect(distance(),label).toBeGreaterThan(.57);
    expect(distance(),label).toBeLessThan(.85);
    expect(game.prompt?.text,label).toMatch(/^Tune the/);
    hand.tap('interact');tick();
    const signals=game.chapter!.signals;
    expect(signals.pending?.district,label).toBe(r.district);
    signals.tune(r.frequency);
    expect(signals.lock(),label).toBe(true);
    hand.move.y=-.82;tick(33);
    expect(distance(),r.title).toBeGreaterThan(1.35);
  }
},20000);

it('keeps the camera out of the set and the handles at all six stops',async()=>{
  const {phys}=await walk('lens');
  for(const r of RECEIVERS) {
    const p=radioStand(r.district);
    for(const aspect of [1320/780,844/390,402/874]) {
      for(const pitch of [0,7,13]) {
        const cam=new SpringCamera(phys);
        cam.yaw=p.yaw+Math.PI;
        cam.pitch=pitch*Math.PI/180;
        const feet={x:r.at.x+2.55*Math.sin(p.yaw),y:p.y+.03,z:r.at.z+2.55*Math.cos(p.yaw)};
        for(let i=0;i<6;i++)cam.update(.17,feet,aspect);
        const label=r.title+JSON.stringify({pitch,aspect,eye:cam.eye});
        const x=cam.eye.x-p.x,z=cam.eye.z-p.z;
        const u=x*Math.cos(p.yaw)-z*Math.sin(p.yaw),v=x*Math.sin(p.yaw)+z*Math.cos(p.yaw);
        expect(Math.abs(u)>.66||Math.abs(v)>.4||cam.eye.y>p.y+1.81,label).toBe(true);
        expect(cam.heroShown,label).toBe(true);
      }
    }
  }
});

it('looks at the platform diagram past the set and the herbalists’ set past the hanging goods',async()=>{
  const {phys}=await walk('sets');
  for(const [x,y,z,yaw,pitch,maxX,maxZ] of [
    [21.45,261.03,12.71,161,7,19.835,9.818],
    [-19,240.03,111.6,178,2,-19.237,108.027],
  ])for(const aspect of [1320/780,844/390,402/874]) {
    const cam=new SpringCamera(phys);
    cam.yaw=-yaw*Math.PI/180;
    cam.pitch=pitch*Math.PI/180;
    for(let i=0;i<6;i++)cam.update(.17,{x,y,z},aspect);
    // A portrait camera can pass to the side of the cabinet, whereas
    // the wider view stops on its long edge. Require a clear near plane.
    const gap=Math.hypot(Math.max(0,cam.eye.x-maxX),Math.max(0,cam.eye.z-maxZ));
    expect(gap,JSON.stringify({x,aspect,eye:cam.eye})).toBeGreaterThan(M.lensRadius-.002);
    expect(cam.heroShown).toBe(true);
  }
});
