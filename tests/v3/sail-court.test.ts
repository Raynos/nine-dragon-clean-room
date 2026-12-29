import { Matrix4, Scene, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { people } from '../../src/districts/kite-makers/people';
import { groundMarks, POST, REEL, rub, sailCourt, spar, STONE } from '../../src/districts/kite-makers/sail-court';
import { lend, onRoof } from '../../src/districts/kite-makers/sail-court-book';
import { FlyingGround } from '../../src/districts/kite-makers/sail-court-flight';
import { zone } from '../../src/districts/kite-makers/zone';
import { Shape } from '../../src/look/parts/shape';
import { guestsIn } from '../../src/zone/people';
import { SaveShelf } from './saves/shelf';

const eye = { x: 197, y: 395, z: -246 };
const camera = { position: new Vector3(eye.x, eye.y, eye.z) };
function flight(phone = false) {
  const q = new FlyingGround(phone);
  const shade = q.shade.mesh;
  return { q, shade, end() { shade.geometry.dispose(); shade.material.dispose(); } };
}

test('three surfaces in the worker and five pieces in one moving batch, with no second light or text', () => {
  const { q, end } = flight();
  const draw = (fn: (s: Shape) => void) => { const s = new Shape(); fn(s); return s; };
  const marks = draw(groundMarks), rail = draw(rub), edge = draw(spar), all = draw(sailCourt);
  expect(all.triangles).toBe(marks.triangles + rail.triangles + edge.triangles);
  expect(all.triangles).toBeLessThan(4800);
  expect(q.movers.reduce((n, p) => n + p.shape.triangles, 0)).toBeLessThan(1300);
  const count = (s: Shape) => [s.lamps.length, s.boards.length, s.panes.length];
  for (const s of [all, ...q.movers.map(x => x.shape)]) {
    expect(count(s)).toEqual([0, 0, 0]);
    const g = s.build(), p = g.getAttribute('position');
    expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
    g.dispose();
  }
  const g = all.build(), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    // Even across the layout, nothing raised on the straight run.
    if (p.getX(i) > 187.5 && p.getZ(i) < -243.66) expect(p.getY(i)).toBeLessThanOrEqual(STONE + .0201);
  }
  g.dispose(); end();
});

test.each([true, false])('the reel, the swallow and its shadow stay in register, phone %s', phone => {
  const { q, shade, end } = flight(phone);
  const fixed = new Vector3(...POST), foot = new Vector3(), head = new Vector3(), knot = new Vector3();
  const first = new Vector3(), last = new Vector3();
  let visible = 0, high = -Infinity, low = Infinity;
  for (let i = 0; i < 240; i++) {
    const t = i / 12;
    q.fly(t, 18.6, 0, false);
    foot.set(0, 0, 0).applyMatrix4(q.cord.m);
    head.set(0, 1, 0).applyMatrix4(q.cord.m);
    knot.set(0, 0, -.072).applyMatrix4(q.bird.m);
    expect(foot.distanceTo(fixed)).toBeLessThan(.0001);
    expect(head.distanceTo(knot)).toBeLessThan(.0001);
    expect(q.tip.m.determinant()).toBeLessThan(.0001);
    if (!shade.visible) continue;
    visible++;
    const count = shade.geometry.drawRange.count;
    const p = shade.geometry.getAttribute('position');
    first.fromBufferAttribute(p, 0);
    high = Math.max(high, first.x); low = Math.min(low, first.x);
    expect(first.y).toBeCloseTo(STONE + .022, 4);
    expect(first.z).toBeGreaterThan(-249.83);
    expect(first.z).toBeLessThan(-242.18);
    q.fly(t, 18.6, 0, true);
    expect(shade.geometry.drawRange.count).toBe(count + 3);
    expect(q.tip.m.equals(q.bird.m)).toBe(true);
    last.fromBufferAttribute(p, 0);
    expect(last.distanceTo(first)).toBeLessThan(.0001);
  }
  expect(visible).toBeGreaterThan(204);
  expect(high - low).toBeGreaterThan(3);
  q.fly(3, 12.5, 0, true);
  expect(shade.visible).toBe(phone); // desktop daylight uses the real sun map
  for (const [hour, wet] of [[6, 0], [20.6, 0], [18, 1.28]]) {
    q.fly(3, hour, wet, true);
    expect(shade.visible).toBe(false);
    for (const m of [q.bird.m, q.tip.m, q.cord.m]) expect(m.determinant()).toBeLessThan(.0001);
    expect(q.furled.m.determinant()).toBe(1);
  }
  end();
});

test('the existing lee bundle alone repairs one hero’s wing, including after a save and reload', () => {
  const { q, end } = flight();
  const file = new SaveShelf(), visit = file.visit(), scene = new Scene();
  const find = zone.finds!.hidden!.find(x => x.id === 'ground')!;
  expect(find).toMatchObject({ paint: 'red', holds: { pockets: 14 } });
  const active = q.begin({ scene, camera });
  const first = lend(scene, visit), money = visit.earner.person.coins;
  q.draw(eye);
  expect(q.tip.m.equals(q.bird.m)).toBe(false);
  visit.won.finds.push('kite-makers.hall'); q.draw(eye);
  expect(q.tip.m.equals(q.bird.m)).toBe(false);
  visit.won.finds.push('kite-makers.ground'); q.draw(eye);
  expect(q.tip.m.equals(q.bird.m)).toBe(true);
  expect(visit.earner.person.coins).toBe(money);
  visit.keep();
  const other = lend(scene, file.visit('2'));
  first(); q.draw(eye);
  expect(q.tip.m.equals(q.bird.m)).toBe(false);
  const finish = lend(scene, file.visit());
  other(); q.draw(eye);
  expect(q.tip.m.equals(q.bird.m)).toBe(true);
  finish(); active.stop(); end();
  expect(onRoof(scene)).toBeUndefined();
});

test('the first submitted mover changes the whole flock in the same frame', () => {
  const { q, shade, end } = flight(true);
  const scene = new Scene(), visit = new SaveShelf().visit();
  const active = q.begin({ scene, camera }), finish = lend(scene, visit);
  const first = new Matrix4(), tip = new Matrix4();
  const submit = () => { q.bird.at(0, first); q.tip.at(0, tip); };
  visit.city.clock.tick(visit.city.clock.until(18.6));
  submit();
  expect(tip.equals(first)).toBe(false);
  visit.won.finds.push('kite-makers.ground');
  for (let i = 0; i < 80; i++) {
    visit.city.clock.tick(.08); submit();
    expect(tip.equals(first)).toBe(true);
    if (shade.visible) {
      expect(shade.geometry.drawRange.count).toBe(42);
      const points = shade.geometry.getAttribute('position');
      for (let i = 0; i < points.count; i++)
        expect(shade.geometry.boundingSphere!.containsPoint(new Vector3().fromBufferAttribute(points, i))).toBe(true);
    }
  }
  visit.city.clock.tick(visit.city.clock.until(20.01));
  submit();
  expect(shade.visible).toBe(false);
  expect(first.determinant()).toBeLessThan(.0001);
  finish(); active.stop(); end();
});

test('the visitor shares the reel with the original spectator and leaves with the street', () => {
  const { q, end } = flight();
  const scene = new Scene(), visit = new SaveShelf().visit();
  const a = q.begin({ scene, camera });
  expect([...guestsIn(scene)][0].now(0)).toHaveLength(0);
  const leave = lend(scene, visit), b = q.begin({ scene, camera });
  a.stop();
  expect([...guestsIn(scene)]).toHaveLength(1);
  const g = [...guestsIn(scene)][0];
  expect(g).toMatchObject({ on: 'kite-makers', wakes: 24, mute: true });
  const calls = new Set(), poses = new Set();
  for (let i = 0; i < 70; i++) {
    visit.city.clock.tick(.2); q.draw(eye);
    const [artist] = g.now(.2);
    calls.add(artist);
    poses.add(artist.pose);
    expect(artist.pos.x).toBe(REEL[0]);
    expect(artist.pos.z + .36).toBeLessThan(-242.18);
    if (artist.pose === 'points') {
      const guest = people.stands.find(p => p.id === 'flies')!;
      expect(artist.look).toMatchObject({ x: guest.at.x, z: guest.at.z });
    }
    if (artist.pose === 'over') expect(artist.inHands).toBeDefined();
    else expect(artist.inHands).toBeUndefined();
  }
  expect(calls.size).toBe(1);
  expect(poses).toEqual(new Set(['over', 'points', 'grips', 'push', 'winds', 'up']));
  visit.city.clock.tick(visit.city.clock.until(22)); q.draw(eye);
  expect(g.now(0)).toHaveLength(0);
  expect(q.furled.m.equals(new Matrix4())).toBe(false);
  expect(q.furled.m.determinant()).toBe(1);
  b.stop(); b.stop(); leave(); end();
  expect([...guestsIn(scene)]).toHaveLength(0);
});
