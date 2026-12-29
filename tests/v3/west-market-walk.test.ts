// The rope flight is the city's own. The rebuilt street alone has no stairs.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import type { BoxCol } from '../../src/core/physics';
import { bodyBlocked, settle } from '../../src/core/safe-ground';
import { shapes as kitchen } from '../../src/districts/kitchen-line/shapes';
import { solidsOf as hall } from '../../src/districts/porters-row/shapes';
import { ground as stairs } from '../../src/districts/rope-street/shapes';
import { ground as roof } from '../../src/districts/the-arches/shapes';
import { solidsOf as market } from '../../src/districts/west-market/shapes';
import { builtCity, type Packed } from '../../src/page/city-file';
import { bodiesOf, hollows } from '../../src/zone/city/bodies';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import { crossing, middle, stair, stops, tea, turns } from '../../src/zone/neighbourhood/west-market/stops';
import { toBell, toBowl, toHouse } from '../../src/zone/neighbourhood/west-market/rounds';
import { helper } from '../../src/zone/neighbourhood/west-market/splice';
import { watching } from '../../src/zone/neighbourhood/west-market/people';
import { along, endOf, partner, pointAt, startOf } from '../../src/zone/neighbourhood/west-market/turns';
import { Carrier } from '../../src/kit/carry';
import { M } from '../../src/metrics';
import { Pad, rig } from '../bot';

const film = '.vite/films/' + now.file.split('/').pop()!;
test.runIf(existsSync(film))('from the top of the scale house to the scrap buyer, each hand has room on the joined floor', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(file);
  const { geo, land } = builtCity(file, places as never);
  const plates = [...market(), ...hall()].map(({ yaw, ...q }) =>
    ({ ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }));
  const fixed = [
    ...hollows(geo.solids), ...await edgesOf(now.city), ...await bodiesOf('city'),
    ...plates, ...stairs(), ...roof(), ...kitchen({phone: true}).ground!.solids,
    ...await bodiesOf('west-market'), ...await bodiesOf('porters-row'),
    ...await bodiesOf('rope-street'), ...await bodiesOf('the-arches'), ...await bodiesOf('kitchen-line'),
  ];
  const points = [...Object.values(stops), ...turns, ...toBowl, ...toHouse, ...toBell,helper];
  const near = (q: BoxCol) => !q.hollow && points.some(p =>
    Math.abs(q.y - p.y) < q.hy + 5 && Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(q.hx, q.hz) + 8);
  const place = await rig(fixed.filter(near)), { phys } = place;
  const verts: number[] = [], idx: number[] = [];
  land.mesh(t => {
    if (t.some(([x,,z]) => points.some(p => Math.abs(x! - p.x) < 8 && Math.abs(z! - p.z) < 8)))
      for (const corner of t) { idx.push(idx.length); verts.push(...corner); }
  });
  if (idx.length) phys.addStatic([], { verts, idx });
  phys.step(); phys.refreshQueries();

  const trouble: string[] = [];
  function check(id: string, { x, y, z }: Vec): void {
    const p = settle(phys, x, y, z, .66);
    // At a nosing the centre ray sees a lower tread than the foot on
    // the higher step. Test the carrier at the actual height he uses.
    if (!p || Math.abs(y - p.y) > .25 || bodyBlocked(phys, x, y, z))
      trouble.push(id + ' ' + [x, y, z, p?.y].map(f => f?.toFixed(2)).join(' '));
  }
  for (const [id, p] of Object.entries(stops)) check(id, p);
  check('rope worker',helper);
  check('Chai waiting',{...stops.towel,x:stops.towel.x+.32,z:stops.towel.z-1.124});
  // A courier who brushes the edge of the rice baskets has to make the
  // reverse trip too. Check both shoulders all the way past the two signs.
  for(let x=stops.hook.x-.48;x<=stops.towel.x+.48;x+=.1) {
    for(const d of [-.65,-.32,0,.32,.65])
      check('freight hall '+d,{x,y:stops.hook.y,z:stops.hook.z+d});
  }
  check('beside the dial',watching);
  for(let i=0;i<=170;i++){
    const z=crossing.north+i*.1;
    for(const d of [-crossing.half,0,crossing.half])
      check('tea '+d,{x:middle(z)+d,y:250.15,z});
  }
  turns.forEach((p, i) => check('rest' + i, p));
  for(const [who,path] of [['pak',toHouse],['chai',toBowl],['bell',toBell]] as const){
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i], n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.138);
      for(let j=0;j<=n;j++) {
        const t=j/n;
        check(who+' '+i+' '+j,{x:a.x+t*(b.x-a.x), y:a.y+t*(b.y-a.y), z:a.z+t*(b.z-a.z)});
      }
    }
  }
  for (let leg = 0; leg < 6; leg++) {
    const begin = startOf(leg), end = endOf(leg);
    for (let s = begin; s <= end; s += .17) {
      const p = pointAt(s);
      check('walk' + leg, p);
      for (const upper of [true, false]) check('fellow' + leg, partner(leg, p, upper));
    }
  }
  // Also play an uninterrupted descent and climb back out, using the same
  // controls, loaded body and collision as an ordinary player.
  let h = new Carrier(place, turns[0], 0);
  const pad = new Pad();
  function tick(): void {
    h.tick(pad, { yaw: 0, pitch: 0 }); phys.step(); pad.now += M.tick;
  }
  function walk(target: Vec): void {
    for (let i = 0; i < 480; i++) {
      const dx = target.x - h.pos.x, dz = target.z - h.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < .25 && Math.abs(target.y - h.pos.y) < .24) return;
      const speed = Math.min(.6, d * .68) / Math.max(.1, d);
      pad.push(dx * speed, -dz * speed);
      tick();
    }
    throw Error('Blocked ' + JSON.stringify({ at:h.pos, target }));
  }
  for (let i = 0; i < 30; i++) tick();
  expect(h.room({ id:'shutter', kilos:18, how:'front' })).toBe(true);
  h.take({ id:'shutter', kilos:18, how:'front' }, true);
  turns.slice(1).forEach(walk);
  h.empty();
  turns.slice(0, -1).reverse().forEach(walk);
  for (const d of [-.5,0,.5]) {
    const here={...stops.hook,z:stops.hook.z+d};
    h=new Carrier(place,{...here},0);
    pad.push(0,0);
    for(let i=0;i<30;i++)tick();
    expect(h.take({id:'rice',kilos:11,how:'front'},true)).toBeTruthy();
    walk({...stops.towel,z:stops.towel.z+d});
    walk(here);
    h.empty();
  }
  // Test the same ground in both directions between Pak and the gate.
  h=new Carrier(place,toHouse[0],0);
  pad.push(0,0);
  for(let i=0;i<30;i++)tick();
  const walkTo=toHouse.slice(1,toHouse.indexOf(stops.gate)+1);
  expect(walkTo).toContain(tea[1]);
  walkTo.forEach(walk);
  [...walkTo].reverse().forEach(walk);
  walk(toHouse[0]);
  pad.push(0,0);
  // Each turn has room for a jump at either hand and for a wait on the
  // blind side. Floor and ceiling come from the same film as Continue.
  for(const p of [...turns,stair(-13.98,3.39,247.09),stair(-10.48,1.21,247.09),
    stair(-1.43,3.37,244.17),stair(-10.63,5.61,241.25),stair(-1.43,3.37,238.33),
    stair(-10.23,5.53,235.41)]){
    check('turn',p);
    h=new Carrier(place,{...p},0);
    for(let i=0;i<20;i++)tick();
    pad.tap('jump');
    let highest=0;
    for(let i=0;i<160;i++){
      tick();
      highest=Math.max(highest,h.pos.y-p.y);
    }
    expect(highest,JSON.stringify(p)).toBeGreaterThan(.59);
    expect(h.grounded).toBe(true);
    expect(Math.abs(h.pos.y-p.y)).toBeLessThan(.16);
  }
  expect(trouble).toEqual([]);
}, 120000);

test('the porter leads or follows around each corner without shortening the load', () => {
  for (let leg = 0; leg < 6; leg++) {
    for (let s = startOf(leg); s <= endOf(leg); s += .081) {
      const p = pointAt(s);
      expect(along(leg, p).s).toBeCloseTo(s, 4);
      for (const upper of [true, false]) {
        const q = partner(leg, p, upper);
        expect(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)).toBeCloseTo(1.48, 0);
        expect(upper ? q.y <= p.y : q.y >= p.y).toBeTruthy();
      }
    }
  }
});
