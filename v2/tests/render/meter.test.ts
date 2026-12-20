import { expect, it } from 'vitest';
import { ExposureClock, response } from '../../src/look/meter';

function adapted(fps:number, brighter:boolean, seconds:number):number {
  let stop = 0;
  for (let i=0; i<Math.round(fps*seconds); i++) stop += (1-stop)*response(1/fps,brighter);
  return stop;
}

it('takes the same real time to adjust on a phone or desktop',()=>{
  for (const enteringDay of [true,false]) {
    for(const fps of [15, 30, 60, 120]) {
      expect(adapted(fps,enteringDay,.2)).toBeCloseTo(adapted(90,enteringDay,.2),10);
    }
  }
});
it('counts skipped refreshes when a phone draws 30 times on a 60 or 120 Hz display',()=>{
  for (const hz of [60,120]) for (const brighter of [false,true]) {
    const clock = new ExposureClock();
    let stop = 0;
    clock.read(19,1/hz);
    for (let frame=1;frame<=6;frame++) {
      const dt = clock.read(19 + frame/30,1/hz);
      stop += (1-stop)*response(dt,brighter);
    }
    expect(stop).toBeCloseTo(adapted(hz,brighter,.2),10);
    expect(clock.read(19.2,1/hz)).toBe(0);
    expect(clock.read(0,1/hz)).toBe(1/hz);
  }
});
it('opens gradually in the tunnels and closes quicker on the roof',()=>{
  const roof = adapted(60,true,.2);
  const tunnel = adapted(60,false,.2);
  expect(roof).toBeGreaterThan(.75);
  expect(roof).toBeLessThan(.9);
  expect(tunnel).toBeGreaterThan(.5);
  expect(tunnel).toBeLessThan(.7);
  expect(adapted(60,false,1)).toBeGreaterThan(.98);
});
it('neither overshoots after a backgrounded tab nor runs backwards',()=>{
  for(const enteringDay of [true,false]) {
    expect(response(-1,enteringDay)).toBe(0);
    expect(response(0,enteringDay)).toBe(0);
    expect(response(300,enteringDay)).toBe(response(.1,enteringDay));
    expect(response(.1,enteringDay)).toBeLessThan(1);
  }
});
