import { Box3, Group, Mesh, PerspectiveCamera, Triangle, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { LAMPS } from '../../src/districts/new-tower/foot';
import { BRIDGE, Y } from '../../src/districts/new-tower/plan';
import { pivot, sample, shelf, table } from '../../src/zone/neighbourhood/new-tower/bench';
import { HINGE, pinFits } from '../../src/zone/neighbourhood/new-tower/fitter';
import { tryFor } from '../../src/zone/neighbourhood/new-tower/hands';
import { highLine, length, seated, width } from '../../src/zone/neighbourhood/new-tower/joinery';
import { mallet } from '../../src/zone/neighbourhood/new-tower/sound';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import hours from '../../story/city-hours.json';
import { SaveShelf } from './saves/shelf';

function arrange() {
  const scene = new Group(), visit = new SaveShelf('red-door').visit();
  const { clock } = visit.city;
  clock.tick(clock.until(12));
  const life = streetLife(visit);
  const game = { scene, camera: new PerspectiveCamera(), sound() {} };
  const o = { visit, game, near: () => true, calm: true } as unknown as Zone;
  const street = new Scenery(o, life);
  sample(street);
  street.draw();
  const parts = scene.children[0].children;
  const [bench, arc, pin, leaf, legs, braces, sling, brass] = parts;
  return { street, scene, parts, visit, life, clock, bench, arc, pin, leaf, legs, braces, sling, brass };
}

test('both pin marks sit level on the raised foot and the mallet reaches its head at rest', () => {
  const { life, street, clock, bench, pin } = arrange();
  expect(pin.position.y + .148).toBeCloseTo(mallet.y, 5);
  expect(pin.position.y - bench.position.y).toBeCloseTo(seated, 5);
  const line = (g: typeof bench, left: number, front: number) => {
    const a = (g.children[0] as Mesh).geometry.getAttribute('position');
    const ys = Array.from({ length: a.count }, (_, i) => i)
      .filter(i => Math.abs(a.getX(i) - left) < .0001 && Math.abs(a.getZ(i) - front) < .0001)
      .map(i => a.getY(i));
    return (Math.min(...ys) + Math.max(...ys)) / 2;
  };
  const fixed = bench.position.y + line(bench, .093, -.165);
  const traveller = line(pin, -.159, -.053);
  expect(fixed - pivot.y).toBeCloseTo(highLine, 5);
  expect(pin.position.y + traveller).toBeCloseTo(fixed, 5);
  life.start(HINGE, { occurrence: 1, step: 'pin' });
  clock.tick(tryFor);
  const at = clock.now;
  for (let i = 0; i < 216; i++) {
    clock.tick(.05); street.draw();
    const gap = pin.position.y + traveller - fixed;
    expect(Math.abs(gap) <= .146 * .03).toBe(pinFits(clock.now - at, false));
  }
  street.end();
});

test('a single sample stops halfway at nine and stands in the two slots after work', () => {
  const p = arrange();
  expect(p.arc.visible || p.sling.visible || p.brass.visible).toBe(false);
  p.clock.tick(p.clock.until(21.01)); p.street.draw();
  const half = p.leaf.rotation.y;
  expect(half).toBeCloseTo(-Math.PI / 4, 2);
  p.clock.tick(2); p.street.draw();
  expect(p.leaf.rotation.y).toBe(half);
  p.clock.tick(p.clock.until(22)); p.street.draw();
  const bounds = new Box3().setFromObject(p.leaf, true);
  expect(bounds.min.y).toBeCloseTo(pivot.y + .886, 2);
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(length);
  expect(bounds.max.y - bounds.min.y).toBeCloseTo(width);
  p.street.end();
  expect(p.scene.children).toHaveLength(0);
});

test.each(['table', 'shelf'])('%s uses that same panel and clears during both story blocks', choice => {
  const p = arrange(), timber = p.leaf.children[0];
  p.life.start(HINGE, { occurrence: 1, step: 'fit' });
  p.street.draw();
  expect(p.arc.visible).toBe(true);
  p.life.finish(HINGE, 1, { result: 'won', choice });
  p.street.draw();
  const asTable = choice === 'table';
  expect(p.legs.visible).toBe(asTable);
  expect(p.braces.visible).toBe(!asTable);
  expect(p.leaf.children[0]).toBe(timber);
  const centre = asTable ? table : shelf;
  const bounds = new Box3().setFromObject(p.leaf, true);
  expect(bounds.min.x).toBeCloseTo(centre.x - length / 2);
  expect(bounds.max.z - bounds.min.z).toBeCloseTo(width);
  expect(bounds.min.z).toBeCloseTo(centre.z - (asTable ? width : 0));
  expect(bounds.max.y - bounds.min.y).toBeLessThan(.11);
  expect(p.brass.visible).toBe(false);
  const { save } = p.visit.quests;
  save.on[hours.quiet] = 'first';
  p.street.draw();
  expect(p.parts.some(q => q.visible)).toBe(false);
  delete save.on[hours.quiet];
  save.over.push({ id: hours.quiet, how: 'done' });
  p.street.draw();
  expect(p.brass.visible).toBe(true);
  save.past[hours.lastDay] = ['studio'];
  p.street.draw();
  expect(p.parts.some(q => q.visible)).toBe(false);
  p.street.end();
});

test('the existing bridge light stands in the notches and the sweep clears the granite skin', () => {
  const p = arrange();
  p.clock.tick(p.clock.until(22)); p.street.draw();
  const x = BRIDGE.x[0] + LAMPS[2], z = BRIDGE.z[1] - .55;
  const column = (r: number, bottom: number, top: number) =>
    new Box3(new Vector3(x - r, Y + bottom, z - r), new Vector3(x + r, Y + top, z + r));
  const lamp = [column(.1, 0, .5), column(.045, .5, 3)];
  p.scene.updateMatrixWorld();
  let triangles = 0, hits = 0;
  for (const group of p.parts) group.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const g = mesh.geometry, a = g.getAttribute('position'), f = g.index!;
    const t = new Triangle();
    triangles += f.count / 3;
    for (let k = 0; k < f.count; k += 3) {
      t.a.fromBufferAttribute(a, f.getX(k)).applyMatrix4(mesh.matrixWorld);
      t.b.fromBufferAttribute(a, f.getX(k + 1)).applyMatrix4(mesh.matrixWorld);
      t.c.fromBufferAttribute(a, f.getX(k + 2)).applyMatrix4(mesh.matrixWorld);
      if (lamp.some(b => b.intersectsTriangle(t))) hits++;
    }
  });
  expect(hits).toBe(0);
  expect(triangles).toBeLessThan(7200);
  expect(new Box3().setFromObject(p.arc, true).min.y).toBeGreaterThan(Y + .025);
  p.street.end();
});
