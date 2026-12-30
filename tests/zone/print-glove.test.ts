import { expect, it } from 'vitest';
import { Group, Mesh, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { indoors } from '../../src/districts/west-market/indoors';
import { Shape } from '../../src/look/parts/shape';
import { dice } from '../../src/look/stand/street';
import { Darkroom } from '../../src/zone/rooms/darkroom';
import { plays, STILL } from '../../src/zone/rooms/hands';
import { bath } from '../../src/zone/rooms/things-to-do';
import { dryingLine } from '../../src/zone/rooms/shell';

const pegs = dryingLine(indoors.find(c => c.id === 'darkroom')!)!.pegs;

async function stage(tall: boolean, aspect: number) {
  const wall = new Group(), pieces = new Map<string,Group>();
  for (const k of Object.keys(bath.parts)) {
    const part = new Group();
    if (k.startsWith('print ')) part.add(new Group());
    pieces.set(k,part);
    wall.add(part);
  }
  const room = new Darkroom(wall,pegs,async () => [{ id: 'a', blob: new Blob() }],{
    canvas: () => ({ getContext: () => ({ fillRect() {}, drawImage() {} }) }) as unknown as HTMLCanvasElement,
    decode: async () => ({ width:tall ? 402 : 1440, height:tall ? 874 : 900 }) as ImageBitmap,
  });
  await room.refresh();
  const round = bath.begins(dice(3));
  const lens = plays(bath,round,{at:new Vector3(),turn:0},{
    input: {move:STILL,consume:()=>false,isHeld:()=>false,device:'desktop'},
    sound() {},aspect:()=>aspect,ends() {},stops() {},
  });
  const show = (i: number, dt = 1/60) => {
    round.shows(n => pieces.get(n)!,i*dt);
    room.draw(round.print,dt);
  };
  show(0);
  return {wall,room,round,lens,show,pieces};
}

it.each([[true,402/874],[true,16/9],[false,402/874],[false,21/9]] as const)(
  'holds and drains the sheet through the lift, tall %s aspect %f', async (tall,aspect) => {
    const {wall,room,round,lens,show,pieces} = await stage(tall,aspect);
    const glove = pieces.get('glove')!, tongs = pieces.get('tongs')!;
    const mesh = wall.getObjectByName('Photograph in the developer') as Mesh;
    const bead = wall.getObjectByName('Developer falling from the enlargement') as Mesh;
    const point = mesh.geometry.getAttribute('position');
    const eye = new PerspectiveCamera(36,aspect,.01,20), p = new Vector3();
    expect(round.print?.tall).toBe(tall);
    expect(glove.visible).toBe(false);
    const substrate = round.print!.paper!.children[0]!;
    expect(substrate.visible).toBe(false);
    let edge = 0, suspended = false, drops = 0, bend = 0, clearance = Infinity;
    const atGrip = new Vector3();
    for (let i = 1; i <= 120; i++) {
      round.tick(1/60,{...STILL,x:i < 35 ? -1 : 1,press:i===67});
      show(i);
      const v = lens.lens!(1/60)!;
      eye.fov = v.fov;
      eye.position.copy(v.eye);
      eye.lookAt(0,0,0);
      eye.updateProjectionMatrix();
      eye.updateMatrixWorld();
      if (i > 44) for (const corner of [0,12,point.count-1,point.count-13]) {
        mesh.localToWorld(p.fromBufferAttribute(point,corner));
        round.print!.tray!.worldToLocal(p);
        if (p.z >= .107 && p.z <= .115) clearance = Math.min(clearance,p.y-.036);
        round.print!.tray!.localToWorld(p).project(eye);
        edge = Math.max(edge,Math.abs(p.x),Math.abs(p.y));
      }
      expect(glove.visible).toBe(true);
      expect(glove.position.equals(tongs.position)).toBe(true);
      expect(glove.quaternion.equals(tongs.quaternion)).toBe(true);
      tongs.localToWorld(atGrip.set(0,.0022,.065));
      mesh.worldToLocal(atGrip);
      expect(point.getZ(0)-atGrip.z).toBeCloseTo(.012,5);
      expect(point.getX(12)-atGrip.x).toBeGreaterThan(.013);
      expect(Math.abs(point.getY(9)-atGrip.y)).toBeLessThan(.0002);
      bend = Math.max(bend,point.getY(9) - point.getY(point.count-13));
      if (bead.visible && !suspended) drops++;
      if (bead.visible) {
        expect(bead.position.y).toBeGreaterThan(.021);
        expect(Math.abs(bead.position.z)).toBeLessThan(.107);
        expect(Math.abs(bead.position.x)).toBeLessThan(.142);
      }
      suspended = bead.visible;
    }
    expect(clearance).toBeGreaterThan(.001);
    expect(edge).toBeLessThan(.97);
    expect(drops).toBe(2);
    expect(bend).toBeGreaterThan(.022);
    lens.stop();
    show(121);
    expect(glove.visible).toBe(false);
    expect(round.print?.lift).toBe(0);
    room.stop();
    expect(substrate.visible).toBe(true);
    expect(mesh.parent).toBeNull();
    expect(bead.parent).toBeNull();
  },
);

it('puts both pads of his right hand against the handle', () => {
  const hand = new Shape();
  bath.parts.glove(hand);
  const pinch = new Vector3(0,.098,.154), point = new Vector3();
  let over = Infinity, under = Infinity;
  hand.each((a,b,c) => {
    for (const vertex of [a,b,c]) {
      point.fromArray(vertex).sub(pinch);
      const gap = point.length();
      if (point.y < 0) under = Math.min(under,gap);
      else over = Math.min(over,gap);
    }
  });
  expect(under).toBeLessThan(.009);
  expect(over).toBeLessThan(.009);
});

it.each([30,60,120])('brings each bead to the liquid within one frame of its sound at %i Hz', async fps => {
  const { wall, room, round, show, lens } = await stage(true,.46);
  const bead = wall.getObjectByName('Developer falling from the enlargement')!;
  const dt = 1/fps, hits: number[] = [];
  let falling = false, start = -1, lowest = Infinity;
  for (let i = 0; i < fps; i++) {
    round.tick(dt,{ ...STILL, press:i===0 });
    show(i,dt);
    if (start < 0 && round.print!.lift!/.18 > .43) start = i;
    if (bead.visible) {
      expect(bead.position.y).toBeLessThan(lowest);
      lowest = bead.position.y;
    } else if (falling) {
      hits.push((i-start)*dt);
      lowest = Infinity;
    }
    falling = bead.visible;
  }
  expect(hits).toHaveLength(2);
  expect(Math.abs(hits[0]-.162)).toBeLessThanOrEqual(dt);
  expect(Math.abs(hits[1]-.265)).toBeLessThanOrEqual(dt);
  lens.stop();
  room.stop();
});
