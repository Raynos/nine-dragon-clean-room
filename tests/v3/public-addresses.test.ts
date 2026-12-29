// Physical return addresses use the shipped navigation floor, the actual card
// transforms and the save that the player would bring through the title.
import * as THREE from 'three/webgpu';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterEach, expect, test, vi } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, settle, whose } from '../../src/zone/city/district';
import * as city from '../../src/zone/city/now';
import type { Offer, Zone } from '../../src/zone/open';
import receipts from '../../src/zone/open/receipts';
import { report } from '../../src/zone/public/away';
import { landing } from '../../src/zone/public/receiving';
import { causes, eventKey, incidents, type PublicCause } from '../../src/zone/public/sites';
import { distance } from '../../src/zone/public/work';
import { streetLife, type StreetResult } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const ways=new Ways(new Uint8Array(gunzipSync(readFileSync('src/zone/city/ways/'+now.city+'.ways'))).buffer);
const nav=new TileNav();
for(const id of ways.ids) {const tile=ways.tile(id); if(tile) nav.put(id,tile);}
settle(()=>true);
afterEach(()=>{vi.restoreAllMocks();});
const marks=Object.fromEntries(CARDS.flatMap(c=>Object.entries(c.spots).map(([k,m])=>[c.id+'/'+k,m])));
const addresses:Record<string,string>={
  'porters-row':'hall', 'rope-street':'road', 'tower-lift':'head', 'coffin-row':'noodles',
  'first-station':'view', 'gold-street':'camp', 'cloud-gardens':'gate','kite-roofs':'lip','dragon-gate':'tea',
};
const sites=[...causes.map(id=>incidents[id].receives),'rope-street'];
const mark=(district:string)=>marks[district+'/'+addresses[district]]!.at;
function book(id:PublicCause,result:StreetResult,fixed:boolean,freight=false) {
  const shelf=new SaveShelf('after-mission-6'), visit=shelf.visit(), life=streetLife(visit);
  const key=eventKey(id), step=result==='left'?'warning':'joined';
  expect(life.start(key,{occurrence:1,step,who:freight?'freight':undefined})).toBe(true);
  expect(life.finish(key,1,{result})).toBe(true); report(visit,id,result);
  if(fixed) { expect(life.mend(key,1,'repair')).toBe(true); report(visit,id,'won'); }
  visit.keep();
  return shelf.copy();
}
async function arrive(shelf:SaveShelf,start:Vec) {
  const visit=shelf.visit(), life=streetLife(visit), mmo=new Mmo(), scene=new THREE.Scene(), pos={...start};
  const game={scene,extras:new Set(),hero:{pos},marks,camera:new THREE.PerspectiveCamera(),light:{},sound(){}};
  const lines:string[]=[];
  mmo.on(n=>{if(n.type==='say') lines.push(n.text);});
  let hands:readonly Offer[]=[], saved=0;
  const o={place:'city',game,mmo,visit,calm:true,step:62,near:(p:Vec,r:number)=>distance(p,pos)<=r,
    soon(){saved++;visit.keep();},offers(list: readonly Offer[]){hands=list;}};
  const part=(await receipts.begin(o as unknown as Zone))!;
  const move=(where:Vec,dt=.14)=>{Object.assign(pos,where);part.tick?.(dt);scene.updateMatrixWorld();};
  const by=(at:Vec)=>hands.find(h=>distance(h.at,at)<1);
  move(start);
  return {part,move,by,visit,life,scene,game,mmo,lines,spent:()=>saved,hands:()=>hands};
}

for (const district of [...sites,'freight']) test(district+' has five legible states and remembers a visit after the title',async()=>{
  const hall=district==='freight', place=hall?'dragon-gate':district, anchor=mark(place), id=landing(place)!;
  const shapes=new Set<string>(), words=new Set<string>();
  const outcomes=[['won',false],['lost',false],['lost',true],['left',false],['left',true]] as const;
  for(const [result,fixed] of outcomes){
    const save=book(id,result,fixed,hall), a=await arrive(save,anchor);
    const market=id==='last-boat-up' && result==='won';
    const offer=(market?a.hands()[0]:a.by(anchor))!;
    expect(offer).toBeDefined();
    const at=offer.at, point=nav.nearest(at,5)!;
    expect(whose(point,null)?.id).toBe(place);
    expect(distance(point,at)).toBeLessThan(.55);
    expect(Math.abs(point.y-at.y)).toBeLessThan(.09);
    if(market) {
      expect(a.scene.children.flatMap(g=>g.children).filter(g=>g.name.startsWith('boat/'))).toHaveLength(6);
      shapes.add('six hulls');
    } else {
      const frame=a.scene.children.find(g=>distance(g.position,at)<.01)!;
      expect(frame.name).toBe('witness/'+id+'/'+result);
      const box=new THREE.Box3().setFromObject(frame);
      expect(Math.abs(box.min.y-point.y)).toBeLessThan(.06);
      expect(box.max.y-at.y).toBeGreaterThan(.7);
      expect(box.max.y-at.y).toBeLessThan(1.25);
      let faces=0,draws=0,radii=0;
      frame.traverse(obj=>{if (obj instanceof THREE.Mesh) {
        draws++; const verts=obj.geometry.attributes.position;
        faces+=(obj.geometry.index?.count??verts.count)/3;
        for(let i=0;i<verts.count;i++) radii+=verts.getX(i)**2+verts.getY(i)**2+verts.getZ(i)**2;
      }});
      expect(draws).toBe(2);
      expect(faces).toBeGreaterThan(200);
      expect(faces).toBeLessThan(900);
      shapes.add(faces+'/'+radii.toFixed(3));
      const moving=frame.children[1]!, base=moving.quaternion.clone();
      a.move(point,.28);
      expect(moving.quaternion.angleTo(base)).toBeGreaterThan(.001);
    }
    const spent=a.visit.earner.person.coins, key='witness/'+id;
    const original=JSON.stringify(a.life.read(eventKey(id)));
    a.move(point); offer.press();
    expect(a.lines).toHaveLength(1);
    expect(a.life.read(key)).toMatchObject({where:place,result,paid:[]});
    if(fixed) expect(a.life.read(key)?.repaired).toBe('repair');
    expect(a.spent()).toBe(1);
    if(!market) {
      const frame=a.scene.children.find(g=>distance(g.position,at)<.01)!;
      const handle=frame.children[1]!, idle=handle.quaternion.clone();
      a.move(point,.64);
      expect(handle.quaternion.angleTo(idle)).toBeGreaterThan(.07);
    }
    expect(JSON.stringify(a.life.read(eventKey(id)))).toBe(original);
    a.part.end?.();
    expect(a.scene.children).toHaveLength(0);
    expect(a.game.extras.size).toBe(0);
    const b=await arrive(save.copy(),point);
    b.by(at)!.press();
    expect(b.lines).toHaveLength(1);
    expect(b.lines[0]).not.toBe(a.lines[0]);
    expect(b.spent()).toBe(0);
    expect(b.visit.earner.person.coins).toBe(spent);
    words.add(b.lines[0]!);
    b.part.end?.();
  }
  expect(shapes.size).toBe(5);
  expect(words.size).toBe(5);
});


// Approach each stop from above the buildings, then from the far side of
// the label boundary, and keep both directions through the real load radius.
for(const phone of [true,false]) test((phone?'phone':'desktop')+' holds the same gear across streets and retires hands with their floor',async()=>{
  vi.spyOn(city,'onPhone').mockReturnValue(phone);
  const floors=vi.spyOn(city,'stands').mockReturnValue(true);
  const comes=phone?18:28, goes=phone?24:36;
  const sightings:string[]=[];
  for(const place of sites) {
    const anchor=mark(place), id=landing(place)!, location=book(id,'left',false);
    const high=(rise:number)=>({...anchor,y:anchor.y+rise});
    const a=await arrive(location,high(comes+.4));
    expect(a.by(anchor)).toBeUndefined();
    a.move(high(comes-.25));
    const before=a.by(anchor)!, at=before.at;
    const same=()=>a.scene.children.find(g=>distance(g.position,at)<.01);
    const first=same();
    expect(first).toBeDefined();
    for(let i=0;i<12;i++) {
      const angle=i*Math.PI/6;
      const p={x:anchor.x+(comes-1)*Math.cos(angle),y:anchor.y+2,z:anchor.z+(comes-1)*Math.sin(angle)};
      if(whose(p,null)?.id!==place) sightings.push(place);
      a.move(p);
      expect(same()===first).toBe(true);
      expect(a.by(anchor)===before).toBe(true);
      before.press();expect(a.spent()).toBe(0);
    }
    a.move(high(goes-.2)); expect(same()===first).toBe(true);
    a.move(high(goes+.4)); expect(same()).toBeUndefined();
    a.move(at); expect(same()===first).toBe(false);
    before.press(); expect(a.spent()).toBe(0);
    const old=a.by(anchor)!;
    floors.mockReturnValue(false);
    old.press();expect(a.spent()).toBe(0);
    a.move(at,.01); expect(same()).toBeUndefined();
    floors.mockReturnValue(true);
    a.move(at); old.press(); expect(a.spent()).toBe(0);
    a.by(anchor)!.press();expect(a.spent()).toBe(1);
    a.part.end?.();expect(a.scene.children).toHaveLength(0);
  }
  expect(new Set(sightings).size).toBeGreaterThanOrEqual(6);
});

test('the two ends of the cart have separate memories, with a fresh first answer when boards come down', async()=>{
  const shelf=book('on-the-cart','lost',false);
  const port=mark('porters-row'), rope=mark('rope-street');
  const a=await arrive(shelf,port);
  for(const p of [port,rope,port,rope]) { a.move(p);a.by(p)!.press(); }
  expect(a.spent()).toBe(2);
  expect(a.lines[2]).not.toBe(a.lines[3]);
  const old=a.by(rope)!;
  a.life.mend(eventKey('on-the-cart'),1,'boards');
  report(a.visit,'on-the-cart','won'); old.press();expect(a.spent()).toBe(2);
  for(const p of [port,rope,port,rope]) { a.move(p);a.by(p)!.press(); }
  expect(new Set(a.lines.slice(4)).size).toBe(4);
  expect(a.spent()).toBe(4); a.part.end?.();
});

test('an unsigned search leaves its burnt wicks until the next result arrives, even after another warning',async()=>{
  const shelf=book('lamp-line','left',false);
  const at=mark('first-station'), a=await arrive(shelf,at), key=eventKey('lamp-line');
  const old=a.by(at)!;
  expect(a.life.start(key,{occurrence:2,step:'warning',due:4000})).toBe(true);
  a.move(at);
  expect(a.by(at)===old).toBe(true);
  old.press();expect(a.lines[0]).toContain('wicks');
  expect(a.life.finish(key,2,{result:'won'})).toBe(true); report(a.visit,'lamp-line','won');
  old.press(); expect(a.lines).toHaveLength(1);
  a.move(at);a.by(at)!.press();
  expect(a.lines[1]).toContain('paw print');
  expect(a.life.read('witness/lamp-line')).toMatchObject({occurrence:2,result:'won',paid:[]});
  a.part.end?.();
});

test('the cook can arrive after the floor and a departed crew never adds a late body',async()=>{
  const shelf=book('last-boat-up','lost',false), at=mark('coffin-row');
  const a=await arrive(shelf,at), key=eventKey('last-boat-up');
  expect(a.game.extras.size).toBe(0);
  a.life.start(key,{occurrence:2,step:'joined'});
  a.life.finish(key,2,{result:'won'});report(a.visit,'last-boat-up','won');
  a.move(at);
  expect(a.game.extras.size).toBe(1);
  const first=a.hands()[0]!, far={...at,y:at.y+102};
  a.move(far); expect(a.game.extras.size).toBe(0);
  a.move(at); expect(a.game.extras.size).toBe(1);
  const meal=a.hands()[0]!;
  a.move(meal.at);first.press();expect(a.mmo.shop).toBeNull();
  meal.press();expect(a.mmo.shop?.id).toBe('third-boat');
  a.move(far); expect(a.mmo.shop).toBeNull();
  await new Promise(resolve=>setTimeout(resolve,0));
  expect(a.game.extras.size).toBe(0);expect(a.scene.children).toHaveLength(0);
  a.part.end?.();
});


// A late visit can be the only thing in this player's book. It leaves its
// own equipment, never the rescue, crowd or event result of another branch.
for(const [id,place,tool,hint] of [
  ['last-boat-up','coffin-row','register','register'],
  ['payday','cloud-gardens','lining','lining'],
  ['runaway','kite-roofs','spool','pennant'],
  ['runaway','kite-roofs','brake','brake'],
  ['blackout','dragon-gate','fuse','fuse'],
] as const) test('a completed '+tool+' visit changes '+place+' with no invented history',async()=>{
  const service=tool==='brake'||tool==='fuse', choice=service?'service':'late';
  const shelf=service?book(id,'won',false):new SaveShelf('after-mission-6'), at=mark(place), key='visit/'+id;
  const a=await arrive(shelf,at), life=a.life, before=a.by(at);
  expect(!!before).toBe(service);
  life.start(key,{step:'carry',occurrence:1});
  a.move(at); expect(a.by(at)).toBe(before);
  life.finish(key,1,{result:'won',choice,pending:'job'});
  a.move(at); expect(a.by(at)).toBe(before);
  life.pay(key,1,'job',()=>{});
  before?.press(); expect(a.spent()).toBe(0);
  a.move(at);
  const now=a.by(at)!;
  expect(now?.word).toContain(hint);
  expect(a.scene.children).toHaveLength(1);
  const g=a.scene.children[0]!, q=g.children[1]!.quaternion.clone();
  expect(g.name).toBe('witness/visit/'+id+'/'+tool);
  expect(g.children).toHaveLength(2);
  let faces=0;
  g.traverse(part=>{if(part instanceof THREE.Mesh) faces+=(part.geometry.index?.count??part.geometry.attributes.position.count)/3;});
  expect(faces).toBeLessThan(900);
  now.press(); a.move(at,.55);
  expect(g.children[1]!.quaternion.angleTo(q)).toBeGreaterThan(.09);
  expect(a.mmo.shop).toBeNull();
  expect(a.spent()).toBe(1);
  expect(life.read('witness/'+key)).toMatchObject({paid:[],choice:tool,result:'won'});
  expect(life.read('witness/'+id)).toBeUndefined();
  expect(life.read(eventKey(id))?.result).toBe(service?'won':undefined);
  expect(life.read('street-record/'+id)?.result).toBe(service?'won':undefined);
  a.part.end?.();
  const b=await arrive(shelf.copy(),at);
  b.by(at)!.press(); expect(b.lines).toHaveLength(1);
  expect(b.lines[0]).not.toBe(a.lines[0]);expect(b.spent()).toBe(0);
  expect(b.game.extras.size).toBe(0);
  expect(b.life.read(key)?.paid).toEqual(['job']);
  b.part.end?.();
});

