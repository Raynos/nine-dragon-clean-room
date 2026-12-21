// Check the drawn line against real kinematic cars. A moved door, platform
// or bearing can make a solid ride look unsafe even when the physics passes.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Ride } from '../src/core/rides';
import { Track } from '../src/core/track';
import { CARS, DOOR, HALF, PITCH } from '../src/course/car-plan';
import { Skin } from '../src/cityscape/faces';
import { hoist } from '../src/cityscape/hoist';
import { platformLight, HOOD } from '../src/cityscape/platform-light';
import { Carriage } from '../src/cityscape/train';
import { platform, viaduct } from '../src/cityscape/viaduct';
import { FLOORS, height } from '../src/ground/atlas';
import { stackRail } from '../src/ground/stack-rail';
import { Bot, rig } from './bot';
import { RACK, rackHook, rackRide } from '../src/places/stack/rack';
import { StackCity } from '../src/ground/stack';
import { M } from '../src/metrics';

const spec = stackRail(), track = new Track(spec.corners, false, spec.radius);

describe('the through train as drawn', () => {
  it('keeps the light under the middle door on approach, at rest and in reverse', () => {
    const p = spec.platforms.find(p => p.district === 'station')!;
    const lamp = platformLight(p);
    const car = new THREE.Group(), eye = {x:p.wait[0],y:p.wait[1]+1.6,z:p.wait[2]};
    const at = track.nearest({x:p.at[0],y:p.at[1],z:p.at[2]}).s;
    const follow = (offset: number) => {
      const pt = track.at(at + offset);
      car.position.set(pt.x,pt.y,pt.z);
      car.rotation.y = Math.atan2(pt.dx,pt.dz);
      lamp.follow(car,eye);
      return [lamp.lamp.x,lamp.lamp.y,lamp.lamp.z,lamp.lamp.power];
    };
    const a = follow(5), b = follow(0);
    expect(lamp.beam.y).toBeCloseTo(p.at[1]+HOOD.y);
    expect(b[0]).toBeCloseTo(p.at[0]);
    expect(b[2]).toBeGreaterThan(p.at[2]+p.edge);
    expect(b[2]+lamp.lamp.radius).toBeLessThan(p.at[2]+p.edge+p.canopy.width);
    expect(b[3]).toBeGreaterThan(0);
    expect(follow(0)).toEqual(b);
    expect(follow(5)).toEqual(a);
    expect(a[0]).toBeCloseTo(b[0]-5);
    follow(26);
    expect(lamp.lamp.power).toBe(0);
    expect(lamp.beam.z).toBe(0);
    follow(0);
    lamp.follow(car,{x:-104,y:251,z:-28.5});
    expect(lamp.lamp.power).toBe(0);
  });

  it('keeps the platform faces on the correct side at the real curved stops', () => {
    expect(spec.platforms).toHaveLength(4);
    for (const [i, p] of spec.platforms.entries()) {
      const { s, off } = track.nearest(spec.stops[i].at);
      expect(off).toBeLessThan(0.01);
      const { dx, dz } = track.at(s);
      const outward = p.sideX * dz - p.sideZ * dx;
      expect(outward).toBeCloseTo(p.door === 0 ? 1 : -1, 5);
      const canopy = platform(p, i);
      expect(canopy.boundingBox!.max.y - p.at[1]).toBeLessThan(p.floor.h);
      for (const d of [-PITCH, 0, PITCH]) {
        const { x, y, z } = track.at(s + d);
        expect(Math.abs(y - p.at[1])).toBeLessThan(0.02);
        const depth = Math.abs((x - p.at[0]) * p.sideX + (z - p.at[2]) * p.sideZ);
        expect(depth).toBeLessThan(0.05);
      }
      canopy.dispose();
    }
  });

  it('supports the beam over walkable routes and clears all four car stops', () => {
    const { geometry, piers, hangers } = viaduct(spec, track);
    expect(geometry.boundingBox!.isEmpty()).toBe(false);
    expect(hangers.length).toBeGreaterThan(0);
    const chain = [0, ...piers.map((p) => p.s), ...hangers.map((p) => p.s), track.length].sort((a, b) => a - b);
    expect(Math.max(...chain.slice(1).map((s, i) => s - chain[i]))).toBeLessThan(30);
    const skin = new Skin();
    expect(piers.filter(p => p.street?.id === 'S2' && p.street.z < -17)).toHaveLength(3);
    for (const {s, base, street} of piers) {
      const p = track.at(s);
      if (street) {
        const f = FLOORS.find(f => f.id === street.id)!;
        const [a,b,c,d] = f.floor;
        expect(Math.min(street.x-a, b-street.x, street.z-c, d-street.z)).toBeGreaterThanOrEqual(.52);
        expect(base).toBeCloseTo(height(f, street.x, street.z));
        expect(street.cap + .4).toBeGreaterThan(p.y - 1.87);
      } else {
        for (const i of [-1,1]) for (const j of [-1,1])
          expect(skin.inside(p.x+i, base-.01, p.z+j)).toBe(true);
      }
    }
    for (const h of hangers) {
      for (const i of [-.85,.85]) for (const j of [-.85,.85])
        expect(skin.inside(h.x+i, h.top+.01, h.z+j)).toBe(true);
      const p = track.at(h.s);
      expect(h.top).toBeGreaterThan(p.y + 4.5);
      expect(Math.hypot(h.x - p.x, h.z - p.z)).toBeCloseTo(4.35);
    }
    const hit = new Set<string>();
    for (let s = 0; s <= track.length; s += 0.25) {
      const p = track.at(s);
      for (const f of FLOORS) {
        const [x0, x1, z0, z1] = f.floor;
        if (x0 > p.x + 2 || x1 < p.x - 2 || z0 > p.z + 2 || z1 < p.z - 2) continue;
        for (let t = -HALF.x; t <= HALF.x; t += 0.25) {
          const x = p.x + t * p.dz, z = p.z - t * p.dx;
          if (x < x0 || x > x1 || z < z0 || z > z1) continue;
          const d = p.y - height(f, x, z);
          if (d < 2.05 + 3.4 && d > -3.2) hit.add(f.id);
        }
      }
    }
    expect([...hit]).toEqual([]);
    geometry.dispose();
  });

  it('slides each leaf with its own car, including an interrupted close', async () => {
    const place = await rig(), r = new Ride(place.phys, spec);
    const scene = new THREE.Scene(), paint = new THREE.MeshBasicNodeMaterial();
    const fleet = CARS.map((_, i) => new Carriage(scene, paint, i, i % 2 === 0));
    for (const [k, p] of spec.platforms.entries()) {
      r.load({ at: spec.stops[k].id, reached: [], shut: [] });
      for (const [i, car] of fleet.entries()) {
        for (const amount of [0, 0.5, 1, 0.31, 0.68]) {
          r.doorAt[i].fill(0);
          r.doorAt[i][p.door] = amount;
          car.update(r, spec.stops[k].at, 1);
          car.group.updateMatrixWorld();
          const doors = car.group.children.filter((m) => m.name === 'Sliding leaf');
          expect(doors).toHaveLength(4);
          for (const [j, leaf] of doors.entries()) {
            const open = Math.floor(j / 2) === p.door ? amount : 0;
            expect(Math.abs(leaf.position.z)).toBeCloseTo(DOOR.half * (0.5 + open), 5);
            const a = leaf.getWorldPosition(new THREE.Vector3());
            const out = p.sideX * (a.x - p.at[0]) + p.sideZ * (a.z - p.at[2]);
            expect(out + 0.041).toBeLessThan(HALF.x + 0.12);
            if (open > 0) expect(out).toBeGreaterThan(HALF.x);
          }
        }
      }
    }
  });

  it('draws one shell and one set of moving doors from the street, with the same surfaces on boarding', async () => {
    const place = await rig(), r = new Ride(place.phys, spec);
    r.load({ at: spec.stops[0].id, reached: [], shut: [] });
    const front = new THREE.Layers();
    for (const phone of [true, false]) {
      const scene = new THREE.Scene(), paint = new THREE.MeshBasicNodeMaterial();
      for (let i=0; i<CARS.length; i++) {
        const car = new Carriage(scene, paint, i, phone);
        const base = car.group.children[0] as THREE.Mesh;
        const leaves = car.group.getObjectByName('Sliding doors') as THREE.InstancedMesh;
        const singles = car.group.children.filter(m=>m.name==='Sliding leaf');
        const sides = car.group.children.filter(m=>m.name==='Window side') as THREE.Mesh[];
        const lid = car.group.getObjectByName('Roof and straps') as THREE.Mesh;
        const eye = new THREE.Vector3().copy(r.cars[i].pose);
        eye.y += 1.5;
        function draw(aboard: boolean) {
          r.aboard=aboard ? i : null;
          car.update(r,eye,1);
          scene.updateMatrixWorld();
          return car.group.children.filter(m=>m.visible && m.layers.test(front));
        }
        for(const gap of [0, .1, .7, 1, .4, 0]) {
          // Change both sides independently, including while the player is in the car.
          r.doorAt[i][0] = gap;
          r.doorAt[i][1] = 1-gap;
          const outside = draw(false);
          expect(outside).toHaveLength(i===2 ? 3 : 2);
          expect(outside.includes(leaves)).toBe(true);
          const count = base.geometry.drawRange.count;
          const version = leaves.instanceMatrix.version;
          draw(false);
          expect(leaves.instanceMatrix.version).toBe(version);
          for(const [j,leaf] of singles.entries()){
            const m=new THREE.Matrix4();
            leaves.getMatrixAt(j,m);
            expect(m.elements.map(v=>Math.fround(v))).toEqual(leaf.matrix.elements.map(v=>Math.fround(v)));
            expect(leaves.boundingSphere!.containsPoint(leaf.position)).toBe(true);
          }
          const seated = draw(true);
          expect(seated.includes(leaves)).toBe(false);
          expect(singles.every(m=>seated.includes(m))).toBe(true);
          const roofAndSides = [lid,...sides];
          let at = base.geometry.drawRange.count;
          for(const piece of roofAndSides){
            const g=piece.geometry;
            expect(seated.includes(piece)).toBe(true);
            expect(g.getAttribute('position')).toBe(base.geometry.getAttribute('position'));
            expect(g.index!.array.buffer).toBe(base.geometry.index!.array.buffer);
            expect(g.index!.array.byteOffset).toBe(at * g.index!.array.BYTES_PER_ELEMENT);
            at+=g.drawRange.count===Infinity ? g.index!.count : g.drawRange.count;
          }
          expect(at).toBe(count);
          r.doorAt[i].fill(gap);
          draw(true);
        }
      }
    }
  });

  it('keeps both gangways and cabs clear of a following lens while leaving the floor and the far partition', async () => {
    const place = await rig(), r = new Ride(place.phys,spec);
    const scene = new THREE.Scene(), paint = new THREE.MeshBasicNodeMaterial();
    paint.side = THREE.DoubleSide;
    const cars = CARS.map((_, i) => new Carriage(scene,paint,i,i===1));
    function view(eye: THREE.Vector3, feet: THREE.Vector3) {
      for(const car of cars) car.update(r,eye,1,feet);
      scene.updateMatrixWorld();
    }
    function hits(eye: THREE.Vector3, target: THREE.Vector3) {
      const delta=target.clone().sub(eye), len=delta.length();
      const ray=new THREE.Raycaster(eye,delta.normalize(),0,len);
      return ray.intersectObjects(scene.children,true).filter(h=>h.object.visible).map(h=>h.object.name);
    }
    // Recreate a camera pushed behind the cab and looking back at a
    // coupling between two different cars. Draw in both track directions.
    const shots = [
      [2,-.32,1.7,.44,2.41,-3.86],[2,.31,.4,-.51,2.14,-4.94],
      [1,.03,.8,1.28,2.18,-4.64],[0,.1,-1.8,.1,2.38,-6.71],
      [1,0,-3.19,-.16,2.7,-8.5],[1,.06,2.67,.25,2.19,7.91],
      [0,.12,-1.6,-.64,2.47,3.52],[0,.14,-1.26,-.46,2.29,4.87],
    ];
    let originallyBlocked=0;
    for(const stop of spec.stops) {
      r.load({at:stop.id,reached:[],shut:[]});
      for(const [i,dx,dz,x,y,z] of shots) {
        const car = r.cars[i].pose;
        const point = (x:number,y:number,z:number) => new THREE.Vector3(x,y,z)
          .applyQuaternion(new THREE.Quaternion().copy(car.rot)).add(car);
        const eye = point(x,y,z), feet = point(dx,.03,dz), face = point(dx,1.49,dz);
        r.aboard=i;
        view(eye,feet);
        if (i === 0) expect(cars[0].driverVisible).toBe(z < 0);
        expect(hits(eye,face),[stop.id,i,z].join(' ')).toEqual([]);
        expect(hits(face,point(dx,-.15,dz)).length).toBeGreaterThan(0);
        // The wall ahead, not the one between the camera and the
        // Courier, must still be present.
        expect(hits(point(.72,.82,0),point(.72,.82,-Math.sign(z)*5)).length).toBeGreaterThan(0);
        r.aboard=null;
        view(eye,feet);
        expect(cars[0].driverVisible).toBe(true);
        if(hits(eye,face).length) originallyBlocked++;
        const body=cars[i].group.children[0] as THREE.Mesh;
        expect(body.geometry.drawRange).toEqual({start:0,count:body.geometry.index!.count});
      }
    }
    // Three of the eight angles per stop used to hit solid trim even
    // on the exact centre ray. The others cover the edges of the frame.
    expect(originallyBlocked).toBe(3*spec.stops.length);
  });

  it('wedges only the rear platform threshold until the jam releases', async () => {
    const place = await rig(), r = new Ride(place.phys, spec);
    const k = spec.platforms.findIndex(p => p.district === 'station'), p = spec.platforms[k];
    const rear = new Carriage(new THREE.Scene(), new THREE.MeshBasicNodeMaterial(), 2, false);
    const wedge = rear.group.getObjectByName('Seized tread')!;
    const bot = new Bot(place, { x: 1, y: 50.05, z: 0 });
    r.load({ at: spec.stops[k].id, reached: [], shut: [] });
    expect(wedge.visible).toBe(false);
    expect(r.jamDoor(2, p.door)).toBe(true);
    for (let i = 0; i < 70; i++) { r.tick(bot.hero); place.phys.step(); }
    rear.update(r, spec.stops[k].at, 1);
    rear.group.updateMatrixWorld();
    expect(r.doorAt[2][p.door]).toBeCloseTo(0.35);
    expect(wedge.visible).toBe(true);
    const a = wedge.getWorldPosition(new THREE.Vector3());
    expect(p.sideX * (a.x - p.at[0]) + p.sideZ * (a.z - p.at[2])).toBeCloseTo(HALF.x + 0.026, 4);
    expect(rear.group.getObjectByName('Rear inspection hatch')!.position.z).toBe(-2.6);
    r.releaseDoor();
    rear.update(r, spec.stops[k].at, 1);
    expect(wedge.visible).toBe(false);
  });
});

describe('Goods Yard laundry rack', () => {
  it('leaves an opening at rider height between the hanging shirts on both rails', () => {
    for (const phone of [true,false]) {
      const {g}=hoist(rackRide(),phone)!;
      g.updateMatrixWorld(true);
      const ray=new THREE.Raycaster(),p=new THREE.Vector3(),d=new THREE.Vector3();
      for(const side of [0,1])for(const offset of [-.69,0,.69])for(const y of [1.28,1.65,1.94]) {
        p.set(side?1.97:offset,y,side?offset:-1.97);
        d.set(side?-1:0,0,side?0:1);
        ray.set(p,d);
        ray.far=1.97;
        expect(ray.intersectObject(g,true),JSON.stringify({side,offset,y})).toHaveLength(0);
      }
    }
  });

  it('fits the full drop ladder, a standing body and the step across its opening', async () => {
    const b = new StackCity().builds.get('dragon-gate-square')!;
    const { phys } = await rig(b.parts.filter((p) => !p.soft));
    const x = RACK.foot[0], z = -38.6;
    expect(phys.sweepBall(M.bodyRadius, x, 250.34, z, 0, 1, 0, 15.1)).toBe(15.1);
    expect(phys.sweepBall(M.bodyRadius, x, 264.35, z, 0, 0, 1, 1.6)).toBe(1.6);
  });

  it('hooks from the crank, rides past the overhanging loft and steps off through the roof rail', async () => {
    const b = new StackCity().builds.get('dragon-gate-square')!;
    const place = await rig(b.parts.filter((p) => !p.soft), { anchors: b.anchors });
    const r = new Ride(place.phys, rackRide());
    const bot = new Bot(place, { x: RACK.crank[0], y: 250.08, z: RACK.crank[2] });
    const h = bot.hero, ring = rackHook(h, r);
    const tick = () => {
      h.tick(bot.pad, bot.look);
      r.tick(h);
      place.phys.step();
      bot.pad.now += M.tick;
    };
    const eye = h.eye;
    bot.look.yaw = Math.atan2(eye.x - ring.x, eye.z - ring.z);
    bot.look.pitch = Math.atan2(ring.y - eye.y, Math.hypot(eye.x - ring.x, eye.z - ring.z));
    tick();
    expect(h.hook?.id).toBe(RACK.hookId);
    bot.pad.tap('grapple');
    for (let i = 0; i < 160 && r.aboard === null; i++) tick();
    expect(r.aboard, JSON.stringify(h.pos)).toBe(0);
    for (let i = 0; i < 450 && r.at !== 1; i++) tick();
    expect(r.at, JSON.stringify(h.pos)).toBe(1);
    expect(ring.land.y).toBeCloseTo(264);
    expect(h.pos.y).toBeCloseTo(264, 1);
    bot.stick(0, 1);
    for (let i = 0; i < 70 && h.pos.z < -37; i++) tick();
    expect(h.pos.z).toBeGreaterThan(-37.1);
    expect(h.pos.y).toBeCloseTo(264, 1);
  });
});
