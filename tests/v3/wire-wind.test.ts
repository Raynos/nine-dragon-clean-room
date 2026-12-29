import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { blows, gustOf } from '../../src/districts/kite-roofs/air';
import { rimsOf, softsOf, solidsOf } from '../../src/districts/kite-roofs/solid';
import { bodies } from '../../src/districts/kite-roofs/things';
import { HALF, LINE, middle, STREET } from '../../src/districts/kite-roofs/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import jobs from '../../src/zone/parts/jobs';
import { streetLife } from '../../src/zone/street-life';
import { PATCH } from '../../src/zone/supply/ledger';
import { belowRace, inGust, redTail, returnWay, sail } from '../../src/zone/wire/wind';
import { SaveShelf } from './saves/shelf';

it('the forked tail on the safety net marks actual rising air and a flight back to street level', async () => {
  const from = { ...redTail, y:redTail.y+.1 }, lip = gustOf('lip');
  // The city owns the road. Supply the same LINE sections its Kite Roofs flight test uses.
  const road = LINE.slice(1).map(([x,z],i) => {
    const [lastX,lastZ] = LINE[i]!;
    return { tone:'wall' as const, x:(x+lastX)/2, y:STREET-.375, z:(z+lastZ)/2, hx:HALF, hy:.375, hz:Math.abs(lastZ-z)/2 };
  });
  const place = new Place(await Physics.create(), {
    solids:[...road, ...solidsOf(), ...bodies(), ...rimsOf()], anchors:[], updrafts:[], labels:[], spawn:from,
  });
  const remove = blows(place);
  expect(belowRace(from)).toBe(true);
  expect(inGust(from)).toBe(true);
  expect(place.rising(from)?.lift).toBe(lip.lift);
  expect(returnWay(from,false)).toMatch(/stair/);
  const pad = new CodePad(), look = { yaw:0, pitch:0 }, h = new Climber(place,from,0);
  h.umbrella = true; h.catches.add('kite-roofs',softsOf());
  const step = () => { pad.now+=M.tick; h.tick(pad,look); place.phys.step(); };
  place.phys.step(); place.phys.refreshQueries();
  for (let i=0; i<60; i++) step();
  const target = { x:middle(lip.z), z:lip.z };
  let high = false, flying = false;
  for (let t=0; t<18; t+=M.tick) {
    const dx = target.x-h.pos.x, dz = target.z-h.pos.z, d = Math.hypot(dx,dz) || 1;
    // Look at the street before leaving the column. A centred stick lets the gust carry him.
    look.yaw = Math.atan2(-dx,-dz);
    if (!high || d < .45) pad.world(0,0,look); else pad.world(dx/d, dz/d,look);
    if (h.grounded && !flying) pad.press('jump');
    else if (flying) pad.release('jump');
    if (h.st === 'glide') {
      flying = true; pad.release('jump');
      if (high && d < 1.5) pad.press('jump');
    }
    step();
    if (h.pos.y > lip.y1-lip.keeps!) high=true;
    if (high && h.grounded) break;
  }
  expect(flying && high).toBe(true);
  expect(belowRace(h.pos)).toBe(false);
  expect(h.grounded,JSON.stringify(h.pos)).toBe(true);
  expect(h.pos.y).toBeGreaterThan(STREET-.2);
  remove(); expect(place.rising(from)).toBeFalsy();
});

it('cloth still in transit cannot be inspected as a repair, and old work is never presented as a patch', () => {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v);
  expect(sail(v)).toEqual({ patched:false, words:'' });
  const { paid } = v.file.hero.get(jobs);
  paid['sail-yard.thread'] = 1;
  expect(sail(v)).toMatchObject({ patched:false,words:expect.stringMatching(/thread/) });
  paid['wheel-makers.sail'] = 3;
  expect(sail(v)).toMatchObject({ patched:false,words:expect.stringMatching(/trial wheel/) });
  const key = 'supply/delivered/wind', due = v.city.clock.now+30;
  life.start(key,{occurrence:1,step:'sealed',due});
  life.finish(key,1,{result:'won',choice:'awning'});
  expect(sail(v)).toMatchObject({ patched:false,words:expect.stringMatching(/on the way/) });
  v.city.clock.tick(30);
  expect(sail(v)).toMatchObject({ patched:false,words:expect.stringMatching(/shelter/) });
  life.start(key,{occurrence:2,step:'sealed',load:'awning',due:due+5});
  life.finish(key,2,{result:'won',choice:'kite'});
  expect(sail(v).patched).toBe(false);
  v.city.clock.tick(5);
  expect(sail(v)).toMatchObject({ patched:true,words:expect.stringMatching(/dry patch/) });
  life.start(PATCH,{occurrence:1,step:'repair',where:'bridge'});
  expect(sail(v).words).toMatch(/dry patch/);
  life.finish(PATCH,1,{result:'won',choice:'mended'});
  expect(sail(v).words).toMatch(/Five stitches/);
  v.keep(); expect(sail(box.visit())).toEqual(sail(v));
});
