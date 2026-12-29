import * as THREE from 'three/webgpu';
import { afterEach, expect, test, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { settle, whose } from '../../src/zone/city/district';
import * as city from '../../src/zone/city/now';
import type { Offer, Zone } from '../../src/zone/open';
import handovers from '../../src/zone/open/handovers';
import { stops } from '../../src/zone/public/shifts';
import { distance } from '../../src/zone/public/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

settle(() => true);
afterEach(() => { vi.restoreAllMocks(); });
type Site = keyof typeof stops;
// Half-metre scans from the stops, using the previous district's 3 m retention.
// Test the lower side of the Night Market floor separately from the street.
const exits: Record<Site, [string,string,string|null,number,number,number]> = {
  dragon:['dragon-gate/head','eaves','dragon-gate',0,10,0],
  till:['night-market/sleeve','seconds','kitchen-line-arm',0,0,11.5],
  meter:['the-well/window','shared','winding-rooms',-2.5,0,0],
  dyer:['hum-street/fan','bench','dyers-hall',0,-2,0],
  ward:['four-towers/minute','pad',null,16,0,0],
  seam:['engine-row/gaps','edge','tile-post',8.5/Math.SQRT2,0,8.5/Math.SQRT2],
  kite:['engine-row/gaps','pair','kite-roofs',13.5,0,0],
};
const sites = Object.keys(stops) as Site[];
function book(names: Site[]): SaveShelf {
  const box = new SaveShelf('after-mission-6'), visit = box.visit(), life = streetLife(visit);
  visit.city.tick(visit.city.clock.until(12));
  for (const site of names) {
    const [id,choice] = exits[site];
    expect(life.start('tale/'+id,{step:'finish',occurrence:1})).toBe(true);
    expect(life.finish('tale/'+id,1,{result:'won',choice})).toBe(true);
  }
  visit.keep();
  return box.copy();
}

async function load(box: SaveShelf, at: Vec, phone: boolean) {
  const scene = new THREE.Scene(), visit = box.visit(), mmo = new Mmo(), pos = {...at};
  vi.spyOn(city,'onPhone').mockReturnValue(phone);
  const game = {scene,hero:{pos},sound() {}};
  let hands: readonly Offer[] = [], written = 0;
  const o = { place:'city', ground:{id:'city'}, calm:true, busy:true, step:51, played:false, game, mmo, visit,
    near(p: Vec,r: number) { return distance(pos,p)<=r; }, soon() { written++; visit.keep(); },
    offers(v: readonly Offer[]) { hands=v; } };
  const part = await handovers.begin(o as unknown as Zone);
  if (!part) throw Error('No city handovers');
  const move = (to: Vec, dt=.15) => {Object.assign(pos,to); part.tick?.(dt); scene.updateMatrixWorld();};
  move(at);
  return {scene,o,move,visit,hands:()=>hands,written:()=>written,end:()=>part.end?.()};
}

for (const phone of [false,true]) for (const site of sites)
  test((phone?'phone':'desktop')+' keeps the same '+site+' return across districts, flights, retirement and a reload',async()=>{
    const [id,choice,neighbour,dx,dy,dz] = exits[site], {at,district,stand} = stops[site];
    const beside = {x:at.x+dx,y:at.y+dy,z:at.z+dz};
    expect(whose(at,null)?.id).toBe(district);
    expect(whose(beside,district)?.id??null).toBe(neighbour);
    const comes = phone ? 18 : 28, goes = phone ? 24 : 36;
    const up = (height:number) => ({...at,y:at.y+height});
    const save = book([site]), a = await load(save,up(comes+1),phone);
    expect(a.scene.children.length).toBe(0);
    a.move(up(comes-.2));
    const first = a.scene.children[0]!;
    expect(first.name).toBe('return/'+choice);
    expect(first.position.toArray()).toEqual([stand.at.x,stand.at.y,stand.at.z]);
    const old = a.hands()[0];
    for (const p of [beside,at,up(6),up(-3),up(goes-.2),beside]) {
      a.move(p);
      expect(a.scene.children.length).toBe(1);
      expect(a.scene.children[0]===first).toBe(true);
      expect(a.hands()[0]===old).toBe(true);
    }
    old?.press(); expect(a.written()).toBe(0);
    a.move(up(goes+.2));
    expect(a.scene.children.length).toBe(0);
    expect(a.hands()).toEqual([]);
    a.move(at);
    expect(a.scene.children[0]===first).toBe(false);
    old?.press(); expect(a.written()).toBe(0);
    const count = site==='dragon' ? 0 : 1;
    expect(a.hands()).toHaveLength(count);
    a.hands()[0]?.press(); expect(a.written()).toBe(count);
    if (count) expect(streetLife(a.visit).read('witness/tale/'+id+'/'+site)).toMatchObject({where:district,choice,paid:[]});
    a.end(); expect(a.scene.children.length).toBe(0);
    const b = await load(save.copy(),beside,phone);
    expect(b.scene.children.map(g=>g.name)).toEqual(['return/'+choice]);
    b.move(at); b.hands()[0]?.press(); expect(b.written()).toBe(0);
    b.end();
  });

test('no kit or stale hand while the owning floor streams out',async()=>{
  let ready = false;
  vi.spyOn(city,'stands').mockImplementation(id=>ready && id===stops.meter.district);
  const at = stops.meter.at, a = await load(book(['meter']),at,true);
  expect(a.scene.children.length).toBe(0);
  ready=true; a.move(at);
  const held = a.hands()[0]!;
  expect(held.word).toContain('bell');
  ready=false; held.press(); expect(a.written()).toBe(0);
  a.move(at,1/60);
  expect(a.scene.children.length).toBe(0);
  expect(a.hands()).toEqual([]);
  ready=true; a.move(at);
  expect(a.scene.children.length).toBe(1);
  held.press(); expect(a.written()).toBe(0);
  a.end();
});

test('phone and desktop can retain only the market pair together, with no second hand on the fruit seller',async()=>{
  const a = await load(book(sites.filter(s=>s!=='seam')),stops.dragon.at,true);
  for (const [i,first] of sites.entries()) for (const second of sites.slice(i+1)) {
    if (first==='dragon' && second==='dyer') continue;
    expect(distance(stops[first].at,stops[second].at),first+' '+second).toBeGreaterThan(72);
  }
  expect(a.scene.children.map(g=>g.name)).toEqual(['return/eaves','return/bench']);
  expect(a.hands()).toHaveLength(1);
  let draws=0,triangles=0;
  a.scene.traverse(o=>{
    expect(o instanceof THREE.Light).toBe(false);
    if (o instanceof THREE.Mesh) { draws++; triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3; }
  });
  expect(draws).toBeGreaterThan(0);
  expect(triangles).toBeGreaterThan(0);
  // City profile for the market's two simultaneous ordinary deliveries.
  expect(draws).toBeLessThanOrEqual(4);
  expect(triangles).toBeLessThanOrEqual(2120);
  a.end();
});
