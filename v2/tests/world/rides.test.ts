// The rides on their own tracks through the generated city.
import { describe, expect, it } from 'vitest';
import { PLAN } from '../../src/city/plan';
import type { Vec3 } from '../../src/city/types';
import { Track } from '../../src/core/track';
import { M } from '../../src/metrics';
import { colOf } from '../../src/world/columns';
import { isRail, rideSpecs, trackOf, TRAIN } from '../../src/world/rides';
import { at, CITY, GROUND, town, vec, Walker } from './town';

describe('the rides', () => {
  it('stop on straight track at least as long as the train', () => {
    for (const r of PLAN.rides.filter(isRail)) {
      const t: Track = trackOf(r);
      for (const s of r.stations) {
        const n = t.nearest(vec(s.at)), d = t.at(n.s);
        expect(n.off, s.id).toBeLessThan(0.01);
        for (let k = -TRAIN / 2; k <= TRAIN / 2; k += 0.5) {
          const p = t.at(n.s + k);
          expect(p.dx * d.dx + p.dy * d.dy + p.dz * d.dz, `${s.id} bends ${k} m from the stop`).toBeGreaterThan(0.99999);
        }
      }
    }
  });

  it('run through open air all the way', () => {
    const c = CITY.kit.columns, bad: string[] = [];
    for (const r of PLAN.rides) {
      const t = trackOf(r), over = isRail(r) && !r.loop ? TRAIN / 2 : 0;
      for (let s = -over; s < t.length + over; s += 1) {
        const p = t.at(s), l = Math.hypot(p.dx, p.dz) || 1, rail = isRail(r);
        for (const w of [-1.45, 0, 1.45]) for (const u of rail ? [0] : [-1.45, 1.45]) for (const h of [-0.15, 1, 2]) {
          const x = p.x + (rail ? (p.dz / l) * w : w), z = p.z + (rail ? (-p.dx / l) * w : u), y = p.y + h;
          const deck = c.at(colOf(x), colOf(z)).floors.some((f) => !f.ground && y < f.y - 0.05 && y > f.y - 0.5);
          if (!c.clear(x, y, z) || deck) bad.push(`${r.id} at ${at({ x, y, z })}`);
        }
      }
    }
    for (const p of GROUND.pieces) for (let t = -p.length / 2; t <= p.length / 2; t += 1) {
      const x = p.x + p.ax * t, z = p.z + p.az * t;
      if (c.ridden(x, p.y - 1, z, 2.4)) { bad.push(`${p.id} at ${at(p)}`); break; }
    }
    expect(bad).toEqual([]);
  });

  it('carry a hero from the square to the Through-Tower, and down the Throat', async () => {
    const there = await town('climbedOut', true), { rides } = there;
    const h = new Walker(there, [58, 260.2, -4]);
    const enter = (id: string, stop: string): { ride: ReturnType<typeof rides.get>; spec: ReturnType<typeof rideSpecs>[number] } => {
      const line = PLAN.rides.find((r) => r.id === id)!, s = line.stations.find((k) => k.name === stop)!, ride = rides.get(id), spec = rideSpecs(PLAN).find((k) => k.id === id)!;
      h.put(s.door);
      const dx = s.door[0] - s.at[0], dz = s.door[2] - s.at[2], l = Math.hypot(dx, dz);
      // (a lift comes to who stands at its gate)
      const gate: Vec3 = [s.at[0] + (Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) * 2.9 : 0), s.at[1], s.at[2] + (Math.abs(dz) >= Math.abs(dx) ? Math.sign(dz) * 2.9 : 0)];
      if (!isRail(line)) expect(h.to(gate, 0.5, 8), `to the gate at ${stop}`).toBe(null);
      h.pad.push(0, 0);
      const here = spec.stops.findIndex((k) => k.id === stop);
      expect(h.run(240, () => ride.at === here && ride.gateOpen[here]), `${id} comes to ${stop}`).toBe(true);
      const car = ride.cars.map((k) => k.pose).sort((a, b) => Math.hypot(a.x - h.hero.pos.x, a.z - h.hero.pos.z) - Math.hypot(b.x - h.hero.pos.x, b.z - h.hero.pos.z))[0];
      // to the car's door along the platform, then in
      const yaw = ride.cars[0].pose.yaw, side = isRail(line) ? Math.sign(Math.cos(yaw) * dx - Math.sin(yaw) * dz) : 0;
      if (side) expect(h.to([car.x + Math.cos(yaw) * side * 3.4, car.y, car.z - Math.sin(yaw) * side * 3.4], 0.6, 8), `${stop} platform`).toBe(null);
      expect(h.to([car.x + (side ? 0 : (dx / l) * 0.2), car.y, car.z + (side ? 0 : (dz / l) * 0.2)], 0.5, 6), `into the car at ${stop}`).toBe(null);
      h.pad.push(0, 0);
      return { ride, spec };
    };
    const board = (id: string, stop: string, out: string): void => {
      const { ride, spec } = enter(id, stop);
      if (ride.choices.length > 1) expect(ride.send(out), `${id} can be sent to ${out}`).toBe(true);
      const to = spec.stops.findIndex((k) => k.id === out);
      expect(h.run(120, () => ride.at === to), `${id} goes on to ${out}`).toBe(true);
      expect(ride.aboard, `aboard at ${out}, hero at ${at(h.hero.pos)}`).not.toBe(null);
      expect(Math.abs(h.hero.pos.y - spec.stops[to].at.y)).toBeLessThan(0.3);
    };
    board('monorail', 'Dragon Gate Square', 'Through-Tower Station');
    const lift = rides.get('throat-lift');
    for (const st of lift.spec.stops) lift.reached.add(st.id);
    board('throat-lift', 'Dragon Gate Square', 'Pear Garden');
    expect(M.railSpeed).toBeGreaterThan(0);
  }, 180_000);
  // Half done. Tried from just inside the door: the doors shut on the bot before it was out, and it fell down the
  // shaft beside the car, so this says nothing yet about the call. Next: can a rider step off at all after a pick?
  it.todo('sent on by a rider who steps off, the lift goes empty and comes back to who calls it');
});
