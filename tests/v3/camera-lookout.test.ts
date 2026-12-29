import { test, expect } from 'vitest';
import { lookout } from '../../src/actors/camera-lookout';
import { shapes as market } from '../../src/districts/night-market/shapes';
import { shapes as station } from '../../src/districts/first-station/shapes';
import { zoneNow } from '../../src/districts/night-market/zone';
import { zone } from '../../src/districts/first-station/zone';
import { FLOOR, TABLE } from '../../src/districts/first-station/where';
import { sightLines } from '../../tools/v3/camera/geometry';
import { sweep } from '../../tools/v3/camera/sweep';

// Keep the Round 2 locations fixed. These are negative controls, separate
// from the marks the game will offer if either telescope is moved.
const seats = [
  [zoneNow(), market, 'rail', { x: 8.7, y: 226.05, z: 83.7 }],
  [zone, station, 'front-door', { x: -75, y: 12.95, z: 11 }],
] as const;
for (const [district, shapes, id, old] of seats) {
  const v = district.finds!.views.find(v => v.id === id)!;
  test(`${district.id} pans from the original bearing to the last over five seconds and lets go`, () => {
    const movie = lookout(v, old);
    for (let i = 0; i <= 20; i++) {
      const dt = i ? .25 : 0, k = i / 20;
      const { eye, look, fov, hero } = movie.lens!(dt)!;
      expect(movie.tick(dt)).toBe(i === 20 ? 'done' : 'on');
      expect(look.yaw).toBeCloseTo(v.from + (v.to - v.from) * k * k * (3 - 2 * k) + Math.PI, 9);
      expect(look.pitch).toBe(-.1);
      expect(fov).toBe(55);
      expect(hero).toBe(true);
      expect(eye.y - old.y).toBeCloseTo(2.5, 9);
      const dx = eye.x - old.x, dz = eye.z - old.z;
      expect(dx * Math.sin(look.yaw) + dz * Math.cos(look.yaw)).toBeCloseTo(3, 9);
      expect(dx * Math.cos(look.yaw) - dz * Math.sin(look.yaw)).toBeCloseTo(.7, 9);
    }
    const again = lookout(v, old);
    again.skip!();
    expect(again.tick(1 / 60)).toBe('done');
  });

  test.each([false, true])(`${district.id} releases the obstructed pan and shows the subject (phone %s)`, async phone => {
    const scene = await sightLines(shapes({ phone }));
    try {
      const shots = sweep(scene, v, old), middle = shots[10].centre;
      const stopped = shots.filter(s => s.centre && s.centre.distance < 4);
      console.log(district.id, { phone, triangles: scene.triangles, samples: shots.length, stopped: stopped.length,
        chest: shots.filter(s => s.chest).length, touches: shots.filter(s => s.touches).length, middle });
      expect(stopped.length).toBeGreaterThan(15);
      expect(shots[10].chest).not.toBeNull();
      if (id === 'rail') {
        expect(middle?.name).toBe('awnings');
        expect(middle?.distance).toBeCloseTo(.883, 2);
      } else {
        expect(middle?.z).toBeCloseTo(12.14, 2);
        expect(middle?.distance).toBeCloseTo(1.911, 2);
      }
      const seat = (v.on ?? district.spots!['view ' + id]!).at;
      const now = sweep(scene, v, seat, 30);
      const blocked = now.filter(s => s.chest || s.head || s.touches || (s.centre && s.centre.distance < 4));
      expect(blocked.map(s => s.time)).toEqual([]);
      if (id === 'rail') {
        // Through the open air beyond the rail, with the drop visible as well.
        for (const { lens: { eye, look }, time } of now) {
          for (const drop of [0.1, 0.22]) {
            const to = { x: eye.x - Math.sin(look.yaw) * 24, y: eye.y - drop * 24, z: eye.z - Math.cos(look.yaw) * 24 };
            expect(scene.hit(eye, to), time + ' s, drop ' + drop).toBeNull();
          }
        }
      } else {
        // Project the soup pots at the middles of the actual tables. The
        // narrow portrait frame catches a pan which leaves the hall too soon.
        const pots = TABLE.rows.flatMap(x => TABLE.lengths.map(([a, b]) => ({ x, y: FLOOR + TABLE.high + .27, z: (a + b) / 2 })));
        for (const aspect of phone ? [402 / 874, 874 / 402] : [1440 / 900]) {
          const lost = now.filter(({ lens: { eye, look: { pitch, yaw }, fov } }) => !pots.some(p => {
            const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z, back = x * Math.sin(yaw) + z * Math.cos(yaw);
            const depth = y * Math.sin(pitch) - back * Math.cos(pitch), half = depth * Math.tan(fov * Math.PI / 360);
            return Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw)) < half * aspect
              && Math.abs(y * Math.cos(pitch) + back * Math.sin(pitch)) < half && !scene.hit(eye, p);
          }));
          expect(lost.map(s => s.time), 'table at aspect ' + aspect).toEqual([]);
        }
      }
    } finally { scene.free(); }
  }, 30000);
}
