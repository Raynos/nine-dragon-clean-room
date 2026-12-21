import { expect, it } from 'vitest';
import { Box3, Ray, Triangle, Vector3 } from 'three/webgpu';
import { Bot, rig } from '../bot';
import { G_WORLD } from '../../src/core/physics';
import { StackCity } from '../../src/ground/stack';
import { SQUARE_Y } from '../../src/ground/atlas';
import { Geo, V3 } from '../../src/look/geo';
import { gateMetal } from '../../src/look/street-returns';
import { loftBeams } from '../../src/look/street-soffit';
import { cage } from '../../src/look/loading-gate';
import { kitchen, kitchenEnds } from '../../src/look/street-kitchen';
import { repairShop } from '../../src/look/signal-shop';
import { handrail } from '../../src/look/street-steel';
import { WASH_SIGN } from '../../src/look/street-fronts';
import { BLUE_TOWEL, COVERED_ROAD, STREET } from '../../src/look/street-plan';

it('closes the west landing across its whole width, from both side drains to the crown', async () => {
  const square = new StackCity().builds.get('dragon-gate-square')!;
  const place = await rig(square.parts.filter(p=>!p.soft),{anchors:square.anchors,updrafts:square.updrafts});
  const gate = COVERED_ROAD.boxes.find(b=>b.kind==='gate')!;
  for(const z of [-32.33,-31.2,-29.8,-28.5,-26.8,-25.6,-24.51]) {
    for(const h of [.24,1.54,2.77,4.75]){
      const r=place.phys.cast(-110.6,SQUARE_Y+h,z,-1,0,0,4,G_WORLD);
      expect(r,JSON.stringify({z,h})).toBeTruthy();
      expect(-110.6-r!.t).toBeCloseTo(gate.x+gate.hx,3);
    }
    const bot=new Bot(place,{x:-109.75,y:SQUARE_Y+.04,z});
    bot.stick(-1,0);
    bot.run(1.2);
    const p=bot.hero.pos;
    expect(p.x).toBeGreaterThan(STREET.start);
    expect(p.x).toBeLessThan(STREET.start+.49);
    expect(p.y).toBeCloseTo(SQUARE_Y,1);
    expect(bot.hero.grounded).toBe(true);
  }
});

function clear(g:Geo,boxes:Box3[]) {
  const at=(i:number)=>new Vector3().fromArray(g.pos,g.idx[i]*3);
  for(let i=0;i<g.idx.length;i+=3){
    const tri=new Triangle(at(i),at(i+1),at(i+2));
    if(boxes.some(b=>b.intersectsTriangle(tri)))throw Error('occupied clearance '+JSON.stringify(tri));
  }
}

it.each(['phone','desktop'])('leaves the two aisles, service hatch and street floor clear on %s',tier=>{
  const g=new Geo(), shop=COVERED_ROAD.shops.find(s=>s.id==='radio')!,phone=tier==='phone';
  repairShop(g,shop.width,shop.depth,phone);
  clear(g,[
    new Box3(V3(-2.934,.012,-2.11),V3(-2.139,2.197,.29)),
    new Box3(V3(.83,.012,-2.11),V3(2.88,2.197,.29)),
    new Box3(V3(-1.101,.941,-1.879),V3(-.254,2.076,.046)),
    new Box3(V3(-2.171,.03,-2.124),V3(.831,2.132,-.773))
  ]);
  expect(g.triangleCount).toBeLessThan(phone?9400:12000);
  const grille=new Geo();
  cage(grille,COVERED_ROAD.boxes.find(b=>b.kind==='gate')!,phone);
  clear(grille,[new Box3(V3(STREET.start+.267,.01,-32.701),V3(STREET.start+3,2.449,-24.282))]);
});

it.each(['phone','desktop'])('opens the full two-mouth freight channel under Pigeon Roofs on %s',tier=>{
  const g=new Geo(), detail=new Geo();
  loftBeams(g,detail,tier==='phone');
  // Width and height of the cut in both walls, including the 12.91 m
  // haul line, the hanger and the moving body through its full swing.
  const channel=new Box3(V3(-84.2,10,-37),V3(-79.8,13.2,-20));
  for(const part of [g,detail]){
    expect(part.triangleCount).toBeGreaterThan(0);
    expect(part.pos.every(Number.isFinite)).toBe(true);
    clear(part,[channel]);
  }
});

it.each(['phone','desktop'])('keeps the kitchen equipment on the bench and outside the service route on %s',tier=>{
  const s=COVERED_ROAD.shops.find(s=>s.id==='noodles')!, g=new Geo();
  kitchen(g,s.depth,tier==='phone');
  const dishes:string[]=[];
  kitchenEnds(g,s.width,s.depth,0,tier==='phone',id=>dishes.push(id));
  expect(dishes).toEqual(['soup','wonton','tea']);
  expect(g.pos.every(Number.isFinite)).toBe(true);
  const room=s.width/2-.39;
  // The counter stands out in the road. Both rear corners, the cook's
  // station, and the whole cross-aisle are navigable behind it.
  clear(g,[new Box3(V3(-room,.02,-s.depth+.991),V3(room,2.22,.34))]);
  expect(g.triangleCount).toBeLessThan(tier==='phone'?7500:10800);
});

it.each(['phone','desktop'])('keeps the freight alley, chalk gate and station turn clear on %s',tier=>{
  const trim=new Geo();
  gateMetal(trim,tier==='phone');
  clear(trim,[
    new Box3(V3(-85.78,0,-38),V3(-80.22,3.92,-33)),
    new Box3(V3(-70,0,-24.25),V3(-66,3.92,-23.4)),
    new Box3(V3(-69.78,0,-24),V3(-66.22,3.92,-16)),
    new Box3(V3(-66.22,0,-20),V3(-65.8,3.92,-16)),
  ]);
  expect(trim.pos.every(Number.isFinite)).toBe(true);
  expect(trim.triangleCount).toBeLessThan(6400);
});


it('clears the blue towel from both ends of the shot, the street and the stair rail', () => {
  const [,x,y,,height,reach] = WASH_SIGN;
  // Include both braces and the light box. Round the current ratio of
  // the vertical three-character neon up to half the height.
  const panel = new Box3(V3(x-.1,y-height/2-.07,STREET.left),
    V3(x+.1,y+height/2+.07,STREET.left+reach+height*.5+.07));
  for (const eye of [V3(-95.8,5.26,-25.4),V3(-95.1,5.03,-25.4),V3(-102,1.63,-28.5),V3(-96.3,7.21,-30.8)]) {
    for (const dy of [-.57,0,.61]) for (const dz of [-.39,0,.39]) {
      const aim = V3(BLUE_TOWEL.x, BLUE_TOWEL.y+dy, BLUE_TOWEL.z+dz);
      expect(new Ray(eye,aim.sub(eye).normalize()).intersectsBox(panel)).toBe(false);
    }
  }
});

it('wears only the grip at the ends of the handrail and keeps the underside painted',()=>{
  for(const phone of [true,false]) {
    const g=new Geo(), sides=phone?8:12;
    const a=V3(-102.2,.96,-25.998), b=V3(-96.6,4.46,-25.998);
    handrail(g,a,b,phone);
    const green=(i:number,j:number)=>g.col[4*(i*(sides+1)+j)+1];
    const paint=green(0,0);
    // The two vertices along the join of the tube share the same wear.
    for(let i=0;i<18;i++){
      expect(green(i,sides)).toBeCloseTo(green(i,0),6);
      expect(green(i,sides/2)).toBeCloseTo(paint,6);
    }
    expect(green(4,0)).toBeGreaterThan(paint);
    expect(green(13,0)).toBeGreaterThan(paint);
    expect(green(8,0)).toBeCloseTo(paint);
    expect(g.pos.every(Number.isFinite)).toBe(true);
    expect(g.triangleCount).toBeLessThan(phone?560:820);
  }
});
