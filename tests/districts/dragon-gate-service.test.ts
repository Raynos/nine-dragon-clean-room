import { expect, it } from 'vitest';
import { DoubleSide, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu';
import { M } from '../../src/metrics';
import { RECIPES } from '../../src/audio/sfx';
import type { Vec } from '../../src/core/hook';
import { card } from '../../src/districts/dragon-gate/card';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { ServiceGate } from '../../src/districts/dragon-gate/service-gate';
import { dress } from '../../src/look/street/dress';
import { Block } from '../../src/look/kit/block';
import type { WallStrike } from '../../src/combat/events';
import { Bits } from '../../src/yard/effects';
import { ring } from '../combat/ring';

const at = { x:-16.96, y:251.55, z:97.7 };
const wall = { at, floor:'wood' as const, normal:{ x:0,y:0,z:1 }, heavy:false };
const far = { x:-17,y:250,z:99 };

it.each([false,true])('builds a walk-in recess with its inner leaf at the collision face, plain %s', plain => {
  const b = new Block({ plain }), parts = dress(PLAN).pieces.flatMap(p=>p.hung);
  const door = parts.find(q=>q.leads==='dragon-gate tea')!;
  const shop = parts.find(q=>q.part==='shop' && Math.abs(q.at[0]+10.47)<.01 && q.at[2]>94 && q.at[2]<98)!;
  b.draw('door', door.at, door.turn, door.ask);
  b.draw('shop', shop.at, shop.turn, shop.ask);
  const material = new MeshBasicMaterial({ side:DoubleSide });
  const mesh = new Mesh(b.walls.build(),material);
  const ray = new Raycaster();
  try {
    expect(b.walls.panes.length).toBeGreaterThan(0);
    for (const pane of b.walls.panes) expect(pane.at[0]).toBeGreaterThan(-11.13);
    expect(b.walls.boards.some(p => p.id==='tea' && p.at[2]>96.38 && p.at[2]<96.53)).toBe(true);
    expect(b.triangles).toBeLessThan(plain ? 1920 : 3910);
    const heights = [250.45,251.11,251.31];
    if (!plain) heights.push(251.679,252.079); // two cut heights on the upper grille
    for (const x of [-11.93,-11.695,-11.47]) for (const y of heights) {
      ray.ray.origin.set(x,y,98.05);
      ray.ray.direction.set(0,0,-1);
      const p = ray.intersectObject(mesh,false)[0]?.point;
      expect(p?.z).toBeGreaterThan(96.51);
      expect(p?.z).toBeLessThan(96.565);
    }
    ray.ray.origin.set(-11.7,251,96.92);
    ray.ray.direction.set(0,-1,0);
    expect(ray.intersectObject(mesh,false)[0]?.point.y).toBeCloseTo(250.09,3);
  } finally { material.dispose(); mesh.geometry.dispose(); }
});

it.each([false,true])('has timber at the two real cuts and leaves both the keeper and the front door free, phone %s', phone => {
  const gate = new ServiceGate(phone), door = dress(PLAN).pieces.flatMap(p=>p.hung).find(q=>q.leads==='dragon-gate tea');
  const material = new MeshBasicMaterial({ side:DoubleSide });
  const leaves = gate.movers.map(mover => {
    const mesh = new Mesh(mover.shape.build(),material);
    mesh.matrixAutoUpdate = false;
    mover.at(0,mesh.matrix);
    mesh.updateMatrixWorld(true);
    return mesh;
  });
  const ray = new Raycaster();
  const hit = (x:number,y:number,z:number,dz:number) => {
    ray.ray.origin.set(x,y,z);
    ray.ray.direction.set(0,0,dz);
    return ray.intersectObjects(leaves,false)[0];
  };
  try {
    expect(door).toBeDefined();
    for (const x of [-16.89,-17.01]) expect(hit(x,251.55,98.05,-1)?.distance).toBeCloseTo(.35,2);
    const slot = hit(-16.452,251.52,98.05,-1);
    expect(slot?.object).toBe(leaves[2]);
    expect(hit(-16.703,251.311,98.05,-1)?.object).toBe(leaves[1]);
    expect(hit(-16.703,251.311,97.741,-1)?.object).toBe(leaves[0]);
    const where = card.spots.tea!.at, who = card.spots['tea-keeper']!.at;
    expect(hit(where.x,251.3,where.z,1)).toBeUndefined();
    expect(who.z-where.z).toBeLessThan(1.6);
    for (let dx=-.6;dx<=.6;dx+=.12)
      expect(hit(door!.at[0]+dx,251.12,door!.at[2]+1,-1)).toBeUndefined();
    expect(gate.movers.reduce((n,m)=>n+m.shape.triangles,0)).toBeLessThan(phone ? 1300 : 1800);
  } finally { for (const m of leaves) m.geometry.dispose(); material.dispose(); }
});

function knock(x:number, heavy:boolean, dt:number) {
  const gate = new ServiceGate(false), arm = new Matrix4(), m = new Matrix4();
  const heard: [string,number,Vec][] = [];
  const p = new Vector3();
  let free = 0, high = 0, t = 0;
  gate.hit({ ...wall, at:{...at,x}, heavy });
  const sound = (id:string,at:Vec) => { heard.push([id,t,at]); };
  for (;t<2;t+=dt) {
    gate.tick(dt,far,sound);
    gate.movers[0]!.at(t,m);
    const edge = p.set(1.06,1.51,0).applyMatrix4(m).z;
    free = Math.max(free,at.z-edge);
    gate.movers[1]!.at(t,arm);
    const y = p.set(0,-.144,0).applyMatrix4(arm).y;
    high = Math.max(high,y-251.312);
    expect(edge).toBeGreaterThan(at.z-.028);
    expect(y).toBeGreaterThan(251.31);
  }
  expect(m.elements[2]).toBeCloseTo(0,4);
  expect(arm.elements[6]).toBeCloseTo(0,3);
  return { free, high, heard };
}

it.each([1/30,M.tick,1/120])('carries a blow to the brass catch and swings the knocker until it hits the board at %d seconds', dt => {
  const hinge = knock(-17.51,false,dt), centre = knock(at.x,false,dt), far = knock(-16.58,true,dt);
  expect(hinge.free).toBeLessThan(centre.free*.5);
  expect(hinge.heard).toHaveLength(0);
  expect(far.high).toBeGreaterThan(centre.high);
  expect(centre.heard.map(e=>e[0])).toEqual(['gate-bolt','gate-knocker']);
  expect(centre.heard[0]![1]).toBeLessThan(.067);
  expect(centre.heard[1]![1]).toBeGreaterThan(.21);
  expect(centre.heard[1]![1]).toBeLessThan(.42);
  const [, , bolt] = centre.heard[0]!, [, , bead] = centre.heard[1]!;
  expect(bolt.x).toBeCloseTo(-16.452,2);
  expect(bead.z).toBeCloseTo(97.74,2);
  expect(bead.y).toBeCloseTo(251.312,2);
  expect(far.heard.at(-1)?.[0]).toBe('gate-settle');
});

it('sends the brass and timber hits to the right surface before listeners hear them, and carries the cut with the hinge', async () => {
  const { fight } = await ring(), gate = new ServiceGate(false), bits = new Bits();
  const heard:string[] = [];
  fight.on(e=>{ if (e.type==='clang' && e.wall) heard.push(e.wall.floor); });
  const listeners = fight.heard, leave = gate.begin({ fight });
  const knock = (x:number,y=at.y):WallStrike => {
    const strike = { ...wall, at:{ ...at,x,y } };
    fight.emit({ type:'clang', wall:strike });
    return strike;
  };
  try {
    const plate = knock(-16.7), bolt = knock(-16.6,251.52);
    const slat = knock(-16.9,251.78), wood = knock(-16.96);
    expect(heard).toEqual(['metal','metal','wood','wood']);
    expect(bolt.at.z-plate.at.z).toBeCloseTo(.038,3);
    expect(plate.score).toBe(false);
    expect(slat.score).toBe(false);
    expect(wood.score).toBeTruthy();
    bits.scrape(wood,250,true,{ along:-.98, up:.2, power:1 });
    const panel = new Matrix4(), local = new Vector3(), visible = new Vector3();
    let moved = 0;
    for (let i=0;i<18;i++) {
      gate.tick(M.tick,far,()=>{});
      gate.movers[0]!.at(0,panel);
      bits.update(M.tick);
      const m = bits.mesh.instanceMatrix;
      visible.set(m.array[16*(bits.mesh.count-2)+12],m.array[16*(bits.mesh.count-2)+13],m.array[16*(bits.mesh.count-2)+14]);
      local.copy(visible).applyMatrix4(panel.invert());
      expect(local.x).toBeCloseTo(.58,4);
      expect(local.z).toBeCloseTo(.006,4);
      moved = Math.max(moved,at.z+.006-visible.z);
    }
    expect(moved).toBeGreaterThan(.012);
    leave();
    expect(fight.heard).toBe(listeners);
    expect(knock(-16.7).floor).toBe('wood');
  } finally {
    bits.mesh.geometry.dispose();
    bits.mesh.dispose();
    fight.phys.world.free();
  }
});

it('sounds the body stop once on a run into the staff door, never on a glance from the shop or by the keeper', () => {
  const gate = new ServiceGate(false), heard:string[] = [];
  gate.hit({ ...wall, normal:{ x:0,y:0,z:-1 } });
  gate.hit({ ...wall, at:{ ...at,x:-16.38 } });
  gate.hit({ ...wall, at:card.spots.tea!.at });
  const run = (x:number) => {
    for (let i=0;i<105;i++) gate.tick(M.tick,{ x,y:250,z:Math.max(98.05,99.05-i*.1) },s=>heard.push(s));
  };
  run(-16);
  expect(heard).toHaveLength(0);
  run(-16.7);
  expect(heard.slice(0,3)).toEqual(['gate-stop','gate-bolt','gate-knocker']);
  expect(heard.filter(id=>id==='gate-stop')).toHaveLength(1);
  for (const id of ['gate-stop','gate-bolt','gate-knocker'] as const) expect(RECIPES[id].fixed).toBe(true);
});
