import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Skin, type Face } from '../src/cityscape/faces';
import { framing } from '../src/cityscape/relief';
import { DayOff } from '../src/cityscape/day-off';
import { BLUE_WINDOW } from '../src/places/stack/shan';
import type { Partner } from '../src/chapter/shan';
import { highStreet, liftHeight } from '../src/cityscape/high-street';
import { platform } from '../src/cityscape/viaduct';
import { PLATFORMS } from '../src/ground/stack-rail';
import { KITE } from '../src/places/stack/kite';
import { highPort, movePort, PORT_ROOFS } from '../src/cityscape/high-port';
import { Geo } from '../src/look/geo';
import { kiteVillage } from '../src/cityscape/kite-village';

it('supports the occupied storeys after carving the light wells, courts and train line', () => {
  const skin = new Skin(), m = Skin.pitch;
  let occupied = 0;
  for (let y = m/2; y < 500; y += m) for (let x = -190+m/2; x < 310; x += m) for (let z = -295+m/2; z < 205; z += m) {
    if (!skin.inside(x, y, z)) continue;
    occupied++;
    if (y < m || skin.inside(x, y-m, z)) continue;
    const wall = (a: number, b: number) => skin.inside(a, y, b) && skin.inside(a, y-m, b);
    if (!wall(x-m,z) && !wall(x+m,z) && !wall(x,z-m) && !wall(x,z+m))
      throw new Error('Unsupported storey at ' + [x,y,z]);
  }
  expect(occupied).toBeGreaterThan(730000);
  expect(skin.inside(-27.5,407,-42.5)).toBe(false);
  expect(skin.inside(-102.5,455,52.5)).toBe(true);
  expect(skin.inside(-32.5,430,-52.5)).toBe(true);
});

it('keeps the workshops beyond the rail and the banners above the working yard', () => {
  for (const phone of [true, false]) {
    const g = new Geo();
    kiteVillage(g, phone);
    for(let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i], y = g.pos[i + 1], z = g.pos[i + 2];
      if (x > 68.4 && x < 87.6 && z > -77.6 && z < -54.4 && y > 330.03 && y < 332.52)
        throw new Error(`unexpected obstacle at ${x}, ${y}, ${z}`);
    }
  }
});

it('seats every roof workshop, cistern and planter on an exposed part of a terrace', () => {
  const skin = new Skin();
  const check = (w: number, d: number, [x,y,z,angle = 0]: readonly number[]) => {
    const side = Math.abs(angle) === Math.PI/2;
    for (const a of [-1,0,1]) for (const b of [-1,0,1]) {
      const u = x + a * (side ? d : w), v = z + b * (side ? w : d);
      expect(skin.inside(u, y-.01, v), 'footing ' + [u,y,v]).toBe(true);
      expect(skin.inside(u, y+.01, v), 'buried ' + [u,y,v]).toBe(false);
    }
  };
  PORT_ROOFS.sunHouse.forEach(p => check(3.7,1.62,p));
  PORT_ROOFS.cistern.forEach(p => check(1.15,1.15,p));
  PORT_ROOFS.marketGarden.forEach(p => check(3.235,.57,p));
});

it('lands the lifted crate on both hatches with a clear traverse', () => {
  const skin = new Skin(), day = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
  const port = highPort(day, false), { car, line, crate, fixed } = port;
  const bounds = new THREE.Box3(), cast = new THREE.Raycaster();
  for (let i = 0; i <= 420; i++) {
    movePort(port, i / 10);
    expect(line.position.equals(car.position)).toBe(true);
    expect(line.position.y - line.scale.y).toBeCloseTo(crate.position.y);
    bounds.setFromObject(crate);
    const {x,y,z} = crate.position;
    if (i === 0 || i === 210 || i === 420) {
      cast.set(new THREE.Vector3(x, y, z), new THREE.Vector3(0,-1,0));
      const deck = cast.intersectObject(fixed)[0];
      expect(deck.point.y).toBeCloseTo(bounds.min.y);
      expect(skin.inside(x, i === 210 ? 299.9 : 319.9, z)).toBe(true);
    } else if (z > -57.14 + .001 && z < -42.45 - .001) {
      expect(bounds.min.y).toBeGreaterThan(332);
    }
  }
});

const trainViews = [
  { ...KITE.roof, y: KITE.roof.y + 1.65 }, { ...KITE.roof, y: KITE.roof.y + 2.65 },
  { x: 74.45, y: 334.67, z: -57.8 }, KITE.sky,
];

it('keeps the whole bend in sight from the roof, the shutter and the second kite', () => {
  const skin = new Skin();
  for (const from of trainViews) {
    for (let x = -6; x <= 16; x++) {
      const z = KITE.frame.z + Math.min(0, x - 6) * 18.6 / 22;
      for (let i = 0; i <= 400; i++) {
        const t = i / 400;
        if (skin.inside(from.x + (x - from.x) * t, from.y + (264 - from.y) * t, from.z + (z - from.z) * t))
          throw new Error(`train at ${x} obscured from ${from.y} m at ${t}`);
      }
    }
  }
});

it('keeps the new galleries and long girders clear of the shutter and umbrella flight', () => {
  const faces: Face[] = [], cast = new THREE.Raycaster();
  new Skin().each(f => faces.push(f));
  for (const phone of [true, false]) {
    const mesh = framing(faces, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), phone);
    const sight = (from: THREE.Vector3, to: THREE.Vector3) => {
      cast.far = from.distanceTo(to);
      cast.set(from, to.sub(from).normalize());
      const hit = cast.intersectObject(mesh)[0];
      if (hit) throw new Error(`Blocked by overhead steelwork at ${hit.point.toArray()}`);
    };
    for (const from of trainViews) for (let x = -6; x <= 16; x++) {
      const z = KITE.frame.z + Math.min(0, x - 6) * 18.6 / 22;
      sight(new THREE.Vector3(from.x, from.y, from.z), new THREE.Vector3(x, 264, z));
    }
    for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 12) {
      const x = 65 + 2.4 * Math.cos(angle), z = -52.9 + 2.4 * Math.sin(angle);
      sight(new THREE.Vector3(x, 262, z), new THREE.Vector3(x, 334.5, z));
    }
    sight(new THREE.Vector3(72, 331.65, -54.57), new THREE.Vector3(57.5, 497, 12.5));
  }
});

it('opens Siu’s Roof to the sun and the lantern of the Spire', () => {
  const skin = new Skin();
  const {x, y, z} = KITE.roof;
  for (let h = 1; y + h < 500; h += .25) {
    expect(skin.inside(x - h * .543, y + h, z + h * .197)).toBe(false);
    if (h < 158) expect(skin.inside(x - h * 14.5 / 167, y + h, z + h * 67 / 167)).toBe(false);
  }
  expect(skin.inside(57.5, 497, 12.5)).toBe(true);
});

it('keeps the first street well open beyond the real bridge', () => {
  const skin = new Skin();
  for (let d = 0; d < 138; d += .25)
    expect(skin.inside(-104 + d, 250.23 + 1.8 * d, -28.12)).toBe(false);
});

it('runs the goods cage between the bridge roof and the flats on both tiers', () => {
  for (const phone of [true, false]) {
    const { lift, fixed } = highStreet(new THREE.MeshBasicMaterial(), phone);
    lift.position.set(-56.35, 0, -26.16);
    const box = new THREE.Box3().setFromObject(lift);
    expect(box.min.x).toBeGreaterThan(-58.5 + 1.75);
    expect(box.max.x).toBeLessThan(-55.8);
    const positions = fixed.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      if (x > -90 && x < -72 && z > -38 && z < -22 && y < 284) throw new Error('piece intrudes on Pigeon Roofs');
    }
    const heights = Array.from({ length: 351 }, (_, i) => liftHeight(i / 10));
    expect(heights[0]).toBe(heights.at(-1));
    expect(Math.min(...heights) + box.min.y).toBeGreaterThan(260);
    expect(Math.max(...heights) + box.max.y).toBeLessThan(292);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(28);
  }
});

it('keeps the moving passenger camera below the departure boards', () => {
  const index = PLATFORMS.findIndex(s => s.district === 'square');
  const roof = new THREE.Mesh(platform(PLATFORMS[index], index), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const cast = new THREE.Raycaster();
  cast.far = 1.5;
  const cam = new THREE.PerspectiveCamera(66, 1.69, .05, 200);
  cam.rotation.set(-.22, -2.49, 0, 'YXZ');
  for (let x = -26; x < -19; x += .1) {
    cam.position.set(x, 264.23, -16.27);
    cam.updateMatrixWorld();
    for (const u of [-.4, 0, .4]) {
      cast.setFromCamera(new THREE.Vector2(u, 0), cam);
      expect(cast.intersectObject(roof)).toHaveLength(0);
    }
  }
});

it('keeps the moving third-window towel between the sill and the Pigeon Roofs boundary even at full swing', () => {
  const scene=new THREE.Scene(), art=new DayOff(scene,{pencilVisible:false} as Partner);
  const towel = scene.children.find(o=>o.name==='Third window • towel')!;
  const bounds=new THREE.Box3(), sample=new THREE.Box3();
  let low=Infinity, high=-Infinity;
  for(let i=0;i<=1200;i++) {
    art.draw(BLUE_WINDOW,i/20);
    low=Math.min(low,towel.rotation.x);
    high=Math.max(high,towel.rotation.x);
    bounds.union(sample.setFromObject(towel));
  }
  expect(towel.visible).toBe(true);
  expect(high-low).toBeGreaterThan(.075);
  expect(bounds.min.x).toBeGreaterThan(-72);
  expect(bounds.max.x).toBeLessThan(BLUE_WINDOW.x-.335);
});
