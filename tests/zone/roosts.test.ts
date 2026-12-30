import { expect, it } from 'vitest';
import { Loft, type Roost } from '../../src/zone/roosts/flight';

const site: Roost = {
  name:'well', at:{x:-9.01,y:251.2,z:112}, yaw:Math.PI/2, depth:7.1,
  feet:[0,-4.1,-3.25,-2.41,-1.29,.93,1.87,2.68,3.75,4.62],
};
const still = {at:{x:-10.38,y:251.2,z:112},speed:0,alarm:0};
const walk = {...still,speed:5.8};

it('sends a wave down the rail on a hard approach, then each pigeon brakes back to its own feet', () => {
  const flock = new Loft(site), lead = flock.birds[0]!;
  for(let n=0;n<70;n++) flock.tick(1/60,still);
  expect(flock.birds.every(b=>b.state==='rest')).toBe(true);
  expect(flock.tick(1/60,walk)).toEqual(lead.foot);
  let top = 0, maxOut = 0, minGap = Infinity, flares = false, echoes = 0;
  for(let n=0;n<360;n++) {
    if (flock.tick(1/60,still)) echoes++;
    if (n===14) {
      expect(lead.state).toBe('out');
      expect(flock.birds[1]!.at).toEqual(flock.birds[1]!.foot);
    }
    for(let i=0;i<flock.birds.length;i++) {
      const {at} = flock.birds[i]!;
      top = Math.max(top,at.y);
      maxOut = Math.max(maxOut,at.x-site.at.x);
      for(const b of flock.birds.slice(i+1)) minGap = Math.min(minGap,Math.hypot(at.x-b.at.x,at.y-b.at.y,at.z-b.at.z));
    }
    if (lead.state==='out' && lead.fan>.78 && lead.tuck<.3) flares = true;
  }
  expect(top).toBeGreaterThan(253);
  expect(maxOut).toBeGreaterThan(5);
  expect(maxOut).toBeLessThan(site.depth);
  expect(echoes).toBe(0);
  expect(minGap).toBeGreaterThan(.21);
  expect(flares).toBe(true);
  for(const b of flock.birds) {
    expect(b.at).toEqual(b.foot);
    expect(b.spread).toBe(0);
    expect(b.state).toBe('rest');
  }
});

it('one numbered pigeon hops to a moving grip, folds, then leaves the hand without snapping', () => {
  const flock = new Loft(site), lead = flock.birds[0]!;
  const hand = {x:-10.04,y:251.36,z:112.15};
  expect(flock.birds[1]!.invite()).toBe(false);
  expect(lead.invite()).toBe(true);
  expect(lead.invite()).toBe(false);
  let top = 0;
  for(let n=0;n<100;n++) {
    flock.tick(1/60,still,hand);
    top = Math.max(top,lead.at.y);
  }
  expect(lead.at).toEqual(hand);
  expect(top).toBeGreaterThan(hand.y+.1);
  expect(lead.spread).toBe(0);
  hand.z += .017;
  flock.tick(1/60,still,hand);
  expect(lead.at).toEqual(hand);
  flock.tick(1/60,still);
  expect(lead.state).toBe('back');
  expect(lead.at).toEqual(hand);
  for(let n=0;n<86;n++) flock.tick(1/60,still);
  expect(lead.at).toEqual(lead.foot);
  expect(lead.state).toBe('rest');
});

it('hears a disturbance through a stall, but lets a still courier wait beside the rail', () => {
  const flock = new Loft(site);
  const at = {...site.at,x:site.at.x-.49};
  expect(flock.tick(1/60,{at,alarm:0,speed:4,visible:()=>false})).toBeUndefined();
  expect(flock.tick(1/60,{at,alarm:0,speed:0})).toBeUndefined();
  expect(flock.tick(1/60,{at,alarm:3,speed:0,visible:()=>false})).toEqual(site.at);
  for(let i=0;i<400;i++) expect(flock.tick(1/60,{at,alarm:0,speed:0})).toBeUndefined();
  expect(flock.birds[0]!.invite()).toBe(true);
  for(let i=0;i<60;i++) flock.tick(1/60,{at,speed:0,alarm:0},at);
  expect(flock.birds[0]!.aboard).toBe(false);
  for(let i=0;i<22;i++) flock.tick(1/60,{at,speed:0,alarm:0},at);
  expect(flock.birds[0]!.aboard).toBe(true);
  flock.tick(1/60,{at,speed:0,alarm:0});
  expect(flock.birds[0]!.aboard).toBe(false);
});

it('respects elevation and the radius of a shock at rest', () => {
  const flock = new Loft(site);
  expect(flock.tick(1/60,{...walk,at:{...still.at,y:260}})).toBeUndefined();
  expect(flock.tick(1/60,{...still,alarm:6})).toEqual(flock.birds[0]!.foot);
  expect(flock.birds[0]!.invite()).toBe(false);
});

it('studies the visitor with both eyes while both claws stay planted',()=>{
  const bird=new Loft(site).birds[0]!;
  const hand={x:site.at.x-.41,y:site.at.y+.15,z:site.at.z};
  const air={at:{...hand,x:hand.x-.49},speed:0,alarm:0};
  bird.invite();
  for(let i=0;i<92;i++) bird.tick(1/60,air,hand);
  let left=0,right=0,dip=0;
  for(let i=0;i<252;i++) {
    bird.tick(1/60,air,hand);
    if(bird.gaze<-.46) left++;
    if(bird.gaze>.46) right++;
    if(bird.peck>.06) dip++;
    expect(bird.at).toEqual(hand);
    expect(bird.tuck).toBe(0);
    expect(bird.spread).toBe(0);
  }
  expect(Math.min(left,right)).toBeGreaterThan(70);
  expect(dip).toBeGreaterThan(15);
});
