import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { HANDS } from '../../src/districts/kitchen-line/empty-stop-rail';
import { TRACK } from '../../src/rides/city-train';
import { M } from '../../src/metrics';
import { bowlAt, followBowl } from '../../src/zone/neighbourhood/kitchen-line/cord';
import { foot, site, stops } from '../../src/zone/neighbourhood/kitchen-line/places';
import { swivel } from '../../src/zone/neighbourhood/kitchen-line/rig';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { show, Walk } from '../../tools/v3/edges-walk';

describe.runIf(existsSync(film))('The Empty Stop in the packed street', () => {
  let scene: Scene;
  beforeAll(async () => { scene = await (await loadCity())(stops.cord, 65); }, 90000);
  afterAll(() => { scene?.place.phys.world.free(); });

  test('the street, clock, yard and two roofs have unoccupied, supported feet', () => {
    for (const [name, p] of Object.entries(stops)) {
      if (p === stops.returns) continue;
      const walk = new Walk(scene, p, false);
      try {
        walk.stand();
        expect(walk.safe && walk.h.grounded, name).toBe(true);
        expect(Math.hypot(walk.pos.x - p.x, walk.pos.y - p.y, walk.pos.z - p.z), name).toBeLessThan(.055);
      } finally { walk.end(); }
    }
  });

  const corner = foot(-184.95, -.74), turn = foot(-171.5, -10.08, stops.air.y - .04);
  const paths = {
    window: [stops.pot, foot(-179.08,-.75), corner, stops.ticket, stops.strip],
    clock: [stops.clock,foot(-193,-2.37),foot(-185.3,-1.41),foot(-183.46,-1.17),stops.leaf],
    covered: [stops.strip,corner,foot(-171.8,-.78),stops.joint,stops.gate,foot(-169.17,-15.81),
      foot(-169.14,-19.36),foot(-167.52,-19.52),foot(-167.43,-22.36),stops.yard],
    lids: [stops.lids,foot(-169.24,-27.49),foot(-170.18,-24.12),foot(-168.31,-24.03),stops.yard],
    // The eastern turn comes within notice of the moving patrol when it
    // reaches the end of its beat. Come out behind the old sideboard.
    quiet: [stops.yard,foot(-168.31,-24.03),foot(-171.01,-24.08),foot(-171.22,-22.41),
      foot(-172.04,-21.22),foot(-172.23,-20.08),foot(-169.84,-19.59),foot(-169.17,-15.81),
      stops.gate,stops.joint,foot(-171.8,-.78),foot(-179.11,-.77),stops.pot],
    irons: [stops.joint,foot(-181.8,-4.42),foot(-184.16,-4.5),foot(-184,-11.9),foot(-181,-11.9)],
    paper: [stops.sheet,foot(-173.24,-33.8),foot(-171.49,-26.15),foot(-170.18,-24.12),foot(-168.31,-24.03),stops.yard],
    cord: [stops.air,turn,foot(-163.24,-10.08,stops.cord.y-.04),stops.cord],
  };
  for (const [name, path] of Object.entries(paths)) for (const back of [false,true]) {
    test('walk ' + name + (back ? ' back' : ' out') + ' with both feet on the original route', () => {
      const [first,...rest] = back ? path.slice().reverse() : path;
      const walk = new Walk(scene,first!,false);
      try {
        walk.stand();
        for(const p of rest) {
          if(!walk.go([p.x,p.y,p.z],.29,4)) throw Error('From '+show(walk.pos)+' to '+show(p));
          walk.stand(10);
          expect(walk.safe && walk.h.grounded && Math.abs(p.y-walk.pos.y)<.10).toBe(true);
        }
      } finally { walk.end(); }
    });
  }

  test('both irons from the square and both directions across the trestle gap', () => {
    const walk = new Walk(scene,foot(-181,-11.9),false);
    try {
      walk.stand();
      function hook(name:string,floor:number) {
        const id=site+'/'+name;
        if(!walk.line(id)) throw Error('From '+show(walk.pos)+' to '+id+' used '+walk.hooks.join(', '));
        walk.stand(94);
        expect(walk.safe && walk.h.grounded && Math.abs(walk.pos.y-floor)<.1,show(walk.pos)).toBe(true);
      }
      hook('gate-ledge',257);
      hook('to-the-roofs',269.42);
      expect(walk.go([turn.x,turn.y,turn.z])).toBe(true);
      expect(walk.go([stops.air.x,stops.air.y,stops.air.z])).toBe(true);
      walk.stand();
      hook('across-south',269.42);
      expect(walk.go([stops.other.x,stops.other.y,stops.other.z])).toBe(true);
      // The return iron hangs at the east end, beyond a single hook's
      // reach from the torn slip. Walk in front of the stove to see it.
      expect(walk.go([-171.28,269.42,5.52])).toBe(true);
      expect(walk.go([-164.08,269.42,5.95],.16)).toBe(true);
      walk.stand();
      // Heading is part of the hook aim. A camera turn on its own still
      // points the body up the railway to a different iron nine metres up.
      for(let i=0;i<7;i++) walk.step(.30,-.46);
      walk.stand(2);
      hook('across-north',269.42);
      expect(walk.go([-154,269.42,-10.08])).toBe(true);
      expect(walk.go([turn.x,turn.y,turn.z])).toBe(true);
      expect(walk.go([stops.air.x,stops.air.y,stops.air.z])).toBe(true);
    } finally { walk.end(); }
  });

  test('the paddle bears on the crossbar, clear of the steelwork and the attendant', () => {
    let closest=Infinity;
    for(let i=0;i<=256;i++) {
      const to=bowlAt(1,.546*i/256);
      for(let j=0;j<=36;j++) {
        const t=j/36;
        const p={x:swivel.x+t*(to.x-swivel.x),y:swivel.y+t*(to.y-.089-swivel.y),z:swivel.z+t*(to.z-swivel.z)};
        if(scene.place.phys.holds(.034,p))throw Error('Paddle hits steel at '+show(p));
        if(p.y<279.84) closest=Math.min(closest,Math.hypot(p.x-HANDS,p.z+4.25));
      }
    }
    expect(closest).toBeGreaterThan(.227);
  });

  for (const tall of [false, true]) test('the eye and tray clear the steel from start to finish, tall=' + tall, () => {
    const { phys } = scene.place;
    let far = false, near = false;
    for (let i = 0; i <= 400; i++) {
      const up = Math.min(1, i / 200), through = Math.max(0, (i - 200) / 200);
      const { eye } = followBowl(up, through, tall), bowl = bowlAt(up, through);
      const dx = bowl.x - eye.x, dy = bowl.y - eye.y, dz = bowl.z - eye.z;
      const length = Math.hypot(dx, dy, dz);
      if (phys.holds(M.lensRadius, eye)) throw Error('Lens inside the beam at ' + i);
      if (phys.holds(.156, bowl)) throw Error('Bowl inside the parapet at ' + i);
      if (phys.cast(eye.x, eye.y, eye.z, dx / length, dy / length, dz / length, length - .1))
        throw Error('Lost the bowl behind steel at ' + i);
      // The story train does not supply a floor here. Both openings on the
      // nine-car background train are physical gaps in its painted body.
      for (const dir of [-1, 1]) if (Math.abs(bowl.z - TRACK.z - dir * 1.7) <= .23) {
        if (dir < 0) near = true; else far = true;
        expect(Math.abs(bowl.x - HANDS)).toBeLessThan(.15);
        expect(bowl.y - .156).toBeGreaterThan(TRACK.y + .03 + 2.485);
        expect(bowl.y + .156).toBeLessThan(TRACK.y + .03 + 3.45);
      }
    }
    expect(near && far).toBe(true);
  });
});
