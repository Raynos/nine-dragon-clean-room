import { expect, it } from 'vitest';
import { Object3D, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { indoors } from '../../src/districts/west-market/indoors';
import { Shape } from '../../src/look/parts/shape';
import { dice } from '../../src/look/stand/street';
import { plays, STILL } from '../../src/zone/rooms/hands';
import { dryingLine, thing } from '../../src/zone/rooms/shell';

const room = indoors.find(c => c.id === 'darkroom')!;
const bath = room.does.find(d => d.id === 'bath')!;

it('puts the newest print nearest the middle of the front cord and keeps the other line for the door portraits', () => {
  const { piece, pegs } = dryingLine(room)!;
  expect(piece.at[1]).toBeGreaterThan(-.5);
  expect(pegs.length).toBeGreaterThanOrEqual(12);
  expect(Math.abs(pegs[0].x)).toBeLessThan(.1);
  expect(new Set(pegs.map(p => p.x)).size).toBe(pegs.length);
  expect(indoors.slice(1).every(c => !dryingLine(c))).toBe(true);

  // Independent control points in the final furniture mesh. The mount must
  // follow the string's sag and each clip's own rotation, down to 0.01 mm.
  const shape = new Shape(), vertices: (readonly number[])[] = [];
  thing(room, shape, room.pieces.indexOf(piece));
  shape.each((a,b,c) => vertices.push(a,b,c));
  for (const { x,y,z,yaw } of pegs) {
    for (const dx of [-.062,.062]) {
      const u = x + Math.cos(yaw) * dx + Math.sin(yaw) * .001;
      const v = z - Math.sin(yaw) * dx + Math.cos(yaw) * .001;
      expect(vertices.some(([a,b,c]) => Math.hypot(a-u,b-y+.17,c-v) < .00001)).toBe(true);
    }
  }
});

it('follows the active sheet through developing, rocking and lifting, without changing its timing or reward', () => {
  const hands = bath.hands!.what;
  const round = hands.begins(dice(3)), sheets = new Map(Object.keys(hands.parts).map(n => [n, new Object3D()]));
  const show = (t: number) => round.shows(n => sheets.get(n)!, t);
  show(0);
  expect(round.print?.paper).toBe(sheets.get('print 0'));
  expect(round.print?.exposure).toBe(0);
  let changes = 0, previous = round.print?.paper, time = 0;
  for (; time < 30 && !round.done; time += 1/60) {
    round.tick(1/60,round.wise());
    show(time);
    expect(round.print?.paper?.visible).toBe(true);
    if (round.print?.paper !== previous) { changes++; previous = round.print?.paper; }
  }
  expect(changes).toBeGreaterThanOrEqual(5);
  expect(round.done).toBe(true);
  expect(round.says).toContain('door was still blue');
  expect(round.print?.paper?.position.y).toBeGreaterThan(.17);
  expect(round.print?.exposure).toBeCloseTo(.68, 2);
  expect(bath.coins).toBe(14);
});

it.each([390/844, 16/9, 21/9])('grips the print above the tray lip and keeps the whole sheet in shot at aspect %f', aspect => {
  const hands = bath.hands!.what, round = hands.begins(dice(3));
  const sheets = new Map(Object.keys(hands.parts).map(n => [n, new Object3D()]));
  const lens = plays(hands,round,{ at: new Vector3(), turn: 0 },{
    input: { move: STILL, consume: () => false, isHeld: () => false, device: 'desktop' },
    sound() {}, aspect: () => aspect, ends() {}, stops() {},
  });
  const eye = new PerspectiveCamera(36,aspect,.01,20), tip = new Vector3(), point = new Vector3();
  let edge = 0, separation = 0, lip = Infinity;
  for (let i = 0; i <= 90; i++) {
    round.tick(1/60, { ...STILL, x: i < 21 ? -1 : 1, press: i === 42 });
    round.shows(n => sheets.get(n)!, i/60);
    const p = round.print!.paper!, tongs = sheets.get('tongs')!, tray = sheets.get('tray')!;
    const v = lens.lens!(1/60)!;
    eye.fov = v.fov;
    eye.position.copy(v.eye);
    eye.lookAt(0,0,0);
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    for (const x of [-.108,.108]) for (const z of [-.077,.077]) {
      p.localToWorld(point.set(x,0,z)).project(eye);
      edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y));
    }
    p.localToWorld(tip.set(.061,.0022,.065));
    tongs.localToWorld(point.set(0,.0022,.065));
    separation = Math.max(separation,tip.distanceTo(point));
    // Along the underside of the lower arm where it crosses the rim.
    for (let n = 0; n <= 20; n++) {
      tongs.localToWorld(point.set(0,.026 + .045*n/20,.097 + .039*n/20));
      tray.worldToLocal(point);
      if (point.z > .107 && point.z < .115) lip = Math.min(lip, point.y - .036);
    }
  }
  lens.stop();
  expect(round.done).toBe(true);
  expect(separation).toBeLessThan(.0001);
  expect(lip).toBeGreaterThan(.003);
  expect(lip).toBeLessThan(.04);
  expect(edge).toBeLessThan(.97);
});
