import { expect, it } from 'vitest';
import { Object3D } from 'three/webgpu';
import { indoors } from '../../src/districts/west-market/indoors';
import { Shape } from '../../src/look/parts/shape';
import { dice } from '../../src/look/stand/street';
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
