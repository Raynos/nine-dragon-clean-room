import {expect,it} from 'vitest';
import {create} from '../../src/hero/hero';
import {HIM} from '../../src/hero/him';
import {idleState} from '../../src/hero/state';
import {Palm} from '../../src/zone/roosts/hand';

it('finishes sheathing the jian before a pigeon lands, then draws once after release',()=>{
  const him=create(HIM.params,HIM.seed,'hero'), offer=new Palm(him), state=idleState();
  state.armed = true;
  const tick=(n:number)=>{
    for(let i=0;i<n;i++) { offer.tick(1/60); him.update(1/60,state); }
    return him.anim.swordInHand;
  };
  expect(tick(32)).toBe(true);
  offer.offer(state.pos,state.facing,true);
  expect(tick(12)).toBe(true);
  expect(tick(11)).toBe(false);
  expect(offer.raised).toBe(false);
  expect(tick(44)).toBe(false);
  expect(offer.raised).toBe(true);
  expect(state.armed).toBe(true);
  offer.release();
  expect(tick(35)).toBe(false);
  expect(tick(16)).toBe(true);
  expect(tick(20)).toBe(true);
  expect(him.idleHand).toBeUndefined();
},12000);

it.each(['hero','heroPhone'] as const)('raises a free palm, yields to work, then releases on %s', tier => {
  const him=create(HIM.params,HIM.seed,tier), offer=new Palm(him), state=idleState();
  state.facing=.70;
  state.pos={x:-10.30,y:250,z:112};
  const tick=(n:number)=>{
    for(let i=0;i<n;i++) { offer.tick(1/60); him.update(1/60,state); }
    return offer.grip.copy(offer.where()).clone();
  };
  const rest=tick(25);
  expect(him.idleHand).toBeUndefined();
  offer.offer(state.pos,state.facing);
  const lifting=tick(11);
  expect(lifting.y).toBeGreaterThan(rest.y);
  expect(offer.raised).toBe(false);
  const raised=tick(39);
  expect(offer.raised).toBe(true);
  expect(raised.y).toBeCloseTo(251.284,1);
  expect(raised.z).toBeGreaterThan(112.25);
  expect(raised.x).toBeGreaterThan(-9.96);
  expect(state.contact).toBeUndefined();
  state.contact={weight:1,left:{x:-9.965,y:250.98,z:112.13}};
  const working=tick(25);
  expect(working.y).toBeLessThan(raised.y-.16);
  state.contact=undefined;
  offer.release();
  const low=tick(54);
  expect(him.idleHand).toBeUndefined();
  expect(low.y).toBeLessThan(raised.y-.14);
},12000);
