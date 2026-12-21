import { beforeAll, expect, it } from 'vitest';
import { FOV_TALL, FOV_WIDE, SpringCamera } from '../src/actors/camera';
import type { Vec } from '../src/core/hook';
import { G_PLATFORM, G_SHELL, G_VEIL, G_WORLD, type Physics } from '../src/core/physics';
import { clearOfTreads, WINDOW_AWNING } from '../src/ground/window-awning';
import { fromCar } from '../src/core/rides';
import { CARS, seats } from '../src/course/car-plan';
import { FLOORS, onFloor } from '../src/ground/atlas';
import { SORTER, YARD } from '../src/places/stack/yard-fight';
import { HANGERS, REVERSE } from '../src/places/stack/station-signs';
import { ARCH, SHED } from '../src/places/stack/trestle';
import { bays, shopWall, tenancy } from '../src/ground/shop-fronts';
import { STREET } from '../src/ground/stack';
import { shopApron, soupSign, STAIR_BEND, STAIR_LIGHTS, STAIR_MAIN, TEA_BLADE } from '../src/look/street-plan';
import { stackRail } from '../src/ground/stack-rail';
import { Skin } from '../src/cityscape/faces';
import { NOODLE_FRONT, NOODLE_RECESS } from '../src/places/stack/vein';
import { M } from '../src/metrics';
import { walk } from './chapter/walk';

// Build real walkable footings once. The six-district bake runs alongside
// other complete chapter fixtures in the full suite.
let world: Awaited<ReturnType<typeof walk>>;
beforeAll(async () => { world = await walk('spring'); }, 30000);
const aspect = [1440 / 900, 844 / 390, 402 / 874];
const skin = new Skin();

it('grounds both market frontages and lets the Courier land on the lantern gallery', () => {
  const { phys } = world;
  for (const x of [-52, -32]) {
    for (const y of [249.5, 256, 263]) {
      expect(phys.cast(x, y, 17.5, 0, 0, 1, 1.35, G_WORLD), [x, y].join()).not.toBeNull();
    }
  }
  // No remaining gap over the Food Deck. The actual carrying beams
  // stay above eye level in the stalls, and the roof has a solid top.
  for (const x of [-19, -11, 0, 5]) {
    expect(phys.cast(x, 267, 22.5, 0, -1, 0, 4, G_WORLD)?.t).toBeCloseTo(1.88, 2);
  }
});

it('grounds the laundry and valve decks without closing the shaft or the channel under the stairs', () => {
  const { phys } = world;
  const east = (x: number, y: number, z: number, length: number) =>
    phys.cast(x, y, z, 1, 0, 0, length, G_WORLD);
  // Both elevations must meet the same side of the service building.
  for (const [west, z, floor] of [[-39, 0, 210], [-23, 0, 220], [-3, 3, 220]]) {
    for (const y of [197.3, floor + 1.3]) {
      expect(east(west - 1.6, y, z, 2)?.t, [west, y, z].join()).toBeCloseTo(1.6, 2);
    }
  }
  // The open slot beside the laundry is a deliberate way down.
  expect(phys.cast(-15.5, 222, -7, 0, -1, 0, 30, G_WORLD)?.t).toBeCloseTo(26, 2);
  for (const y of [190.3, 191.8, 192.8]) expect(east(-61.7, y, 6, 17)).toBeNull();
  for (const z of [-6.5, -5]) expect(east(-61, 197, z, 67)).toBeNull();
});

it('the cut apartment mass catches the Courier even in the gaps below the streets', () => {
  const { hero, tick, phys } = world;
  const saved = { ...hero.pos };
  try {
    for (const [x, y, z] of [[-32.5, 190, -2.5], [-47.5, 200, 12.5]]) {
      expect(skin.inside(x, y - .1, z)).toBe(true);
      expect(skin.inside(x, y + .1, z)).toBe(false);
      expect(phys.cast(x, y + 2, z, 0, -1, 0, 3, G_WORLD)?.t).toBeCloseTo(2, 3);
      hero.teleport({ x, y: y + 2, z });
      tick(45);
      expect(hero.grounded).toBe(true);
      expect(hero.pos.y).toBeCloseTo(y, 1);
    }
  } finally { hero.teleport(saved); }
});
const out = { x: 0, y: 0, z: 0 };

it('places the eye over the Archive stairs and routes both dry walks above the water', () => {
  const { nav,phys } = world;
  const at = nav.nearest({x:18.312,y:212,z:-73.029},3.5)!;
  expect(at.y).toBeCloseTo(213.6,2);
  const feet = {...at,y:at.y+.032};
  const camera = new SpringCamera(phys);
  for(const ratio of aspect) for(const [direction,tilt] of [[0,-.14],[-90,-.14],[0,.96]]){
    camera.probe(feet,ratio,-(224.731+direction)*Math.PI/180,tilt,out);
    const x=out.x-feet.x,y=out.y-feet.y-1.32,z=out.z-feet.z,d=Math.hypot(x,y,z);
    expect(phys.cast(feet.x,feet.y+1.32,feet.z,x/d,y/d,z/d,d-.02,G_WORLD|G_VEIL|G_SHELL),
      JSON.stringify({ratio,direction,tilt,out})).toBeNull();
  }
  for (const x of [7.5,18]) {
    const lower={x,y:212,z:-68.5}, landing={x,y:213.8,z:-74.5};
    expect(nav.nearest(landing,.16)?.y).toBeCloseTo(landing.y,2);
    expect(nav.path(lower,landing)).toBeTruthy();
    expect(nav.path(landing,lower)).toBeTruthy();
  }
});

it('stays below the West Market silk as the fight lifts the shoulder past a hairline gap', () => {
  const { phys } = world;
  const feet = { x: -87.613, y: 250.736, z: 65.929 }, aspect = 402 / 874;
  const camera = new SpringCamera(phys), check = { x: 0, y: 0, z: 0 };
  camera.yaw = -9.072;
  camera.pitch = -.891;
  camera.shot.side = .7;
  for (let i = -15; i <= 15; i++) {
    // The shot rises through the last centimetre of space under the bolt.
    camera.shot.rise = 1.483 + i * .001;
    camera.probe(feet, aspect, camera.yaw, camera.pitch, check);
    camera.update(1 / 30, feet, aspect, undefined, { x: 0, y: 1 });
    for (const lens of [check, camera.eye]) {
      expect(lens.y, JSON.stringify({rise:camera.shot.rise, lens})).toBeLessThan(253.947);
      expect(phys.holds(M.lensRadius - .01, lens, G_VEIL)).toBe(false);
    }
  }
});

it('stays outside all six shop awnings with both shoulders across the road', () => {
  const {phys}=world, lens={x:0,y:0,z:0};
  for(const shop of STREET.shops) {
    const {x,y,wall,out,id}=shop;
    const edge=wall+shopApron(id)*out;
    const feet={x,y:y+.03,z:edge+out*2.7};
    const yaw=out>0 ? Math.PI : 0;
    for (const ratio of aspect) for(const rise of [0,.42]) {
      const camera=new SpringCamera(phys);
      const tag=JSON.stringify({id,ratio,rise});
      // The pitch carries the lens through the valance, even though the
      // path at eye level under the hood remains open.
      camera.probe(feet,ratio,yaw,-.41,lens,rise);
      expect((lens.z-edge)*out,tag).toBeGreaterThan(.14);
      expect(phys.cast(x,y+2.33,edge,0,1,0,1.2,G_VEIL),tag).toBeTruthy();
      expect(phys.cast(x,y+1.65,edge+out*.43,0,0,-out,.83,G_VEIL),tag).toBeNull();
    }
  }
});

it('keeps the portrait melee lens in front of the noodle counter at the first stair', () => {
  const feet={x:-101,y:250.02986,z:-28};
  const camera=new SpringCamera(world.phys);
  camera.yaw=3.150054;
  camera.pitch=-.230436;
  camera.shot.rise=.2;
  for(let i=0;i<36;i++)camera.update(1/30,feet,402/874);
  expect(camera.heroShown).toBe(true);
  expect(camera.eye.z,JSON.stringify(camera.eye)).toBeGreaterThan(-30.76);
});

it('slips past the shop shelf and rolling shutter without sending the eye into either', () => {
  const { phys } = world;
  // Body and look samples from the full desktop journey. Repeat a little
  // to either side of the original line to cover the corners of both stops.
  const turns = [
    { rise: .5, frames: 7, points: [
      [47.297,230.028,75.933,-2.422,-.814], [48.29,230.028,76.398,-2.422,-.649],
      [50.062,230.028,76.959,-2.415,-.494], [50.332,230.03,77.042,-1.581,-.452],
      [50.332,230.028,77.042,-1.339,-.461], [50.332,230.028,77.042,-1.208,-.48],
      [50.332,230.028,77.042,-1.057,-.676], [50.332,230.028,77.042,-.979,-.808],
      [50.345,230.028,77.026,-.844,-.862], [50.624,230.028,76.657,-.756,-.746],
    ] },
    { rise: 0, frames: 10, points: [
      [-24.767,240.015,74.44,-4.646,-.082], [-25.815,240.015,74.496,-4.664,-.083],
      [-26.76,240.319,74.535,-4.675,-.091], [-27.698,240.643,74.57,-4.677,-.133],
      [-28.637,240.965,74.605,-4.679,-.126], [-29.576,241.287,74.639,-4.68,-.107],
      [-30.515,241.61,74.673,-4.68,-.465], [-31.453,241.933,74.707,-4.68,-.571],
      [-32.392,242.255,74.74,-4.681,-.514], [-33.33,242.578,74.772,-4.681,-.41],
      [-34.268,242.901,74.805,-4.681,-.276],
    ] },
  ];
  for (const { rise, frames, points } of turns) for (const ratio of aspect) for (const offset of [0, .028, -.035]) {
    const c = new SpringCamera(phys);
    c.shot.rise = rise;
    let hidden = 0, longest = 0;
    for (let i = 1; i < points.length; i++) for (let j = 0; j < frames; j++) {
      const [x,y,z,yaw,pitch] = points[i-1].map((v,k) => v+(points[i][k]-v)*j/frames);
      const feet = { x, y, z:z+offset };
      c.yaw = yaw; c.pitch = pitch;
      c.probe(feet,ratio,yaw,pitch,out);
      c.update(1/60,feet,ratio,undefined,{ x:0, y:1 });
      for (const at of [out,c.eye]) {
        if (phys.holds(.045,at,G_VEIL | G_SHELL | G_WORLD | G_PLATFORM))
          throw Error(JSON.stringify({ feet, at, yaw, pitch, ratio, rise }));
      }
      hidden = c.heroShown ? 0 : hidden + 1;
      longest = Math.max(longest,hidden);
    }
    expect(longest, JSON.stringify({ rise, ratio, offset })).toBeLessThanOrEqual(8);
  }
});

it.each([30, 60])('keeps a clear portrait view on the walk to the clinic at %i fps', (fps) => {
  const { phys } = world, camera = new SpringCamera(phys);
  const dt = 1 / fps, ratio = 402 / 874, stick = { x: 0, y: 1 };
  const yaw = .063, pitch = -.10, start = { x: 54.497, y: 230.026, z: 42.357 };
  const stops = G_WORLD | G_PLATFORM | G_VEIL | G_SHELL;
  camera.turn(-yaw, camera.pitch - pitch);
  for (let i = 0; i < fps * 2; i++) camera.update(dt, start, ratio, undefined, stick);
  expect(camera.heroShown).toBe(true);

  // The phone trace runs past a camera stop under the covered clinic approach.
  for (let i = 0; i <= fps / 2; i++) {
    const feet = { x: start.x - .384 * i * dt, y: start.y, z: start.z - 6.285 * i * dt };
    const arm = camera.arm;
    camera.update(dt, feet, ratio, undefined, stick);
    expect(camera.yaw).toBe(yaw);
    expect(camera.pitch).toBe(pitch);
    expect(camera.arm - arm).toBeLessThan(M.runSpeed * dt + .02);
    expect(phys.holds(M.lensRadius - .01, camera.eye, stops)).toBe(false);
    expect(camera.heroShown).toBe(true);
    const dx = feet.x - camera.eye.x, dy = feet.y + 1.2 - camera.eye.y, dz = feet.z - camera.eye.z;
    const flat = -Math.sin(yaw) * dx - Math.cos(yaw) * dz, tilt = camera.look.pitch, d = Math.hypot(dx, dy, dz);
    const side = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
    const depth = flat * Math.cos(tilt) + dy * Math.sin(tilt);
    const half = camera.fov * Math.PI / 360;
    expect(Math.abs(Math.atan2(dy, flat) - tilt)).toBeLessThan(half);
    expect(Math.abs(side)).toBeLessThan(depth * Math.tan(half) * ratio);
    expect(phys.cast(camera.eye.x, camera.eye.y, camera.eye.z, dx / d, dy / d, dz / d, d - .02, stops)).toBeNull();
  }
});

it('clears the noodle aisle at head height and catches high camera swings on the soup board', () => {
  const { phys, city } = world;
  const check = (x: number, y: number, z: number, yaw: number, width: number, fitted: boolean) => {
    const sign = soupSign(width, fitted), sx = Math.sin(yaw), cz = Math.cos(yaw);
    expect(sign.y - sign.height / 2).toBeGreaterThan(2.2);
    for (const u of [sign.x - .36, sign.x, sign.x + .36]) {
      const px = x + u * cz + (sign.z + .37) * sx, pz = z - u * sx + (sign.z + .37) * cz;
      const label = JSON.stringify({x, y, z, yaw, u});
      expect(phys.cast(px,y+1.72,pz,-sx,0,-cz,.74,G_VEIL),label).toBeNull();
      expect(phys.cast(px,y+sign.y,pz,-sx,0,-cz,.74,G_VEIL)?.t,label).toBeCloseTo(.28,3);
      expect(phys.cast(px,y+sign.y,pz,-sx,0,-cz,.74,G_WORLD),label).toBeNull();
    }
  };
  const s = STREET.shops.find(s => s.id === 'noodles')!;
  check(s.x, s.y, s.wall, s.yaw, s.width, true);
  for (const district of city.builds.values()) for (const m of district.marks) {
    if (m.kind === 'street-shop' && m.id === 'noodles') check(...m.at, m.yaw, m.size![0], !!m.recess);
  }
});

it('keeps the kitchen and stock shelves behind the camera while looking back at the road', () => {
  for(const shop of STREET.shops){
    const {x,y,id,out:face,wall,depth}=shop;
    const at=world.nav.nearest({x:x-.61*face,y,z:wall-face*(depth-1.526)},.72)!;
    const feet={...at,y:at.y+.032}, back=wall-face*depth;
    for(const ratio of aspect)for(const rise of [0,.41]){
      const lens=new SpringCamera(world.phys);
      lens.shot.rise=rise;
      lens.yaw=(face>0?-Math.PI:0)+.12;
      lens.pitch=.016;
      for(let i=0;i<15;i++)lens.update(.06,feet,ratio);
      const label=JSON.stringify({feet,id,ratio,rise,eye:lens.eye});
      expect(face*(lens.eye.z-back),label).toBeGreaterThan(id==='radio'?.858:id==='noodles'?.96:.6);
    }
  }
});

it('clears the riser, stair lamps, window drips and projecting sign on the radio climb', () => {
  const {nav,phys}=world;
  const [,sx,sy,,height,reach]=TEA_BLADE;
  // One lens caught the supply pipe at the elbow, a higher shoulder
  // passed through the lamp cage. The two narrowest returns are above.
  for(const [x,z,yaw,pitch] of [
    [-102,-25,90,1],[-101.5,-24.5,90,-9],[-99.5,-25,87,2],[-99.5,-25.5,89,4],
    [-97,-25,96,1],[-95,-25.5,78,-9],[-94.5,-24.5,78,-9],[-91.5,-24.5,78,1],
  ]) for(const ratio of aspect){
    const y=250+Math.min(3.5,(x+102.2)*.625)+Math.max(0,(x+94.5)*.6);
    const at=nav.nearest({x,y,z},1)!;
    const feet={...at,y:at.y+.032}, camera=new SpringCamera(phys);
    camera.yaw=-yaw*Math.PI/180;
    camera.pitch=pitch*Math.PI/180;
    for(let i=0;i<15;i++)camera.update(.06,feet,ratio);
    const eye=camera.eye, h=eye.y-250, label=JSON.stringify({feet,yaw,pitch,ratio,eye});
    expect(camera.heroShown,label).toBe(true);
    if(h>STAIR_BEND-.14 && eye.x>STAIR_MAIN-.155 && eye.x<STAIR_MAIN+.34)
      expect(eye.z,label).toBeLessThan(-24.34);
    for(const [lamp,z,top,drop] of STAIR_LIGHTS)
      if(h>top-drop-.16 && h<top+.07)
        expect(Math.hypot(eye.x-lamp,eye.z-z),label).toBeGreaterThan(.22);
    if(Math.abs(eye.x-sx)<.1 && Math.abs(h-sy)<height/2)
      expect(Math.abs(eye.z+24+reach+height*.3),label).toBeGreaterThan(height*.3);
    if(Math.abs(h-4.05)<.07 || Math.abs(h-7.25)<.07)
      expect(eye.z,label).toBeLessThan(-24.135);
  }
});

it('stays in front of the steamer baskets looking out along Warm Row', () => {
  const feet = {x:-67,y:206.032,z:8};
  for (const ratio of aspect) for (const rise of [0,.7]) {
    const camera = new SpringCamera(world.phys);
    camera.shot.rise = rise;
    camera.yaw = -182*Math.PI/180;
    camera.pitch = Math.PI/180;
    for(let frame=0;frame<20;frame++)camera.update(.06,feet,ratio);
    const {eye}=camera, trace=JSON.stringify({ratio,rise,eye});
    // Under combat framing the arm may also find a clear view on the
    // alley side. Neither end of the shoulder line should enter the shop.
    expect(eye.z>6.322 || eye.x>NOODLE_FRONT+1.176,trace).toBe(true);
    if(rise===0){
      // The sill has a return at head height, beyond the baskets. Keep
      // its near corner out of the centre half of the view.
      const dx=NOODLE_FRONT-NOODLE_RECESS+.168-eye.x, dz=7.519-eye.z;
      const sin=Math.sin(camera.look.yaw),cos=Math.cos(camera.look.yaw);
      const ahead=-sin*dx-cos*dz, right=cos*dx-sin*dz;
      const half=ratio*Math.tan((ratio<1?FOV_TALL:FOV_WIDE)*Math.PI/360);
      if(ahead>0)expect(right,trace).toBeGreaterThan(.5*ahead*half);
    }
    for(const h of [1.16,1.581]) {
      const dx=eye.x-feet.x,dy=eye.y-feet.y-h,dz=eye.z-feet.z,d=Math.hypot(dx,dy,dz);
      expect(world.phys.cast(feet.x,feet.y+h,feet.z,dx/d,dy/d,dz/d,d-.02,G_WORLD|G_VEIL|G_SHELL),trace).toBeNull();
    }
    expect(camera.heroShown).toBe(true);
  }
});

function check(phys: Physics, feet: Vec, riding: boolean, name: string) {
  const camera = new SpringCamera(phys);
  camera.riding = riding;
  for (const ratio of aspect) for (const pitch of [-1.22, -.12, .96]) for (let k = 0; k < 8; k++) {
    camera.probe(feet, ratio, k * Math.PI / 4, pitch, out);
    if (skin.inside(out.x, out.y, out.z) || phys.holds(M.lensRadius - .01, out, G_SHELL))
      throw Error(name + ' ' + JSON.stringify({ feet, ratio, pitch, k, eye: out }));
  }
}

it('holds every roof and stair corner in the open city at both ends of the spring', () => {
  const { nav, phys } = world;
  const floors = FLOORS.filter(f => f.roof || f.y[0] !== f.y[1]);
  for (const floor of floors) {
    for (const u of [.12, .88]) for (const v of [.12, .88]) {
      const [x, y, z] = onFloor(floor, u, v);
      const p = nav.nearest({ x, y, z }, 3.5);
      expect(p, floor.id).toBeTruthy();
      check(phys, { ...p!, y: p!.y + .032 }, false, floor.id);
    }
  }
}, 15000);

it('clears the canopy from the roof and the seats of every carriage, without adding an actor collision', () => {
  const { phys, rides } = world;
  const spec = stackRail(), ride = rides.get('monorail')!;
  for (const [index, stop] of spec.stops.entries()) {
    ride.load({ at: stop.id, reached: [], shut: [] });
    phys.step();
    for (const [i, { cab }] of CARS.entries()) {
      const { pose } = ride.cars[i];
      for (const p of [{ x: 0, y: 2.942, z: 0 }, ...seats(cab).map(s => s.at)])
        check(phys, fromCar(pose, p), true, stop.id + ' ' + i);
    }
    const [x, y, z] = spec.platforms[index].wait;
    const shell = phys.cast(x, y + 2, z, 0, 1, 0, 2.5, G_SHELL);
    expect(shell, stop.id).toBeTruthy();
    expect(phys.cast(x, y + 2, z, 0, 1, 0, shell!.t + .01, G_WORLD), stop.id).toBeNull();
  }
});

it('looking down on the station and low decks leaves the player visible below the overhead set', () => {
  const { phys } = world;
  for (const [x, y, z, underside] of [[48.5, 261, 8.5, 265.18], [-18, 248, 67.5, 253.9],
    [-38, 213, -29.5, 218.9], [10, 210, 53, 213.54]]) {
    const feet = { x, y: y + .032, z };
    for (const ratio of aspect) for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const camera = new SpringCamera(phys);
      camera.pitch = -1.3;
      camera.yaw = yaw;
      for (let i = 0; i < 9; i++) camera.update(.08, feet, ratio);
      const label = JSON.stringify({ feet, ratio, yaw, eye: camera.eye });
      expect(camera.eye.y, label).toBeLessThan(underside);
      expect(camera.heroShown, label).toBe(true);
    }
  }
});

it('draws back under the loft lip on both shoulders when the Courier faces the pigeon boxes', () => {
  for (const ratio of aspect) for (const rise of [.52, .573, .61, .7]) {
    for (const x of [-83, -80]) for (const z of [-24,-24.5]) {
      const camera=new SpringCamera(world.phys), feet={x,y:264.032,z};
      camera.shot.rise=rise;
      camera.pitch=-16*Math.PI/180;
      camera.yaw=-181*Math.PI/180;
      for(let i=0;i<17;i++)camera.update(.04,feet,ratio);
      const {eye}=camera, label=JSON.stringify({feet,ratio,eye,rise});
      expect(camera.heroShown,label).toBe(true);
      expect(feet.z-eye.z,label).toBeGreaterThan(1.5);
      const dx=eye.x-x, dy=eye.y-265.472, dz=eye.z-z, d=Math.hypot(dx,dy,dz);
      expect(world.phys.cast(x,265.472,z,dx/d,dy/d,dz/d,d-.02,G_WORLD|G_VEIL|G_SHELL),label).toBeNull();
    }
  }
});

it('keeps a direct view of the chest at projecting shop signs, the loft and the Steps tree', () => {
  // Incoming angles from the high combat shoulder. These corners can
  // hide the body even when the two separate legs of the arm are clear.
  const { phys } = world, camera = new SpringCamera(phys);
  for (const [x, y, z, rise, yaw, pitch] of [
    [12.5, 250.032, -19, .573, -4.8413, -1.094],
    [-87, 264.032, -25.5, .697, -5.1962, -1.2816],
    [-17.5, 248.032, 45, .7, -7.3029, -.3049],
    [-45.5, 253.142, 58, .7, -1.1675, -.3432],
    [-75.5, 250.032, 89.5, .7, -4.7123, -.544],
    [-23.5, 220.032, -39, .7, -3.4691, -.3303],
    [-70, 206.032, 15, .6, -.667, -.5274],
  ]) for (const ratio of aspect) {
    camera.probe({ x, y, z }, ratio, yaw, pitch, out, rise);
    const dx = out.x - x, dy = out.y - y - 1.45, dz = out.z - z, d = Math.hypot(dx, dy, dz);
    const blocked = phys.cast(x, y + 1.45, z, dx / d, dy / d, dz / d, d - .02, G_WORLD | G_VEIL | G_SHELL);
    expect(blocked, JSON.stringify({ x, y, z, ratio, out })).toBeNull();
  }
});

it('keeps a shoulder camera on the near side of all station boards and the pitched shed', () => {
  const {phys}=world;
  for(const {name,x,y,z,w,yaw} of HANGERS) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    for(const sign of [-1,1]) for(const offset of [-.4,0,.4]) {
      const u=x+offset*w*dz-dx*REVERSE/2, v=z-offset*w*dx-dz*REVERSE/2;
      const hit=phys.cast(u+dx*sign*.6,y,v+dz*sign*.6,-dx*sign,0,-dz*sign,.59,G_VEIL);
      expect(hit,name).toBeTruthy();
      expect(hit!.t,name).toBeLessThan(.6-REVERSE/2-.103);
    }
  }
  const {centre,bay,crown}=ARCH;
  for(const z of [-1,1])for(let j=1;j<bay.length;j++) {
    const at=centre+z*(bay[j]+bay[j-1])/2;
    const roof=phys.cast(51.5,SHED.deck+3,at,0,1,0,5,G_VEIL);
    const surface=(crown[j]+crown[j-1])/2;
    expect(roof?.t).toBeLessThan(surface-3);
    expect(roof?.t).toBeGreaterThan(surface-3.22);
  }
  for(const ratio of aspect) {
    const feet={x:51.5,y:255.032,z:34}, camera=new SpringCamera(phys);
    camera.yaw=-6.05280185;
    camera.pitch=-1.32625;
    for(let i=0;i<16;i++) camera.update(.075,feet,ratio);
    expect(camera.heroShown).toBe(true);
    expect(camera.eye.y).toBeLessThan(SHED.deck+crown[2]);
  }
});

it('leaves room for the full camera arm behind all three dispatch bays and the sightline to each car', () => {
  const {phys} = world;
  const [x,,z] = YARD.dispatch, base = 255;
  for (const ratio of aspect) for (const i of [-1,0,1]) {
    const feet = {x:x+i*SORTER.pitch,y:base+.03,z:z-SORTER.depth};
    const camera = new SpringCamera(phys);
    camera.turn(-Math.PI,camera.pitch+.073);
    for (let j=0;j<17;j++) camera.update(.06,feet,ratio,undefined,{x:i,y:0});
    const key = JSON.stringify({ratio,feet,eye:camera.eye});
    expect(camera.arm,key).toBeGreaterThan(4);
    expect(camera.heroShown,key).toBe(true);
    const dz = z+SORTER.panel-.4-camera.eye.z;
    const dy = base+SORTER.height-camera.eye.y, dx = feet.x-camera.eye.x;
    const d = Math.hypot(dx,dy,dz);
    expect(phys.cast(camera.eye.x,camera.eye.y,camera.eye.z,dx/d,dy/d,dz/d,d,G_WORLD|G_VEIL|G_SHELL),key).toBeNull();
  }
  // The dispatch panel's rim and both faces must be clear of the lens.
  const rear=phys.cast(70.5,258.2,45,0,0,1,1,G_VEIL);
  expect(rear?.t).toBeLessThan(.62);
  expect(phys.cast(70.5,257.8,45,0,0,1,1,G_VEIL)).toBeNull();
  for(const ratio of aspect) for(const pitch of [-.105,-1.013]) {
    const camera=new SpringCamera(phys);
    camera.yaw=-286.386*Math.PI/180;
    camera.pitch=pitch;
    for(let i=0;i<15;i++)camera.update(1/30,{x:70.5,y:255.032,z:45.5},ratio);
    expect(camera.heroShown,JSON.stringify({ratio,pitch,eye:camera.eye})).toBe(true);
  }
});

it('keeps the high shoulder below the freight awning on the approach to Seven’s hatch',()=>{
  const {phys}=world, camera=new SpringCamera(phys);
  const clipped:Vec[]=[];
  for(const ratio of aspect) for(const x of [-75.15,-75.59,-76.2]) for(const z of [-39.28,-39.54,-39.75]) {
    const feet={x,y:250.028,z};
    for(let i=0;i<=12;i++) for(let j=0;j<=8;j++) {
      camera.probe(feet,ratio,-.72-.055*i,-.45-j*.069,out,.7);
      // A steep aerial view may clear the edge. Trace the sight line
      // through the lip back to the Courier instead of capping height.
      const t=Math.min(1,(253.51-feet.y-1.6)/(out.y-feet.y-1.6));
      const hx=x+(out.x-x)*t, hz=z+(out.z-z)*t;
      if(hx>=-80 && hx<=-74 && hz>=-38.955 && hz<=-38 && out.y>=253.51)
        clipped.push({...out});
    }
  }
  expect(clipped.length,JSON.stringify(clipped.slice(0,2))).toBe(0);
  expect(phys.cast(-77,252,-38.55,0,1,0,2,G_WORLD)).toBeNull();
});

it('tracks the Courier below the roller across the six active districts',()=>{
  const {phys,city}=world;
  const blocked:unknown[]=[];
  let count=0;
  for(const [key,{parts}] of city.builds){
    for(let i=0;i<parts.length-1;i++) {
      const wall=shopWall(parts[i],parts[i+1]); if(!wall) continue;
      const {x,y,z,yaw,width,h}=wall, p=tenancy(x,y,z);
      if(!p)continue;
      const row=bays(p,width,h), nx=Math.round(Math.sin(yaw)), nz=Math.round(Math.cos(yaw));
      for(let j=0;j<row.count;j++) {
        const hood=row.hood(j); if(!hood)continue;
        const cx=x+hood.centre*nz,cz=z-hood.centre*nx, floor=y+hood.y-.128;
        for(const d of [1.23,1.77,2.41]) for(const ratio of aspect) {
          const feet={x:cx+nx*d,y:y+.028,z:cz+nz*d}, head=y+1.61;
          const hit=phys.cast(feet.x,y+.15,feet.z,0,-1,0,.24,G_WORLD);
          if(!hit || Math.abs(hit.t-.15)>.08 || phys.holds(.317,{...feet,y:y+1.4},G_WORLD)) continue;
          const camera=new SpringCamera(phys); camera.shot.rise=.7;
          for(let n=0;n<43;n++){
            camera.yaw=yaw+Math.PI-.67+n*.033;
            camera.pitch=-.26-.85*Math.sin(n*Math.PI/42);
            camera.update(1/30,feet,ratio,undefined,{x:0,y:1});
            const e=camera.eye, dy=e.y-head;
            const off=(e.x-cx)*nx+(e.z-cz)*nz,side=(e.x-cx)*nz-(e.z-cz)*nx;
            count++;
            if(e.y<floor) continue;
            // Trace the sight line to the Courier through the face and
            // lower edge of the projecting steel lip.
            const t=Math.min(1,(floor+.177-head)/dy);
            if(d+(off-d)*t>.955 || d+(off-d)*(floor-head)/dy<.855 || Math.abs(side*t)>hood.width/2+.18)continue;
            if(blocked.length<4)blocked.push({key,feet,n,ratio,eye:{...e}});
          }
        }
      }
    }
  }
  expect(count).toBeGreaterThan(27000);
  expect(blocked).toEqual([]);
});

it('keeps the Courier in view beneath sloped window awnings in either turn direction', () => {
  const { city, phys } = world;
  const { mount, width, run, drop } = WINDOW_AWNING;
  const failures: string[] = [];
  let frames = 0, roofs = 0;
  for (const [district, {walls, parts}] of city.builds) {
    const treads = parts.filter(p => p.shade === 'floor' && !p.ghost && !p.rot);
    for (const {face, u, y0, h, rows, seed} of walls) {
      const nx = face.along === 'x' ? 0 : face.out, nz = face.along === 'x' ? face.out : 0;
      for (let k = 0; k < rows.length; k++) for (let j = 0; j < rows[k].length; j++) {
        if (rows[k][j] !== 'T') continue;
        const along = u[0] + (j + .5) * (u[1] - u[0]) / rows[k].length;
        const x = nx ? face.at : along, z = nz ? face.at : along;
        const base = y0 + (rows.length - k - 1) * h, top = base + mount * (h / M.storeyHeight);
        if (!clearOfTreads(treads, x, top, z)) continue;
        roofs++;
        for (const d of [1.41, 1.95, 2.56]) {
          const fx = x + nx*d, fz = z + nz*d;
          const hit = phys.cast(fx, base+1.13, fz, 0,-1,0, 2.6, G_WORLD);
          if (!hit) continue;
          const feet = {x:fx, y:base+1.13-hit.t+.028, z:fz}, head = feet.y+1.582;
          if (phys.holds(.317, {...feet,y:feet.y+1.4}, G_WORLD)) continue;
          for (const hand of [-1, 1]) for (const ratio of aspect) {
            const camera = new SpringCamera(phys);
            camera.shot.rise = .7;
            // Give the spring half a second to extend before the moving turn.
            for (let frame = -15; frame < 43; frame++) {
              const n = Math.max(0, frame);
              camera.yaw = Math.atan2(nx,nz) + Math.PI + hand * (.67 - n*.033);
              camera.pitch = -.26 - .85 * Math.sin(n * Math.PI/42);
              camera.update(1/30, feet, ratio, undefined, {x:0,y:1});
              if (frame < 0) continue;
              frames++;
              // Intersect the head-to-eye segment with the drawn tin sheet.
              const e = camera.eye, delta = (e.x-x)*nx + (e.z-z)*nz - d;
              const side = (e.x-x)*nz - (e.z-z)*nx, slope = drop/run;
              const t = (top - head - (d-.02)*slope) / (e.y - head + delta*slope);
              const depth = d + delta*t;
              const crossed = t >= 0 && t <= 1 && Math.abs(t*side) <= width/2 && depth >= .02 && depth <= run+.02;
              if ((crossed || !camera.heroShown) && failures.length < 4)
                failures.push([district,seed,j,k,d,ratio,hand,n,crossed ? 'roof' : 'coat'].join('/'));
            }
          }
        }
      }
    }
  }
  expect(roofs).toBeGreaterThanOrEqual(94);
  expect(frames).toBeGreaterThan(10000);
  expect(failures).toEqual([]);
});

it.each([30, 60])('keeps a walking turn under Gate Hall and past the Vein cabinet at %i Hz', fps => {
  const { phys } = world;
  // Body and camera samples at 100 ms intervals. The Gate Hall route passes under
  // a diagonal stair. The cabinet catches a wide shoulder after a turn.
  const turns = [
    { place: 'hall', y: 250.014, points: [
      [-14.24,-54.066,-4.344,-.16], [-14.828,-53.839,-4.344,-.157],
      [-15.383,-53.591,-4.344,-.154], [-15.383,-53.591,-4.353,-.154],
      [-15.54,-53.49,-4.277,-.153], [-15.975,-53.229,-4.224,-.151],
      [-16.487,-52.921,-4.197,-.148], [-17.019,-52.601,-4.184,-.146],
      [-17.557,-52.278,-4.177,-.144], [-18.098,-51.958,-4.183,-.141],
      [-18.644,-51.642,-4.187,-.139], [-19.19,-51.329,-4.19,-.137],
      [-19.736,-51.015,-4.191,-.136],
    ] },
    { place: 'cabinet', y: 190.002, points: [
      [40,48,3.508,-.239], [40,48,3.508,-.241], [39.6,48,2.44,-.244],
      [39.04,48,2.03,-.247], [38.56,48,1.935,-.201], [38.438,48,1.935,-.156],
      [38.414,48,1.935,-.14], [38.409,48,1.935,-.134], [38.408,48,1.935,-.131],
    ] },
  ];
  for (const {place, y, points} of turns) for (const ratio of aspect) for (const shift of [-.035, 0, .028]) {
    const camera = new SpringCamera(phys), frames = fps / 10;
    for (let n = -fps; n < (points.length - 1) * frames; n++) {
      const i = Math.floor(Math.max(n,0)/frames), t = Math.max(n,0)/frames - i;
      const [x,z,yaw,pitch] = points[i].map((v,j) => v + (points[i+1][j] - v) * t);
      const feet = {x,y,z:z+shift};
      camera.yaw = yaw;
      camera.pitch = pitch;
      camera.update(1/fps, feet, ratio, undefined, {x:0,y:1});
      if (n < 0) continue;
      const label = [place, ratio, shift, n].join('/');
      expect(camera.yaw,label).toBe(yaw);
      expect(camera.pitch,label).toBe(pitch);
      expect(camera.heroShown,label).toBe(true);
      expect(phys.holds(.045,camera.eye,G_WORLD | G_PLATFORM | G_VEIL | G_SHELL), label).toBe(false);
    }
  }
});
