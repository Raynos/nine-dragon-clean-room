import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { feel } from '../../src/ground/feel';
import { FlatNav } from '../../src/ground/flat-nav';
import { shapes as road } from '../../src/districts/four-towers/shapes';
import { approaches } from '../../src/districts/linen-walk/landings';
import { people } from '../../src/districts/linen-walk/people';
import { shapes } from '../../src/districts/linen-walk/shapes';
import { zone } from '../../src/districts/linen-walk/zone';
import { houses } from '../../src/districts/linen-walk/rooms';
import { rooms, spots, STREET, wings, work } from '../../src/districts/linen-walk/site';
import { faults } from '../../src/zone/rooms/open/room';
import { gallery } from '../../src/zone/rooms/street/gallery';
import { wayOut } from '../../src/zone/rooms/street/plan';

describe('Four Towers staff galleries', () => {
  it('has distinct actual rooms with a duty for each one and two-sided service ways', () => {
    const all = houses(), keys = new Set(all.map((q) => q.site.id));
    expect(keys.size).toBe(80);
    expect(Array.from(keys)).toEqual(rooms.map(q => q.id));
    expect(wings.map(w => gallery(w).sites.length)).toEqual([40, 40]);
    const counts: Record<string, number> = {};
    for (const { site, made, inside } of all) {
      counts[site.purpose] = (counts[site.purpose] ?? 0) + 1;
      expect(made.front, site.id).not.toBe('counter');
      expect(made.lamps.length, site.id).toBeGreaterThan(0);
      expect(!!inside, site.id).toBe(['trade', 'home'].includes(site.purpose));
      expect(!!wayOut(rooms.find(q => q.id === site.id)!), site.id).toBe(site.purpose === 'route');
    }
    expect(counts).toEqual({ trade: 16, route: 20, home: 18, fight: 14, secret: 12 });
  });
  it('furnishes each working interior with reachable work and space for staff', () => {
    const bad = houses().filter(q => q.inside).flatMap(q => faults(q.made).map(msg => q.site.id + ' ' + msg));
    expect(bad).toEqual([]);
  });
  it('keeps every standing guest clear of the tile front and both sides of the jamb', () => {
    let atDoor = 0;
    for (const q of houses()) for (const person of q.people) {
      if (person.seat !== undefined) continue;
      const angle = q.turn * Math.PI / 180, dx = person.at.x - q.foot[0], dz = person.at.z - q.foot[2];
      const out = dx * Math.sin(angle) + dz * Math.cos(angle);
      if (out < -.55) continue;
      expect(out, person.id).toBeGreaterThan(.46);
      expect(Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)), person.id).toBeGreaterThan(q.site.hole.wide / 2 + .3);
      atDoor++;
    }
    expect(atDoor).toBeGreaterThan(0);
  });
  it('uses the same real steps and openings on a phone, with lighting on both sides', () => {
    const desk = shapes({ phone: false }), small = shapes({ phone: true });
    expect(small.ground.solids).toEqual(desk.ground.solids);
    expect(small.solids).toEqual(desk.solids);
    for (const d of [desk, small]) for (const q of work) {
      expect(d.lamps.some(l => l.kind === 'room' && Math.hypot(l.at[0] - q.at.x, l.at[1] - q.at.y, l.at[2] - q.at.z) < 4.7), q.id).toBe(true);
    }
    if (process.env.SURVEY_DRAW) for (const d of [desk, small])
      console.info('Linen Walk', d.ground.solids.length, 'bodies', d.lamps.length, 'lights',
        d.look.shapes['linen-walk']?.triangles, 'street', d.look.near?.triangles, 'fittings', d.look.cloth?.triangles, 'cloth');
  });
  it('joins every front, activity and return to both approaches on a measured strip of road without a drop', async () => {
    const physics = await Physics.create(), missed: string[] = [];
    try {
      const local = shapes({ phone: false }).ground.solids, main = road({ phone: false });
      expect(main.at).toBeUndefined();
      // The street slab itself belongs to the baked city. Isolate this
      // approach with its measured kerb and the actual tower solids.
      physics.addStatic([...local, ...main.ground.solids, { x: 131.8, y: STREET - .13, z: -190, hx: 3.41, hy: .13, hz: 24 }]);
      physics.refreshQueries();
      const data = feel(physics, { min: { x: 97, y: 328, z: -236 }, max: { x: 136, y: 353, z: -165 } }, 'all', []);
      const nav = new FlatNav({ ...data, drops: new Uint32Array() });
      const foot = nav.nearest(spots.stair, .55)!;
      expect(foot).toBeTruthy();
      const check = (id: string, q: Vec, radius = .58) => {
        const p = nav.nearest(q, radius);
        if (!p || Math.abs(p.y - q.y) > .28 || !nav.joined(foot, p) || !nav.joined(p, foot))
          missed.push(id + ' at ' + JSON.stringify(q) + ' found ' + JSON.stringify(p));
      };
      for (const { low: [x, y, z] } of approaches) check('street approach', { x, y, z: z + 1.1 });
      for (const [id, p] of Object.entries(spots)) check(id, p);
      for (const q of work) {
        check(q.id + ' door', q.door);
        if (q.back) {
          check(q.id + ' service door', q.back);
          if (!nav.lineClear(q.back, q.door) || !nav.lineClear(q.door, q.back)) missed.push(q.id + ' blocked through route');
        }
        if (q.purpose !== 'home' && q.purpose !== 'trade') check(q.id + ' centre', q.at);
      }
      for (const q of zone.inside!) check(q.id + ' use', q.at, q.card ? .85 : .9);
      for (const q of people.rounds) for (const p of q.along) check(q.id, p);
      expect(missed).toEqual([]);
    } finally {
      physics.world.free();
    }
  }, 60000);
});
