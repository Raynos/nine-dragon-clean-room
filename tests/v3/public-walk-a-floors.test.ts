import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { M } from '../../src/metrics';
import { DINERS, TABLES } from '../../src/night/life';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { settle, whose } from '../../src/zone/city/district';
import { stops } from '../../src/zone/public/shifts';
import { nextTurning, quietWay } from '../../src/zone/public/callers';
import { distance } from '../../src/zone/public/work';

const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8'));
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync('src/zone/city/ways/'+city+'.ways'))).buffer);
const nav = new TileNav();
for (const id of ways.ids) { const tile = ways.tile(id); if (tile) nav.put(id, tile); }
settle(() => true);
test('every returning piece in Walk A can be reached in its own district on the published city floor', () => {
  const faults: string[] = [];
  for (const [name, { at, stand, district }] of Object.entries(stops)) {
    const p = nav.nearest(at, 5), owner = p && whose(p, null)?.id;
    if (!p || distance(p, at) > .65 || Math.abs(p.y-at.y) > .14 || distance(p,stand.at) > 1.58 || owner !== district)
      faults.push(name + ' in ' + owner + ' ' + JSON.stringify(p) + ' for ' + JSON.stringify(at));
  }
  expect(faults).toEqual([]);
});

test('all four trolley wheels stand on one level before the first ward stair', () => {
  const { at, facing } = stops.ward.stand;
  for (const x of [-.318,.318]) for (const z of [-.144,.144]) {
    const wheel = { x: at.x+x*Math.cos(facing)+z*Math.sin(facing), y: at.y, z:at.z-x*Math.sin(facing)+z*Math.cos(facing) };
    const p = nav.nearest(wheel,.7);
    expect(p, JSON.stringify(wheel)).toBeTruthy();
    expect(Math.abs(p!.y-at.y),JSON.stringify(p)).toBeLessThan(.11);
  }
});

const walk = quietWay.map(stop => stop.at);
// The nav floor under a removable table can pass a route search. Keep the
// controller plus skin clear of the actual tops, every stool and seated people.
function diningGap(p: {x:number;y:number;z:number}): void {
  if (p.y<225.9 || p.x>30) return;
  const rad = M.bodyRadius+M.bodySkin;
  for (const [x,z,y] of TABLES) {
    if (y || Math.hypot(x-p.x,z-p.z)>2) continue;
    const dx = Math.abs(p.x-x), dz = Math.abs(p.z-z);
    if (dx<.42+rad && dz<.42+rad) throw Error('Dining table at '+[x,z]+' blocks '+JSON.stringify(p));
    for (let k=0;k<4;k++) {
      const a = k*Math.PI/2+x;
      const d = Math.hypot(x+.92*Math.cos(a)-p.x,z+.92*Math.sin(a)-p.z);
      if (d<rad+.19) throw Error('Stool at '+[x,z,k]+' blocks '+JSON.stringify(p));
    }
  }
  for (const {x,z,y} of DINERS) if (!y && Math.hypot(x-p.x,z-p.z)<rad+.28)
    throw Error('Seated diner at '+[x,z]+' too close to '+JSON.stringify(p));
}
test('taking each turn as soon as the name changes misses no stair or floor', () => {
  const p = { ...walk[0]! };
  let stair = false;
  for (let step=0; step<700; step++) {
    const next = nextTurning(p);
    if (next === 'arrived') {
      expect(stair).toBe(true);
      expect(distance(p,walk.at(-1)!)).toBeLessThanOrEqual(1.8);
      return;
    }
    if (next === 'away') throw Error('Left the route at '+JSON.stringify(p));
    // Movement input is horizontal. Every quarter metre the walking floor supplies the rise.
    const to = walk[next]!, d = Math.hypot(to.x-p.x,to.z-p.z);
    p.x += .25*(to.x-p.x)/d; p.z += .25*(to.z-p.z)/d;
    diningGap(p);
    const q = nav.nearest(p,.8);
    if (!q || distance(p,q)>.64 || Math.abs(p.y-q.y)>.36)
      throw Error('Towards '+quietWay[next]?.name+' at '+JSON.stringify(p)+' misses floor '+JSON.stringify(q));
    p.y = q.y;
    if (p.y<219 && p.y>218) stair = true;
  }
  throw Error('The directions never reached the lift');
});
test('the private pair gives a two-way walking route down the hanging stair to the western lift', () => {
  const slips: string[] = [];
  for (let i=1; i<walk.length; i++) {
    const a = walk[i-1]!, b = walk[i]!;
    expect(distance(a,b)).toBeLessThan(9);
    if (!nav.path(a,b,6000,true) || !nav.path(b,a,6000,true)) slips.push('impassable '+i);
    const n = Math.ceil(distance(a,b)*4);
    let missed=0;
    for (let t=0; t<=n; t++) {
      const p = {x:a.x+(b.x-a.x)*t/n,y:a.y+(b.y-a.y)*t/n,z:a.z+(b.z-a.z)*t/n};
      diningGap(p);
      const q = nav.nearest(p,1);
      if (!q || distance(p,q)>.62 || Math.abs(p.y-q.y)>.32) {
        if (missed++<3) slips.push(i+' '+JSON.stringify(p)+' -> '+JSON.stringify(q));
      }
    }
  }
  expect(slips).toEqual([]);
});
