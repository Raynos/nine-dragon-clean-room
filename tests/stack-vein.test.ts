import { expect, it } from 'vitest';
import { Box3, Triangle, Vector3 } from 'three/webgpu';
import { dialAngle, heatNetwork } from '../src/cityscape/heat-network';
import { bleedHeight } from '../src/cityscape/plumes';
import { boilerRooms } from '../src/cityscape/boiler-rooms';
import { mainBridge } from '../src/cityscape/main-bridge';
import { PUMP, pumpFrame, stroke } from '../src/cityscape/return-pump';
import { yardStages } from '../src/cityscape/yard-return';
import { Fittings } from '../src/cityscape/fixtures';
import { G_WORLD } from '../src/core/physics';
import { StackCity } from '../src/ground/stack';
import { Geo, V3 } from '../src/look/geo';
import { GAUGE, ROW, rise, SUPPLY } from '../src/places/stack/heat-network';
import { PRESSURE, pressureDraft } from '../src/places/stack/heat';
import { NOODLE_FRONT, NOODLE_RECESS, PRACTICE } from '../src/places/stack/vein';
import { Bot, rig } from './bot';

function checkClear(g: Geo, clear: Box3[]) {
  const at=(k:number)=>new Vector3().fromArray(g.pos,g.idx[k]*3);
  for(let i=0;i<g.idx.length;i+=3) {
    const t=new Triangle(at(i),at(i+1),at(i+2));
    if(clear.some(b=>b.intersectsTriangle(t)))
      throw Error('blocked by steelwork '+JSON.stringify(t));
  }
}

it('keeps the crosshead on the guide and inside the barrel throughout the stroke', () => {
  const heights = [];
  for (let i=0; i<=360; i++) {
    const {pin,lift,top,swing} = stroke(i*Math.PI/180);
    expect(pin-Math.sin(swing)*PUMP.rod).toBeCloseTo(0,8);
    expect(lift+Math.cos(swing)*PUMP.rod).toBeCloseTo(top,8);
    heights.push(top);
  }
  expect(Math.min(...heights)).toBeCloseTo(PUMP.rod-PUMP.throw,6);
  expect(Math.max(...heights)).toBeCloseTo(PUMP.rod+PUMP.throw,6);
  expect(Math.min(...heights)+PUMP.crown).toBeGreaterThan(PUMP.bore);
  expect(Math.max(...heights)+PUMP.crown).toBeLessThan(PUMP.cap);
});

it('spans the repair lanes without obstructing either relief jet', () => {
  const clear=PRESSURE.routes.map(({at}) => {
    const {x,z,r,y0,y1} = pressureDraft(at);
    return new Box3(V3(x-r,y0,z-r),V3(x+r,y1,z+r));
  });
  clear.push(new Box3(V3(-9,190,42.4),V3(55,193.25,63)));
  clear.push(new Box3(V3(8,210,49.5),V3(24,212.8,56.5)));
  for (const phone of [true,false]) {
    const g = new Geo();
    pumpFrame(g,phone);
    mainBridge(g,phone);
    expect(g.triangleCount).toBeLessThan(phone ? 14000 : 18000);
    checkClear(g,clear);
  }
});

it('leaves the collar, welds and dialogue clear through the blast and the shoring', () => {
  const clear=[
    new Box3(V3(-.846,.17,.437),V3(.846,3.891,2.3)),
    new Box3(V3(-10.17,.181,.566),V3(1.8,3.071,6)),
    new Box3(V3(-9,0,-.883),V3(-5.83,3.37,2.442)),
  ];
  for(const draw of Object.values(yardStages)) {
    const g=new Fittings();
    draw(g);
    checkClear(g,clear);
  }
});

it('keeps the return line clear of the practice draft, main stair and condenser passage', () => {
  const {x,z}=PRACTICE;
  const clear=[
    new Box3(V3(x-1.647,ROW,z-1.647),V3(x+1.647,ROW+12.08,z+1.647)),
    new Box3(V3(-70.57,ROW,20),V3(-65.5,ROW+2.792,34)),
    new Box3(V3(-71,ROW,-17),V3(-68,ROW+2.836,-13)),
  ];
  for(let x=SUPPLY.a; x<SUPPLY.b; x++) {
    const floor = rise(x)-SUPPLY.h;
    clear.push(new Box3(V3(x,floor,-18.445),V3(x+1,floor+SUPPLY.slope+2.41,-10.637)));
  }
  for (const phone of [true,false]) {
    const g = new Geo();
    heatNetwork(g,phone);
    boilerRooms(g,phone);
    checkClear(g,clear);
  }
});

it('takes the district dial into the red before the surge, then settles according to the family branch', () => {
  expect(GAUGE.y-GAUGE.r-ROW).toBeGreaterThan(3);
  for (const seconds of [0,.1,.6,7.8,13.32]) {
    const safe = dialAngle(seconds,{branch:'balanced'},{phase:'saved'});
    const cut = dialAngle(seconds,{branch:'cut'},{phase:'idle'});
    const warn = dialAngle(seconds,{branch:'cut'},{phase:'warning'});
    const high = dialAngle(seconds,{branch:null},{phase:'active'});
    expect(bleedHeight(safe)).toBeLessThan(bleedHeight(cut));
    expect(bleedHeight(cut)).toBeLessThan(bleedHeight(warn));
    expect(bleedHeight(warn)).toBeLessThan(bleedHeight(high));
    expect(bleedHeight(high)).toBeLessThanOrEqual(1);
    expect(safe).toBeGreaterThan(cut);
    expect(cut).toBeGreaterThan(warn);
    expect(warn).toBeGreaterThan(high);
    expect(high).toBeGreaterThan(-2.18);
  }
});

async function vein(x: number, y: number, z: number) {
  const city = new StackCity();
  const b = city.builds.get('dragon-vein')!;
  const parts = [...b.parts,...city.builds.get('taiping-ward')!.parts];
  const place = await rig(parts.filter(p => !p.soft), { anchors:b.anchors, updrafts:b.updrafts });
  const bot = new Bot(place, { x, y: y + .08, z });
  const walk = (x: number,y:number,z:number) => {
    const h = bot.hero;
    const ok = bot.run(14,() => {
      const dx = x-h.pos.x, dz = z-h.pos.z, d = Math.hypot(dx,dz);
      bot.stick(dx/Math.max(1,d),dz/Math.max(1,d));
      return d < .23;
    });
    bot.stick(0,0); bot.run(.34);
    const msg = JSON.stringify({ target:[x,y,z], at:h.pos });
    expect(ok,msg).toBe(true);
    expect(Math.abs(h.pos.y-y),msg).toBeLessThan(.32);
    expect(h.grounded,msg).toBe(true);
  };
  return { bot, walk };
}

it('sets the Warm Row shutter behind the threshold without losing any kitchen depth', () => {
  const district=new StackCity().builds.get('dragon-vein')!;
  const stall=district.marks.find(m=>m.kind==='street-shop' && m.id==='noodles')!;
  const [x,y,z]=stall.at, [w,,d]=stall.size!;
  expect(x).toBeCloseTo(NOODLE_FRONT,3);
  expect(stall.recess).toBeCloseTo(NOODLE_RECESS,3);
  expect(d).toBeGreaterThanOrEqual(3);
  for(const end of [z-w/2,z+w/2]){
    const post=district.parts.find(p=>!p.soft && p.shade==='trim' &&
      Math.abs(p.z-end)<.001 && Math.abs(p.y-p.hy-y)<.001)!;
    expect(post.x+post.hx).toBeCloseTo(x-stall.recess!,3);
    expect(post.x-post.hx).toBeCloseTo(x-d,3);
  }
  const bench=district.parts.find(p=>!p.soft && p.shade==='wood' && Math.abs(p.z-z-.68)<.001 &&
    Math.abs(p.y+p.hy-y-.94)<.001)!;
  expect(bench.x).toBeCloseTo(x+.81,3);
});

it('takes the Warm Row practice plume through the aperture onto the trunk bridge',async () => {
  const { x,y,z } = PRACTICE, { bot } = await vein(x,y,z), h = bot.hero;
  bot.look.yaw = -Math.PI / 2;
  bot.pad.press('jump');
  expect(bot.run(1.6,() => h.st === 'glide')).toBe(true);
  bot.pad.release('jump');
  expect(bot.run(5,() => h.pos.x>-59.4 && h.pos.y>214), JSON.stringify(h.pos)).toBe(true);
  bot.pad.tap('jump');
  expect(bot.run(2,() => h.grounded)).toBe(true);
  expect(h.pos.y,JSON.stringify(h.pos)).toBeCloseTo(214,1);
  expect(h.pos.x).toBeGreaterThan(-61.5);
  expect(h.pos.x).toBeLessThan(-50.5);
});

it('can steer uphill after dodging down the south side of the Works stairs', async () => {
  const x = -37.28, y = 206 + (x+42)*.45;
  const { bot } = await vein(x,y,48.36), { hero } = bot;
  // The seam next to the wall used to accept a foot but trap its shoulder.
  // Check the whole width of the landing, independent of contact order.
  for (const z of [49.43, 49.63, 49.85]) {
    const top = bot.place.phys.cast(-40.55,208.5,z,0,-1,0,1.2,G_WORLD);
    expect(top, String(z)).toBeTruthy();
    expect(top!.t, String(z)).toBeCloseTo(.83,1);
  }
  bot.stick(-.955,.296);
  bot.pad.tap('dodge');
  bot.tick();
  expect(hero.st).toBe('dodge');
  expect(bot.run(.6, () => hero.st==='move')).toBe(true);
  expect(hero.pos.x).toBeLessThan(x-1);
  expect(hero.pos.z).toBeGreaterThan(49);
  bot.stick(.982,-.189);
  expect(bot.run(1.6, () => hero.pos.x > -35 && hero.pos.z < 49.1), JSON.stringify(hero.pos)).toBe(true);
  expect(hero.grounded).toBe(true);
});

it('walks the Works stair and both red main levels without steam or a hook',async () => {
  const { walk } = await vein(-26.5,206,18);
  walk(-26.5,206,24);
  walk(-30,206,27);
  walk(-30,206,39.97);
  walk(-43.1,206,39.97);
  walk(-43.1,206,47.5);
  walk(-19.5,215,47.5);
  walk(-12,215,47.5);
  walk(-12,215,53);
  walk(22,215,53);
  walk(22,210,60);
  walk(18.5,210,60);
  walk(6.5,215,60);
  walk(6.5,215,53);
  walk(43,215,53);
});

it('reaches the upper Water Gate seal directly from the red main', async () => {
  const { walk } = await vein(33,215,53);
  walk(43,215,53);
  walk(43,215,46);
  walk(43,230,17);
  walk(46.5,230,17);
});
