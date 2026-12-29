import { expect, test } from 'vitest';
import { backStock } from '../../src/districts/west-market/dressing';
import { sacks } from '../../src/districts/west-market/made';
import { east, spot } from '../../src/districts/west-market/where';
import { Block } from '../../src/look/kit/block';
import { road, stops } from '../../src/zone/neighbourhood/west-market/stops';

test('the same two stacks leave room to reach across both work surfaces',()=>{
  const b=new Block({ground:250}),old=new Block({ground:250});
  backStock(b);
  for(const [s,q,turn] of [[.6,-8.2,85],[7.6,-8.6,-20]]){
    old.at(spot(s,q,.03),east(s)+turn,()=>sacks(old,{wide:2,high:3,seed:Math.round(s*10+200)}));
  }
  const fresh=b.walls.build(),original=old.walls.build();
  const points=fresh.getAttribute('position');
  expect(points.count).toBeGreaterThan(500);
  expect(points.count).toBe(original.getAttribute('position').count);
  const clear=(g:typeof fresh,p:typeof stops.bench)=>{
    const v=g.getAttribute('position');
    let d=Infinity;
    for(let i=0;i<v.count;i++)d=Math.min(d,Math.hypot(p.x-v.getX(i),p.z-v.getZ(i)));
    return d;
  };
  for(const p of [stops.bench,stops.beam,road(.24,-7.99),road(8.15,-9.755),road(7.969,-9.086)]){
    expect(clear(fresh,p)).toBeGreaterThan(1.28);
  }
  expect(clear(original,stops.bench)).toBeLessThan(.48);
  expect(clear(original,road(.24,-7.99))).toBeLessThan(.1);
  fresh.dispose();original.dispose();
});
