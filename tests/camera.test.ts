// The camera is never inside a solid and never past a wall, in alleys of 1.5 to 3 m, at any angle, shaken or
// not, in both window shapes. Boxes and meshes, upright and leaning.
import { beforeAll, describe, expect, it } from 'vitest';
import RAPIER from '@dimforge/rapier3d-compat';
import { FOV_TALL, FOV_WIDE, NEAR, SpringCamera } from '../src/actors/camera';
import type { Vec } from '../src/core/hook';
import { G_PLATFORM, G_WORLD, groups, Physics, turn } from '../src/core/physics';
import { Place } from '../src/core/place';
import { insideMesh, lineClear } from '../src/core/never-stuck';
import { buildCourse, type Course } from '../src/course/course';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';

const SOLID = groups(0xffff, G_WORLD | G_PLATFORM);
const WIDE = 1440 / 900, TALL = 402 / 874;
/** the whole near plane, plus a hair: anything closer than this shows through the lens */
const SEEN = M.lensRadius - 0.005;

/** what is wrong with this lens, if anything. (While it comes in through a wall, that wall is cut away: then he must be seen from where the picture begins.) */
function wrongWith(phys: Physics, cam: SpringCamera, feet: Vec): string | null {
  const neck = { x: feet.x, y: feet.y + M.bodyRadius + 2 * M.bodyHalfHeight, z: feet.z };
  return cam.behind ? (lineClear(RAPIER, phys.world, neck, cam.begins(neck), SOLID, new Set()) ? null : 'behind a wall') : fault(phys, cam.eye, feet, cam.near);
}
function fault(phys: Physics, eye: Vec, feet: Vec, near = NEAR): string | null {
  const w = phys.world;
  if (w.intersectionWithShape(eye, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball((SEEN * near) / NEAR), undefined, SOLID)) return 'in a solid';
  if (insideMesh(RAPIER, w, eye.x, eye.y, eye.z, SOLID)) return 'inside a mesh';
  // and it sees the hero: from the neck to the shoulder to the lens there is no wall (the path is bent, so
  // judge from the point beside the hero at the lens's own side)
  const neck = { x: feet.x, y: feet.y + M.bodyRadius + 2 * M.bodyHalfHeight, z: feet.z };
  if (!lineClear(RAPIER, w, neck, eye, SOLID, new Set())) return 'behind a wall';
  return null;
}

it('the lens ball holds the whole near plane at any window shape', () => {
  for (const aspect of [0.4, TALL, 1, WIDE, 2.4]) {
    const h = NEAR * Math.tan((((aspect < 1 ? FOV_TALL : FOV_WIDE) + 12) * Math.PI) / 360);
    expect(Math.hypot(NEAR, h, h * aspect)).toBeLessThan(SEEN);
  }
});

describe('in the course alleys', () => {
  let place: Place, course: Course;
  beforeAll(async () => { course = buildCourse(); place = new Place(await Physics.create(), course); });

  it('every stand, every turn, every tilt: no lens in a solid or behind a wall', () => {
    let n = 0;
    for (const { width, from, to } of course.alleys) {
      const room = width / 2 - M.bodyRadius - M.bodySkin;
      // along both legs, in the kink and at the blind end; in the middle and hard against either wall
      const spots: Vec[] = [];
      for (const s of [-room, 0, room]) {
        for (const z of [0, -5, to.z]) spots.push({ x: from.x + s, y: from.y, z });
        for (const x of [from.x + 3, to.x + room]) spots.push({ x, y: to.y, z: to.z + s });
      }
      for (const feet of spots) for (const aspect of [WIDE, TALL]) for (const shake of [0, 1]) {
        for (let yaw = 0; yaw < 24; yaw++) for (const pitch of [-1.35, -0.7, -0.08, 0.5, 1.3]) {
          const cam = new SpringCamera(place.phys);
          cam.yaw = (yaw / 24) * Math.PI * 2; cam.pitch = pitch;
          // long enough for the arm to let all the way out
          for (let i = 0; i < 3; i++) { if (shake) cam.shake(1); cam.update(0.4, feet, aspect); }
          n++;
          const f = fault(place.phys, cam.eye, feet);
          if (f) throw new Error(`${f}: alley ${width} m, feet ${JSON.stringify(feet)}, yaw ${cam.yaw.toFixed(2)}, pitch ${pitch}, aspect ${aspect.toFixed(2)}, shake ${shake}, eye ${JSON.stringify(cam.eye)}`);
        }
      }
    }
    expect(n).toBe(3 * 15 * 2 * 2 * 24 * 5);
  });

  it('running the alley with the camera whipped round and shaken, every frame', () => {
    for (const { from, to } of course.alleys) for (const [aspect, skip] of [[WIDE, 1], [TALL, 2]] as const) {
      const b = new Bot(place, from), cam = new SpringCamera(place.phys);
      let turnEnd = false, frames = 0;
      for (let i = 0; i < 600; i++) {
        const p = b.hero.pos;
        turnEnd ||= p.z < to.z + 0.4;
        b.stick(turnEnd ? 1 : 0, turnEnd ? 0 : -1);
        b.tick();
        if (i % skip) continue;
        if (i % 90 === 0) cam.shake(0.8);
        cam.turn(Math.sin(i * 0.031) * 0.16 * skip, Math.cos(i * 0.047) * 0.04 * skip);
        cam.update(M.tick * skip, p, aspect, { facing: b.hero.facing, speed: Math.hypot(b.hero.vel.x, b.hero.vel.z) });
        frames++;
        expect(wrongWith(place.phys, cam, p)).toBeNull();
      }
      expect(b.hero.pos.x).toBeGreaterThan(to.x - 0.5); // it did run the whole alley
      expect(frames).toBe(600 / skip);
      b.remove();
    }
  });
});

describe('the arm', () => {
  it('opens to its whole length in the open, with the shoulder offset', async () => {
    const { phys } = await rig();
    const cam = new SpringCamera(phys), feet = { x: 0, y: 50, z: 0 };
    cam.pitch = 0;
    for (let i = 0; i < 300; i++) cam.update(M.tick, feet, WIDE);
    expect(cam.arm).toBeCloseTo(M.boomWide, 2);
    expect(cam.eye.x).toBeCloseTo(M.shoulderWide, 2);
    expect(cam.heroShown).toBe(true);
  });

  it('pulls in the same frame a wall appears behind, and closer than any set minimum', async () => {
    const p = await rig([box(0, 53, 10, 10, 3, 0.2)]);
    const cam = new SpringCamera(p.phys);
    cam.pitch = 0;
    for (let i = 0; i < 300; i++) cam.update(M.tick, { x: 0, y: 50, z: 0 }, WIDE);
    const feet = { x: 0, y: 50, z: 9.8 - M.bodyRadius - M.bodySkin }; // back against the wall, at once
    cam.update(M.tick, feet, WIDE);
    expect(fault(p.phys, cam.eye, feet)).toBeNull();
    expect(cam.arm).toBeLessThan(0.2);
    expect(cam.heroShown).toBe(false);
  });

  it('stays out of meshes, leaning walls and a low ceiling', async () => {
    const lean = { ...box(1.6, 53, 0, 0.2, 4, 12), rot: turn('z', 0.35) };
    const p = await rig([lean, box(-1.2, 53, 0, 0.2, 4, 12), box(0, 52.1, -6, 4, 0.2, 5)]);
    // a wall of triangles across the back, seen from either face
    p.phys.addStatic([], { verts: [-4, 50, 4, 4, 50, 4, 4, 56, 4, -4, 56, 4], idx: [0, 1, 2, 0, 2, 3] });
    p.phys.refreshQueries();
    for (const z of [3.5, 1, -5]) for (let yaw = 0; yaw < 32; yaw++) for (const pitch of [-1, 0, 1]) for (const aspect of [WIDE, TALL]) {
      const cam = new SpringCamera(p.phys), feet = { x: -0.4, y: 50, z };
      cam.yaw = (yaw / 32) * Math.PI * 2; cam.pitch = pitch;
      cam.shake(1);
      cam.update(1, feet, aspect);
      expect(fault(p.phys, cam.eye, feet)).toBeNull();
    }
  });

  it('does not pop: standing turned slowly in a 2 m alley, the arm moves smoothly out', async () => {
    const p = await rig([box(-1.2, 53, 0, 0.2, 3, 12), box(1.2, 53, 0, 0.2, 3, 12)]);
    const cam = new SpringCamera(p.phys), feet = { x: 0, y: 50, z: 0 };
    cam.yaw = Math.PI / 2;
    cam.update(1, feet, WIDE);
    for (let i = 0; i < 400; i++) {
      const was = cam.arm;
      cam.turn(0.01, 0);
      cam.update(M.tick, feet, WIDE);
      expect(cam.arm - was).toBeLessThan(0.4); // out, eased
    }
  });
});

it.each([TALL,WIDE])('keeps a held direction when a train or wall is close behind at aspect %f', async aspect => {
  const {phys} = await rig([box(0,2,.88,2.8,5,.14)]);
  const feet = {x:0,y:.03,z:0}, forward = {x:0,y:1}, resting = {x:0,y:0};
  for(const hz of [30,60]) {
    const cam = new SpringCamera(phys);
    cam.turn(cam.yaw,cam.pitch+.16);
    // Turn to face the stairs, pause, then push into a collision. Input
    // stays live even at zero speed. A high angle may still clear the head.
    for(let i=0; i<hz*4; i++) {
      cam.update(1/hz,feet,aspect,undefined,i<hz*.66?resting:forward);
      expect(cam.yaw).toBeCloseTo(0,9);
    }
    // Left alone it stays turned as he was: it only comes higher and closer, until he no longer fills it.
    for(let i=0; i<hz*3; i++) { cam.update(1/hz,feet,aspect,undefined,resting); expect(cam.yaw).toBeCloseTo(0,9); expect(cam.look.yaw).toBeCloseTo(0,2); }
    expect(cam.heroShown).toBe(true);
    // Walking on from there leads where the picture looks.
    for(let i=0; i<hz; i++)cam.update(1/hz,feet,aspect,undefined,{x:-.35,y:.04});
    expect(cam.yaw).toBeCloseTo(0,9);
  }
});

it.each([30, 60])('starts moving off the right shoulder before a post cuts the view at %i Hz', async hz => {
  // The inside of the post is still 80 cm away when the Courier draws
  // level. There is room to centre the lens without hitting the post.
  const { phys } = await rig([box(1, 2, 0, .2, 2, .24)]);
  const cam = new SpringCamera(phys), dt = 1 / hz;
  const stick = { x: 0, y: 1 };
  for (let i = 0; i < 2 * hz; i++) cam.update(dt, {x:0,y:.02,z:2}, WIDE, undefined, stick);
  expect(cam.shoulder.x).toBeCloseTo(M.shoulderWide, 2);
  let centre = Infinity, fastest = 0;
  for (let i = 0; i <= hz * 2; i++) {
    const feet = {x:0, y:.02, z:2 - i * 2 * dt};
    const before = cam.shoulder.x;
    cam.update(dt, feet, WIDE, undefined, stick);
    fastest = Math.max(fastest, Math.abs(cam.shoulder.x - before) / dt);
    centre = Math.min(centre, Math.abs(cam.shoulder.x));
    expect(cam.heroShown).toBe(true);
    expect(cam.yaw).toBe(0);
    expect(fault(phys, cam.eye, feet)).toBeNull();
  }
  expect(centre).toBeLessThan(.1);
  expect(fastest).toBeLessThanOrEqual(M.runSpeed / 2 + .001);
  expect(cam.shoulder.x).toBeCloseTo(M.shoulderWide, 1);
});
