import { expect, it, vi } from 'vitest';
import { coat, plumage } from '../../src/zone/roosts/down';
import { prepare } from '../../src/zone/roosts/view';
import { roosts } from '../../src/zone/roosts/sites';

it('shares one feather sheet between an unfinished street and a visitor at the feeding table',async()=>{
  const frames:(()=>void)[]=[];
  const next=async()=>{
    for(const fn of frames.splice(0)) fn();
    for(let n=0;n<3;n++) await new Promise<void>(ok=>setImmediate(ok));
  };
  let time=0;
  vi.stubGlobal('document',{documentElement:{dataset:{shown:'yes'}}});
  vi.stubGlobal('requestAnimationFrame',(fn:()=>void)=>frames.push(fn));
  vi.spyOn(performance,'now').mockImplementation(()=>time+=.5);
  try {
    const site=roosts[0]!, street=prepare(site);
    expect(frames).toHaveLength(1);
    await next();
    expect(plumage.is).toBeUndefined();
    // A room can ask for its synchronous material before the street finishes.
    const room=coat(), pixels=plumage.is;
    expect(pixels?.length).toBe(192*192*4);
    for(let i=0;i<12 && frames.length;i++) await next();
    expect((await street).birds.length).toBe(site.feet.length);
    expect(plumage.is).toBe(pixels);
    room.dispose();
    // A second visit uses the shared cuts and needs no more frame turns.
    const returning=prepare(site);
    expect(frames).toHaveLength(0);
    expect((await returning).birds).not.toBe((await street).birds);
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
