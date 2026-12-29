// A marked floor is insufficient. The Night Market dining tables stand on it too.
import { expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { floors as market } from '../../src/districts/night-market/floors';
import { UPPER, solids as hall } from '../../src/districts/dyers-hall/plan';
import { ground as quay } from '../../src/districts/gorge-lift/shapes';
import { EDGE } from '../../src/night/parts';
import { builtCity, type Packed } from '../../src/page/city-file';
import { shapes as stalls } from '../../src/districts/night-market/shapes';
import { shapes as vats } from '../../src/districts/dyers-hall/shapes';
import { shapes as landing } from '../../src/districts/gorge-lift/shapes';
import { hollows } from '../../src/zone/city/bodies';
import { hollowed } from '../../src/zone/city/cuts-now';
import { EVERY, settle } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { nextTurning, quietWay } from '../../src/zone/public/callers';
import { Hands } from '../move/hands';
import { districtSolids } from './market-rooms-walk';

test('the ordinary walker can follow the current marks from the dyer to the sill and walk back', async () => {
  settle(() => true);
  // The great floor's east paving (night/floor.ts) lies on a plain tower slab
  // supplied by the city. Its published floor is checked in public-walk-a-floors.
  const under: Solid = {tone:'floor',x:(10.4+EDGE.east)/2,y:UPPER-.5,z:99.3,hx:(EDGE.east-10.4)/2,hy:.5,hz:5.1};
  await traverse([under,...market(),...hall(),...quay()]);
});

const path = `.vite/films/${now.file.split('/').pop()!}`;
test.skipIf(!existsSync(path))('both district builds on the actual city pass in each direction on keyboard', async () => {
  settle(id=>['m1','m2','m3','m4','m5','m6'].includes(id));
  const packed = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed;
  undress(packed,EVERY);
  const street = hollowed(hollows(builtCity(packed,places as never).geo.solids));
  for (const phone of [false,true]) {
    const all = [...street,...await districtSolids('night-market',stalls,phone),...await districtSolids('dyers-hall',vats,phone),
      ...await districtSolids('gorge-lift',landing,phone)];
    await traverse(all.filter(b=>!b.hollow && Math.abs(b.x-2)<b.hx+40 && Math.abs(b.z-112)<b.hz+20 &&
      Math.abs(b.y-218)<b.hy+12),true);
  }
});

async function traverse(solids: Solid[], digital = false) {
  const spawn = quietWay[0]!.at;
  const city = new Place(await Physics.create(), {solids,spawn,labels:[],anchors:[],updrafts:[]});
  try {
    // Ask from the mark, or standing to either side at arm's length. A player
    // who has already walked round the dyer should be able to join the same turn.
    for (const [dx,dz] of [[0,0],[-1.4,.2],[1.4,.2],[.2,1.4]] as const) {
      const h = new Hands(city,{...spawn,x:spawn.x+dx,z:spawn.z+dz});
      try { follow(h, digital, dx===0 && dz===0); }
      finally { h.remove(); }
    }
  } finally { city.phys.world.free(); }
}

function follow(h: Hands, digital: boolean, back: boolean): void {
  const p = h.hero.pos, visited = new Set<string>();
  function walkTo(index: number) {
    const {at} = quietWay[index]!, dx = at.x-p.x, dz = at.z-p.z;
    const length = Math.max(1.2,Math.hypot(dx,dz));
    const push = (d:number) => digital ? (Math.abs(d)>length*.25 ? Math.sign(d) : 0) : d/length;
    h.stick(push(dx),push(dz));
    h.tick();
    if (p.y<210.8) throw Error('Fell below the vats at '+JSON.stringify(p));
    return Math.hypot(dx,dz);
  }
  let next: number|'away'|'arrived' = 1;
  for (let i=0;i<60*60;i++) {
    if (i%15===0) next = nextTurning(p);
    if (typeof next!=='number') break;
    visited.add(quietWay[next]!.name);
    walkTo(next);
  }
  expect(next,'Last turn '+[...visited].at(-1)+' at '+JSON.stringify(p)).toBe('arrived');
  expect(visited.has('Between the diners')).toBe(true);
  expect(visited.has('Halfway down')).toBe(true);
  expect(visited.has('Past the gold vat')).toBe(true);
  expect(p.y).toBeCloseTo(211,1);
  if (!back) return;
  for (let i=quietWay.length-1;i>=0;i--) {
    let far = Infinity;
    for (let tick=0;tick<5*60 && far>.38;tick++) far = walkTo(i);
    expect(far,'Returning to '+quietWay[i]!.name+' at '+JSON.stringify(p)).toBeLessThanOrEqual(.38);
  }
  expect(p.y).toBeCloseTo(226,1);
}
