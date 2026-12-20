import { expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { BROADCASTS } from '../../src/chapter/ending-scenes';
import { Physics } from '../../src/core/physics';
import { CARRIAGE } from '../../src/course/cars';
import { Score } from '../../src/scene/score';

// Work in the moving deck's frame. The solid volumes above its benches
// protect passenger space, even though only the seat backs are rendered.
it.each([1,2])('keeps all four broadcast endings outside the train and seat solids for take %i',async take=>{
  const phys=await Physics.create();
  try {
    phys.addStatic([...CARRIAGE.boxes,...CARRIAGE.doors,...CARRIAGE.own![2]]);
    phys.refreshQueries();
    const base={x:0,y:0,z:0,yaw:0};
    const problems=new Set<string>();
    for(const data of BROADCASTS) {
      const score=new Score(data,{take:()=>take,length:lengthOf,words:wordsOf});
      for(const aspect of [16/9,844/390,402/874]){
        const live={base,aspect,hero:{pos:base,facing:0,vel:{x:0,y:0,z:0}}};
        for(const shot of score.shots){
          const n=Math.ceil((shot.end-shot.t)*30);
          for(let i=0;i<=n;i++){
            const t=i===n?shot.end-.00001:shot.t+i/30;
            if(phys.holds(.075,score.lens(t,live).eye)){
              problems.add(shot.name+' '+aspect);
              break;
            }
          }
        }
      }
    }
    expect([...problems]).toEqual([]);
  } finally {phys.world.free();}
});
