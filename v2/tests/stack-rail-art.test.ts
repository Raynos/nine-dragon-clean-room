// Check the drawn line against real kinematic cars. A moved door, platform
// or bearing can make a solid ride look unsafe even when the physics passes.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Ride } from '../src/core/rides';
import { Track } from '../src/core/track';
import { CARS, DOOR, HALF, PITCH } from '../src/course/car-plan';
import { hoist } from '../src/cityscape/hoist';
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
    for (const h of hangers) {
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
