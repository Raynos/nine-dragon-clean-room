import { expect, it } from 'vitest';
import { Eyes } from '../src/actors/eyes';
import { RULES } from '../src/combat/data';
import { M } from '../src/metrics';

const look = { yaw: 0, pitch: -.11 }, feet = { x: 2, y: 251, z: 113 };
const contact = { facing: Math.PI, strength: .84, landing: false, side: 'L' } as const;

it('keeps direct aim while the centre of pressure crosses from one planted boot to the next', () => {
  for (const hz of [20,30,60,120]) {
    const a = new Eyes(), b = new Eyes(), dt = 1/hz;
    let low = 0, across = 0, roll = 0;
    for (let i=0; i<hz; i++) {
      if (i === 1) {
        a.stepOn(contact);
        b.stepOn({ ...contact, side: 'R' });
      }
      const turn = { yaw: i > hz/2 ? Math.PI : 0, pitch: -.24 };
      a.step(dt,feet,turn,true,1.6,1);
      b.step(dt,feet,turn,true,1.6,1);
      expect(a.look).toEqual(turn);
      low = Math.max(low, feet.y+RULES.eyeHeight-a.eye.y);
      across = Math.max(across, b.eye.x-a.eye.x);
      roll = Math.max(roll,a.roll-b.roll);
    }
    expect(across).toBeGreaterThan(.012);
    expect(across).toBeLessThan(.03);
    expect(low).toBeGreaterThan(.008);
    expect(low).toBeLessThan(.022);
    expect(roll).toBeGreaterThan(.003);
    expect(roll).toBeLessThan(.015);
    expect(Math.abs(b.eye.x-a.eye.x)).toBeLessThan(.0002);
  }
});

it('smooths a market step, follows a rising deck without drag and cuts cleanly after a fall', () => {
  const c = new Eyes(), dt = 1/30;
  c.step(dt,feet,look,true,1.6,0);
  const high = { ...feet, z: 112.8, y: 251.19 };
  const y = high.y + RULES.eyeHeight;
  c.step(dt,high,look,true,1.6,0);
  expect(c.eye.y).toBeLessThan(y-.05);
  expect(c.eye.y).toBeGreaterThan(y-.14);
  for (let i=0; i<10; i++) c.step(dt,high,look,true,1.6,0);
  expect(c.eye.y).toBeCloseTo(y,3);
  const lift = { ...high, y: high.y+.22 };
  c.step(dt,lift,look,true,1.6,0);
  expect(c.eye.y).toBeCloseTo(y+.22,3);
  c.stepOn(contact);
  c.step(dt,lift,look,true,1.6,1);
  c.step(dt,{ ...feet, y: 125 },look,false,1.6,1);
  expect(c.eye).toEqual({ ...feet, y: 125+RULES.eyeHeight });
  expect(c.roll).toBe(0);
});

it('keeps even the far corner of the near plane inside the player on the way down a stair', () => {
  for (const aspect of [.46,1,1.6,2.4,4.5]) {
    const c = new Eyes();
    for (let i=0; i<=120; i++) {
      const p = { x: feet.x, y: feet.y-.19*Math.floor(i/3), z: feet.z-.13*i };
      if (i%3 === 0) c.stepOn({ ...contact, landing: i === 60 });
      c.step(1/30,p,look,true,aspect,1);
      const far = Math.tan(c.fov*Math.PI/360);
      const ball = c.near*Math.hypot(1,far,far*aspect);
      const dy = Math.max(0,c.eye.y-p.y-M.bodyRadius-2*M.bodyHalfHeight);
      expect(Math.hypot(c.eye.x-p.x,dy,c.eye.z-p.z)+ball).toBeLessThan(M.bodyRadius);
      expect(c.near).toBeGreaterThan(.012);
    }
    expect(c.hero).toBe(false);
    c.step(1/30,feet,look,true,aspect,0);
    c.stepOn(contact);
    c.step(1/30,feet,look,true,aspect,0);
    expect(c.eye).toEqual({ ...feet,y:feet.y+RULES.eyeHeight });
    expect(c.roll).toBe(0);
  }
});

it('pivots ahead of the collar on a full look down, even on descending steps', () => {
  for (const aspect of [.46,1.6,4.5]) {
    const c = new Eyes();
    for (let i=0;i<72;i++) {
      const yaw = i*Math.PI/18;
      const p = { x:0, y:feet.y-Math.floor(i/3)*.188, z:i*.1 };
      if (i%3 === 0) c.stepOn(contact);
      c.step(1/30,p,{ yaw,pitch:-1.35 },true,aspect,1);
      const dx = c.eye.x-p.x, dz = c.eye.z-p.z;
      expect(-dx*Math.sin(yaw)-dz*Math.cos(yaw)).toBeGreaterThan(.18);
      const dy = Math.max(0,c.eye.y-p.y-M.bodyRadius-2*M.bodyHalfHeight);
      const edge = Math.tan(c.fov*Math.PI/360);
      expect(c.near).toBeGreaterThan(.012);
      expect(Math.hypot(dx,dy,dz)+c.near*Math.hypot(1,edge,edge*aspect)).toBeLessThan(M.bodyRadius);
    }
  }
});
