// The roof of the first mission, beat by beat, on a car that stands still as the page's does: a bot plays them.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Cue, Game } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { Fight } from '../../src/combat/fight';
import { Rides, toCar } from '../../src/core/rides';
import { CREW } from '../../src/foes/clips/crew';
import { OWN } from '../../src/foes/kinds';
import { Crew, dressed, five, ho, readies, ROOF, ten, three } from '../../src/foes/m1';
import { firstJump } from '../../src/foes/m1-view';
import { M } from '../../src/metrics';
import { cableLine, CABLE_CAR, openingCar, ROOF_RAIL } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { Deck, DeckFight } from '../../src/move/deck';
import { farCar, twoCars } from '../../src/move/gap';
import { RAIL } from '../../src/one/m1/rails';
import { FoeBody } from '../../src/yard/bodies';
import { cityIs, surfaceWater } from '../../src/zone/city/now';
import { as } from '../../src/zone/stories/as';
import { Ring } from '../combat/ring';
import { floor, yard } from '../move/hands';

export async function roof(seed = 1, departing = false) {
  // (as the page lays them: his own stands still at the middle of everything, the other waits in the haze beside it)
  const place = await yard([floor(-60, 200)]), line = cableLine('roof', [{ x: 0, y: 0, z: -600 }, { x: 0, y: 0, z: 600 }], [{ id: 'roof-0', at: { x: 0, y: 0, z: 0 } }]);
  if (departing) line.stops.push({ id: 'home', at: { x: 0, y: 0, z: 38.4 }, doors: [] });
  const rides = new Rides(place.phys, [{ ...line, car: openingCar(), sway: undefined, speed: departing ? 2.5 : 0 }, farCar()]), deck = new Deck(rides.get('roof')!, 0, CABLE_CAR.roof), at = deck.point(0, -4), hero = new Climber(place, { ...at, y: at.y + 0.05 }, 0);
  let all: DeckFight;
  const fight = new Fight({ level: 1, seed, hero, place, nav: deck, aboard: () => all.aboard, moved: () => { rides.tick(hero); all.moved(); } });
  all = new DeckFight(fight, deck);
  const ring = new Ring(fight), cues: string[] = [], worn: unknown[] = [], sounds: string[] = [];
  // (who goes over the edge is put back, as the page does it; and a bot does not know how to climb up from the platform at the car's end, nor from an edge it hangs at)
  let low = 0; const back = (): void => { low = (hero.grounded || hero.st === 'hang') && hero.pos.y < 1.5 ? low + M.tick : 0; if (hero.dead || hero.pos.y < -4 || low > 2) { const p = deck.point(0, 0); hero.revive({ ...p, y: p.y + 0.05 }, 0, fight.fighter.maxHp); if (fight.fighter.down) fight.fighter.revive(); } };
  const game = { id: 'car', scene: new THREE.Scene(), cam: new SpringCamera(place.phys), hero, fight, deck, rides, drift: { gone: 0, speed: 4, to: 4 }, marks: {}, put: () => {}, cue: (n: string) => cues.push(n), sound: (n: string) => sounds.push(n), wears: (f: unknown) => worn.push(f) } as unknown as Game;
  const cue = { place: game, game, fresh: true } as unknown as Cue;
  ring.run(0.3);
  if (departing) { deck.ride.at = null; deck.ride.to = 1; }
  /** the beat to its end: how it ended, and after how long */
  const play = async (beat: typeof three, secs: number, each?: (t: number) => void, fresh = true) => {
    const p = await beat({ ...cue, fresh });
    for (let t = 0; t < secs; t += M.tick) { ring.tick(); back(); each?.(t); const s = p.tick(M.tick); if (s !== 'on') { p.stop(); return { s, t }; } }
    p.stop(); return { s: 'on', t: secs };
  };
  return { ring, fight, deck, hero, game, cues, worn, sounds, play, local: (f: { pos: { x: number; y: number; z: number } }) => toCar(deck.pose, f.pos), whole: () => { fight.fighter.hp = fight.fighter.maxHp; } };
}

it('the first link stays threaded through the actual belt ring during a throw and the catch', async () => {
  const r = await roof(), crew = new Crew(r.game, r.deck);
  let suit!: Parameters<Game['wears']>[1], ring!: THREE.Object3D;
  r.game.wears = (_, body) => { suit = body; };
  const at = r.deck.point(.8, 2);
  const f = crew.comes({ role: CREW[0], hp: 1, way: t => t > 0 ? null : { p: at, walks: true } });
  suit.group.traverse(o => {
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.TorusGeometry && o.parent?.name === 'hips') ring = o;
  });
  expect(ring).toBeDefined();
  const m = new THREE.Matrix4(), link = new THREE.Vector3(), hip = new THREE.Vector3();
  let worst = 0, free = 0, held = 0;
  for (let t = 0; t < 3; t += M.tick) {
    r.ring.tick();
    crew.tick();
    suit.draw(M.tick, r.hero.pos);
    crew.lines.draw(crew.men);
    if (!f.line) continue;
    if (f.grounded && t > 1 && !free) f.hurl(4, 0, 5.2);
    if (f.st !== 'air') continue;
    if (f.line.held) held++; else free++;
    crew.lines.mesh.getMatrixAt(0, m);
    link.set(0, -.5 / 1.02, 0).applyMatrix4(m);
    worst = Math.max(worst, link.distanceTo(ring.getWorldPosition(hip)));
  }
  expect(free).toBeGreaterThan(25);
  expect(held).toBeGreaterThan(25);
  expect(worst).toBeLessThan(.005);
  crew.lines.dispose();
});

it.each([[-1, 60], [1, 60], [-1, 30], [1, 30]])('the safety line bends over rail %i and catches without a jump, then he climbs over it at %i Hz', async (side, hz) => {
  const r = await roof(1, hz === 30), d = r.deck, crew = new Crew(r.game, d);
  const rim = d.hx - RAIL.in, at = d.point(-.45 * side, 5);
  let suit!: Parameters<Game['wears']>[1];
  r.game.wears = (_, body) => { suit = body; };
  const f = crew.comes({ role: CREW[0], hp: 1, climbs: 1, way: t => t > 0 ? null : { p: at, walks: true } });
  let sent = false, held = false, snag = 0, over = 0, back = 0, sharpest = Infinity;
  const boots = ['toeL', 'toeR'].map(id => suit.group.getObjectByName(id)!);
  const hands = ['L', 'R'].map(s => suit.group.getObjectByName('socket:grip' + s)!);
  const crossed = new Map<THREE.Object3D, number>();
  const previous = new Map<THREE.Object3D, { x: number; y: number }>();
  let planted = 0, stretch = 0;
  let catchAt = 0, brace = Infinity;
  const m = new THREE.Matrix4(), node = new THREE.Vector3();
  for (let t = 0; t < 8; t += M.tick) {
    const old = r.local(f);
    r.ring.tick();
    crew.tick();
    const picture = hz === 60 || !(Math.round(t / M.tick) % 2);
    if (picture) suit.draw(1 / hz, r.hero.pos);
    const p = r.local(f);
    if (!sent && f.line && f.grounded) {
      f.carry(h => ({ ...at, y: h.y }), 0);
      f.hurl(4 * side, 0, 5.2);
      sent = true;
    } else if (sent) {
      if (!over && side * p.x >= rim) over = p.y - d.y;
      if (!held && f.line?.held) {
        snag = Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z);
        held = true; catchAt = t;
        crew.lines.draw(crew.men);
        for (let i = 0; i < crew.lines.mesh.count; i++) {
          crew.lines.mesh.getMatrixAt(i, m);
          const q = toCar(d.pose, node.set(0, .5 / 1.02, 0).applyMatrix4(m));
          sharpest = Math.min(sharpest, Math.hypot(q.x * side - rim, q.y - d.y - RAIL.high));
        }
      }
      if (picture && held && f.line?.held && t > catchAt + .2 && p.y < d.y - .5) for (const boot of boots) {
        brace = Math.min(brace, toCar(d.pose, boot.getWorldPosition(node)).x * side - d.hx);
      }
      // On the way back the weight passes to the pipe. Use the actual
      // rail measurement and both hand sockets, independent of the line.
      if (picture && held && t > catchAt + 1 && p.y > d.y - .7) {
        const local = (o: THREE.Object3D) => toCar(d.pose, o.getWorldPosition(node));
        const holding = hands.every(o => {
          const q = local(o);
          return Math.hypot(q.x * side - rim, q.y - d.y - RAIL.high) < .1;
        });
        stretch = holding ? stretch + 1 / hz : 0;
        planted = Math.max(planted, stretch);
        for (const boot of boots) {
          const q = local(boot), x = q.x * side - rim, y = q.y - d.y - RAIL.high, was = previous.get(boot);
          if (!crossed.has(boot) && was && was.x >= 0 && x < 0) crossed.set(boot, was.y + (y - was.y) * was.x / (was.x - x));
          previous.set(boot, { x, y });
        }
      }
      if (held && side * p.x < rim && !back) back = p.y - d.y;
      if (held && f.grounded) break;
    }
  }
  expect(over).toBeGreaterThan(RAIL.high);
  expect(snag).toBeLessThan(.25);
  expect(sharpest).toBeLessThan(.045);
  expect(brace).toBeGreaterThan(0);
  expect(brace).toBeLessThan(.12);
  if (process.env.SAY) console.log({ planted, crossed: [...crossed.values()] });
  expect(planted).toBeGreaterThan(.32);
  expect(crossed.size).toBe(2);
  expect(Math.min(...crossed.values())).toBeGreaterThan(RAIL.tube);
  expect(back).toBeGreaterThan(RAIL.high + .1);
  expect(f.grounded).toBe(true);
  expect(f.line?.held).toBe(false);
  const decks = r.ring.of('deck_impact');
  expect(decks).toHaveLength(1);
  expect(decks[0].foe).toBe(f);
  expect(decks[0].speed).toBeGreaterThan(6);
  expect(decks[0].speed).toBeLessThan(12);
  expect(toCar(d.pose, decks[0].at).y).toBeCloseTo(d.y, 2);
  expect(r.sounds.filter(s => s === 'line-tight')).toHaveLength(1);
  crew.lines.dispose();
});

it.each([[1, ROOF.edge], [-1, 1.1], [1, 2.6], [-1, 3.05]])('a throw on side %i starting %fm inside the car clears the handrail before the safety line catches', async (side, gap) => {
  const r = await roof(), d = r.deck;
  let thrown: (typeof r.fight.foes)[number] | undefined, sent = 0, held = 0, crest = 0, across = 0;
  await r.play(three, 6, t => {
    if (!thrown) {
      thrown = r.fight.foes.find(f => f.line && f.grounded);
      if (!thrown) return;
      const p = d.point((d.hx - gap) * side, 2);
      thrown.carry(at => ({ ...p, y: at.y }), 0);
      thrown.hurl(4 * side, 0, 5.2);
      sent = t;
    } else if (!held) {
      const at = r.local(thrown), lift = at.y - d.y;
      crest = Math.max(crest, lift);
      if (at.x * side >= d.hx && !across) across = lift;
      if (thrown.line?.held) held = t - sent;
    }
  });
  expect(across).toBeGreaterThan(ROOF_RAIL);
  expect(crest).toBeLessThan(1.85);
  expect(held).toBeGreaterThan(.4);
  expect(held).toBeLessThan(1);
  expect(r.sounds).toContain('line-tight');
});

it('a guard crossing the roof sounds his boot as it plants and goes quiet while the moving car carries him', async () => {
  const r = await roof(12, true), crew = new Crew(r.game, r.deck);
  let suit!: Parameters<Game['wears']>[1];
  r.game.wears = (_, body) => { suit = body; };
  const f = crew.comes({ role: CREW[0], hp: 1, way: t => ({
    p: r.deck.point(.6, 2 - 3 * Math.min(1.7, t)), walks: true, rides: t > 1.7,
  }) });
  const events: { side: string; t: number }[] = [];
  r.fight.on(e => {
    if (e.type !== 'deck_step') return;
    expect(e.foe).toBe(f);
    expect(e.at.y).toBeCloseTo(r.deck.point(0, 0).y, 3);
    expect(e.speed).toBeCloseTo(3, 2);
    expect(e.wet).toBe(0);
    const toe = suit.group.getObjectByName('toe' + e.side)!;
    toe.updateWorldMatrix(true, false);
    const m = toe.matrixWorld.elements;
    expect(Math.hypot(e.at.x - m[12], e.at.z - m[14])).toBeLessThan(.08);
    events.push({ side: e.side, t: r.fight.time });
  });
  const start = r.fight.time;
  for (let i = 0; i < 210; i++) {
    r.ring.tick();
    crew.tick();
    if (i % 2) suit.draw(1 / 30, r.hero.pos);
  }
  expect(events.length).toBeGreaterThan(2);
  expect(new Set(events.map(e => e.side))).toEqual(new Set(['L', 'R']));
  for (let i = 1; i < events.length; i++) expect(events[i].t - events[i - 1].t).toBeGreaterThan(.12);
  expect(events.at(-1)!.t - start).toBeLessThan(1.9);
});

it('the car carries its water under cover and after the opening shower', async () => {
  const r = await roof(), { deck } = r, at = deck.point(0, .5);
  const air = { now: 0, wet: .61, dry: () => true, begins() {} };
  cityIs({} as never, { where: () => null, round: async () => {}, stands: () => true, phone: false, indoors() {}, power: () => false, weather: air });
  try {
    // His sole probes ten centimetres up. Neither the cabin nor the
    // umbrella should sound soaked now that the rain has stopped.
    expect(surfaceWater({ ...at, y: at.y + .1 }, deck)).toBe(.61);
    expect(surfaceWater({ ...at, y: at.y - 2 }, deck)).toBe(0);
    expect(surfaceWater({ ...at, y: at.y + 1.9 }, deck)).toBe(0);
    expect(surfaceWater(deck.point(deck.hx + .01, .5), deck)).toBe(0);
    expect(surfaceWater(at, null)).toBe(0);
    await r.play(ten, 4);
    const impacts = r.ring.of('deck_impact');
    expect(impacts).toHaveLength(10);
    expect(impacts.every(e => e.wet === .61)).toBe(true);
    air.wet = .04;
    expect(surfaceWater(at, deck)).toBe(0);
    air.now = 1.35;
    expect(surfaceWater(at, null)).toBe(0);
    air.dry = () => false;
    expect(surfaceWater(at, null)).toBe(1.35);
    expect(surfaceWater(at, deck)).toBe(1.35);
  } finally { cityIs(null); }
});

it('the ten launch from stationary walks, clearing the rim as the car accelerates away', async () => {
  const r = await roof(1, true);
  const waiting = new Map<number, { x: number; y: number; z: number }>(), rose = new Set<number>(), landed = new Set<number>();
  let nearest = Infinity, drift = 0, speed = 0, low = Infinity;
  await r.play(ten, 3.6, () => {
    for (const f of r.fight.foes) {
      const l = r.local(f), p = f.pos;
      if (f.line) { landed.add(f.id); continue; }
      if (!waiting.has(f.id)) waiting.set(f.id, { ...p });
      const at = waiting.get(f.id)!;
      if (f.grounded) {
        drift = Math.max(drift, Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z));
        expect(Math.abs(l.x)).toBeGreaterThan(r.deck.hx + .2);
      } else if (p.y > at.y + .045) rose.add(f.id);
      if (Math.abs(l.x) > r.deck.hx - M.bodyRadius) low = Math.min(low, l.y - r.deck.y);
      speed = Math.max(speed, Math.hypot(f.vel.x, f.vel.z));
    }
  });
  for (const a of waiting.values()) for (const b of waiting.values()) if (a !== b) nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.z - b.z));
  expect(r.deck.pose.z).toBeGreaterThan(6);
  expect(waiting.size).toBe(10);
  expect(nearest).toBeGreaterThan(.8);
  expect(drift).toBeLessThan(.002);
  expect(rose.size).toBe(10);
  expect(low).toBeGreaterThan(ROOF_RAIL + .3);
  expect(speed).toBeGreaterThan(1.5);
  expect(speed).toBeLessThan(6.5);
  expect(landed.size).toBe(10);
});

it('the first jump is readable before its descent without aiming the player or losing the roof', async () => {
  const r = await roof(), { game, hero, deck } = r, { cam } = game;
  const at = deck.point(1.4, -6);
  hero.teleport({ ...at, y: at.y + M.bodySkin }, -Math.PI / 2);
  cam.yaw = Math.PI / 2; cam.pitch = .054;
  for (let i = 0; i < 30; i++) cam.update(1 / 30, hero.pos, 16 / 9);
  const beat = await ten({ game, place: game, fresh: false, tries: 0, other: () => null });
  const screen = (p: typeof at, up: number) => {
    const dx = p.x - cam.eye.x, dz = p.z - cam.eye.z;
    const d = -Math.sin(cam.look.yaw) * dx - Math.cos(cam.look.yaw) * dz;
    return Math.tan(Math.atan2(p.y + up - cam.eye.y, d) - cam.look.pitch) / Math.tan(cam.fov * Math.PI / 360);
  };
  let seen = 0, top = 0, low = 0;
  for (let i = 0; i < 105; i++) {
    r.ring.tick(); beat.tick(M.tick);
    if (i % 2) continue;
    const t = i * M.tick, wish = beat.shot!;
    // The preceding grapple is looking down over the rail on return.
    const tilt = -.32 * Math.exp(-4.2 * t);
    Object.assign(cam.shot, { boom: wish.boom, tilt: tilt + (wish.tilt ?? 0), rise: wish.rise });
    cam.update(2 * M.tick, hero.pos, 16 / 9);
    Object.assign(cam.shot, { boom: 1, tilt, rise: 0 });
    if (t > .22 && t < .72) {
      if (screen(r.fight.foes[0].pos, 1.72) < .99) seen += 2 * M.tick;
      low = Math.min(low, screen(hero.pos, .14));
      top = Math.max(top, screen(hero.pos, 1.68));
    }
  }
  expect(seen).toBeGreaterThan(.25);
  expect(top).toBeLessThan(1);
  expect(low).toBeGreaterThan(-1);
  expect(cam.pitch).toBeCloseTo(.054, 5);
  expect(cam.yaw).toBeCloseTo(Math.PI / 2, 5);
  expect(beat.shot?.boom).toBeCloseTo(.74, 4);
  expect(beat.shot?.rise).toBeCloseTo(-.2, 4);
  beat.stop();
});

it('leaves a deliberate look alone, even midway through the jump', async () => {
  const { game: { cam }, hero } = await roof();
  const at = { ...hero.pos, z: hero.pos.z - 3, y: hero.pos.y + 6 };
  for (let i = 0; i < 20; i++) cam.update(1 / 30, hero.pos, 16 / 9);
  const behind = firstJump(cam, hero.pos, { ...at, z: hero.pos.z + 3 });
  const ahead = firstJump(cam, hero.pos, at);
  for (let i = 0; i < 28; i++) { behind.tick(M.tick); ahead.tick(M.tick); }
  expect(behind.shot.boom).toBe(.74);
  expect(ahead.shot.boom).toBeGreaterThan(1.1);
  cam.turn(.4, -.08);
  for (let i = 0; i < 18; i++) ahead.tick(M.tick);
  expect(ahead.shot.boom).toBe(.74);
  expect(ahead.shot.rise).toBe(-.2);
  expect(Math.abs(ahead.shot.tilt)).toBe(0);
});

it('all ten carry their actual descent velocity into the last step and clip only at the deck', async () => {
  const r = await roof(), land = new Map<number, number>(), fastest = new Map<number, number>();
  let settling = 0;
  await r.play(ten, 4, t => {
    for (const f of r.fight.foes) {
      const left = f.mind?.look?.landsIn;
      if (!f.line) {
        fastest.set(f.id, Math.min(fastest.get(f.id) ?? 0, f.vel.y));
        if (f.vel.y < -1) {
          expect(left).toBeGreaterThan(0);
          expect(f.grounded).toBe(false);
        }
      } else if (!land.has(f.id)) {
        expect(fastest.get(f.id)).toBeLessThan(-18);
        expect(r.local(f).y - r.deck.y).toBeCloseTo(M.bodySkin, 2);
        const impact = r.ring.of('deck_impact').at(-1)!;
        expect(impact?.foe.id).toBe(f.id);
        expect(impact.speed).toBeCloseTo(-fastest.get(f.id)!, 1);
        expect(impact.wet).toBe(0);
        expect(toCar(r.deck.pose, impact.at).y).toBeCloseTo(r.deck.y, 2);
        expect(left).toBe(0);
        land.set(f.id, t);
      } else if (left !== undefined && left < 0) settling++;
    }
  });
  expect(land.size).toBe(10);
  expect(r.ring.of('deck_impact')).toHaveLength(10);
  expect(settling).toBeGreaterThan(100);
  const times = [...land.values()];
  for (const [i, t] of times.entries()) expect(Math.abs(t - times[0] - i * ROOF.apart.ten)).toBeLessThan(M.tick + .001);
  expect(r.sounds.filter(id => id === 'clack')).toHaveLength(10);
});

it.each([1, -1])('on a departing car the climbing crew stay with end %i until all three are on the roof', async end => {
  const r = await roof(13, true), start = r.deck.point(0, -end * 4);
  r.hero.revive({ ...start, y: start.y + .05 }, end > 0 ? 0 : Math.PI, r.fight.fighter.maxHp);
  const opening = await three({ place: r.game, game: r.game, fresh: true } as unknown as Cue);
  const hooked = new Map<number, number>();
  const z0 = r.deck.pose.z;
  for (let t = 0; t < 3.8; t += M.tick) {
    r.ring.tick();
    opening.tick(M.tick);
    expect(r.fight.foes).toHaveLength(3);
    for (const f of r.fight.foes) {
      const local = r.local(f);
      if (!f.line) {
        expect(end * local.z).toBeGreaterThan(r.deck.hz - 1.1);
        expect(end * local.z).toBeLessThan(r.deck.hz + .46);
      } else if (!hooked.has(f.id)) {
        expect(end * local.z).toBeCloseTo(r.deck.hz - 1, 1);
        expect(local.y).toBeCloseTo(r.deck.y, 1);
        expect(f.grounded).toBe(true);
        hooked.set(f.id, t);
      }
      expect(f.line?.held).not.toBe(true);
    }
  }
  expect(Math.abs(r.deck.pose.z - z0)).toBeGreaterThan(7);
  expect(hooked.size).toBe(3);
  for (const [i, t] of [...hooked.values()].entries()) expect(t).toBeCloseTo(1.25 + i * ROOF.apart.three, 1);
  opening.stop();
});

it.each([[1, 60], [-1, 60], [1, 30], [-1, 30]])('the three hang on the top chain at end %i, get both boots over it and land on the moving sheet (%i Hz)', async (end, hz) => {
  const r = await roof(4, true), d = r.deck, z = d.hz - RAIL.in, start = d.point(0, -end * 4);
  r.hero.revive({ ...start, y: start.y + .05 }, end > 0 ? 0 : Math.PI, r.fight.fighter.maxHp);
  const bodies: Parameters<Game['wears']>[1][] = [];
  r.game.wears = (_, body) => { bodies.push(body); };
  const opening = await three({ place: r.game, game: r.game, fresh: true } as unknown as Cue);
  const node = new THREE.Vector3(), top = (x: number) => d.y + 1.04 - .13 * (1 - (x / 1.75) ** 2);
  const near = (part: THREE.Object3D) => {
    const p = toCar(d.pose, part.getWorldPosition(node));
    p.z *= end;
    return p;
  };
  const actors = bodies.map(b => ({
    hands: ['L', 'R'].map(s => b.group.getObjectByName('socket:grip' + s)!),
    boots: ['L', 'R'].map(s => b.group.getObjectByName('toe' + s)!),
  }));
  const held = [0, 0, 0], crossed = new Map<THREE.Object3D, number>();
  const prev = new Map<THREE.Object3D, ReturnType<typeof near>>();
  for (let t = 0; t < 3.65; t += M.tick) {
    r.ring.tick();
    opening.tick(M.tick);
    if (hz === 30 && Math.round(t / M.tick) % 2) continue;
    for (const [i, { hands, boots }] of actors.entries()) {
      bodies[i].draw(1 / hz, r.hero.pos);
      if (hands.every(o => { const p = near(o); return Math.hypot(p.y - top(p.x), p.z - z) < .1; })) held[i]++;
      for (const toe of boots) {
        const old = prev.get(toe), here = near(toe);
        if (!crossed.has(toe) && old && old.z >= z && here.z < z) {
          const k = (old.z - z) / (old.z - here.z);
          crossed.set(toe, old.y + (here.y - old.y) * k - top(here.x));
        }
        prev.set(toe, here);
      }
    }
  }
  if (process.env.SAY) console.log({ held, crossed: [...crossed.values()] });
  expect(Math.min(...held) / hz).toBeGreaterThan(.15);
  expect(crossed.size).toBe(6);
  expect(Math.min(...crossed.values())).toBeGreaterThan(.035);
  expect(r.ring.of('deck_impact')).toHaveLength(3);
  opening.stop();
});

it('three come up at the far end, clip on, fight one at a time, and hang on their lines when they are thrown', async () => {
  const r = await roof(), first = new Map<unknown, { z: number; clipped: boolean }>(); r.ring.play(); let most = 0;
  let calls = false;
  const end = await r.play(three, 150, () => {
    // (called out as the first hook goes on, and not before)
    if (!r.cues.length) calls = !r.fight.foes.some((f) => f.line);
    r.whole(); const up = r.fight.foes.filter((f) => f.act && f.alive); most = Math.max(most, up.length);
    for (const f of r.fight.foes) if (f.act && !first.has(f)) first.set(f, { z: r.local(f).z, clipped: !!f.line });
  });
  expect(end.s).toBe('done'); expect(r.worn.length).toBe(3); expect(most).toBe(1);
  // (nobody lifts his stick before his hook is on)
  expect([...first.values()].every((x) => x.clipped)).toBe(true);
  expect(r.cues[0]).toBe('clip'); expect(calls).toBe(true); expect(r.cues.filter((c) => c === 'first-on-his-line').length).toBe(r.sounds.includes('line-tight') ? 1 : 0);
  // the first one swings wide and slow, and nothing else
  const his = r.ring.of('tell').filter((e) => e.tell.foe === (r.worn[0] as typeof e.tell.foe));
  for (const e of his) { expect(e.tell.attack.id).toBe('swing'); expect(e.tell.strikeAt - e.tell.t0).toBeGreaterThan(1.1); }
  expect(end.t).toBeGreaterThan(12); expect(end.t).toBeLessThan(110);
}, 60_000);
it('who is off the roof and never comes back counts as beaten, and who climbs up his line does so long before that', async () => {
  const r = await roof(2); r.ring.play(); let stuck: (typeof r.fight.foes)[number] | null = null, since = 0, counted = -1, longest = 0; const off = new Map<unknown, number>();
  const end = await r.play(three, 170, (t) => {
    r.whole(); if (!stuck) { stuck = r.fight.foes.find((f) => f.line && !f.line.held && f.alive) ?? null; since = t; }
    // (one of them is held out beyond the car's end, where no blade gets at him)
    if (stuck && !stuck.yielded) { const p = r.deck.point(0, r.deck.hz + 30); Object.assign(stuck.pos, { x: p.x, y: p.y - 10, z: p.z }); } else if (stuck && counted < 0) counted = t - since;
    for (const f of r.fight.foes) if (f !== stuck && f.line?.held && f.line.climbs) { off.set(f, (off.get(f) ?? 0) + M.tick); longest = Math.max(longest, off.get(f)!); } else off.delete(f);
  });
  expect(end.s).toBe('done'); expect(counted).toBeGreaterThan(11); expect(counted).toBeLessThan(14); expect(longest).toBeLessThan(8);
}, 60_000);
it('nobody of the ten stands with half of him over the edge', async () => {
  const r = await roof(4); r.ring.play(); const long = new Map<unknown, number>(), hung = new Map<unknown, number>(); let worst = 0;
  // (whoever has just come back up his line is still climbing over it)
  await r.play(ten, 40, (t) => { r.whole(); for (const f of r.fight.foes) { if (f.line?.held) hung.set(f, t); const n = t - (hung.get(f) ?? -9) > 2 && f.alive && f.st === 'fight' && f.line && !f.line.held && (Math.abs(r.local(f).x) > r.deck.hx - 0.35 || Math.abs(r.local(f).z) > r.deck.hz - 0.35) ? (long.get(f) ?? 0) + M.tick : 0; long.set(f, n); worst = Math.max(worst, n); } });
  if (process.env.SAY) console.log('EDGE', worst.toFixed(2));
  expect(worst).toBeLessThan(0.5);
}, 60_000);
// (a railing holds the hero at the car's ends, and a man stood outside it: 24 December 2026)
it.each([1, -1])('whoever stands outside the railing at an end of the car is back inside within a second, end %s', async (end) => {
  const r = await roof(4); let man: (typeof r.fight.foes)[number] | null = null, t0 = -1, back = -1;
  await r.play(ten, 16, (t) => {
    r.whole(); if (t < 5 || back >= 0) return;
    if (!man) { man = r.fight.foes.find((f) => f.st === 'fight' && !!f.line && !f.line.held && f.grounded) ?? null; if (!man) return; t0 = t; const to = r.deck.point(0.3, end * (r.deck.hz - 0.05)), { y } = man.pos; man.carry(() => ({ ...to, y }), 0); return; }
    if (Math.abs(r.local(man).z) < r.deck.hz - 0.35) back = t - t0;
  });
  expect(back).toBeGreaterThan(0); expect(back).toBeLessThan(1);
}, 60_000);
it('one of the three climbs back up his line, once', async () => {
  const r = await roof(2); let up = 0, was = false; r.ring.play();
  const p = await three({ place: r.game, game: r.game, fresh: true } as unknown as Cue);
  for (let t = 0; t < 4; t += M.tick) { r.ring.tick(); p.tick(M.tick); r.whole(); }
  const him = r.fight.foes.find((f) => f.line?.climbs)!; expect(him).toBeDefined();
  for (let n = 0; n < 2; n++) {
    him.hurl(6, 0, 5); let held = false;
    for (let t = 0; t < 8; t += M.tick) { r.ring.tick(); p.tick(M.tick); r.whole(); held ||= !!him.line?.held; if (was && !him.line?.held) up++; was = !!him.line?.held; }
    expect(held).toBe(true); expect(him.alive).toBe(true);
  }
  expect(up).toBe(1);
}, 60_000);
it('the line stops, the other car comes, and five walk over the plank and never beside it; the first lifts his stick for a full second', async () => {
  const r = await roof(3); r.ring.play(); let air = 0, soon = 0, came = Infinity; const two = twoCars(r.game);
  let first = Infinity, boots = Infinity;
  const end = await r.play(five, 220, (t) => {
    if (r.sounds.includes('boots')) boots = Math.min(boots, t);
    r.whole(); if (two.plank) came = Math.min(came, t); if (r.fight.foes.some((f) => f !== two.guard && r.deck.on(f.pos))) first = Math.min(first, t);
    for (const f of r.fight.foes) if (f !== two.guard && !f.line) {
      const l = r.local(f), on = two.far.on(f.pos, false, 0.05) || r.deck.on(f.pos, false, 0.05), wood = !!two.plank && Math.abs(l.z - 3) < 0.45 && l.x > 2 && l.x < 15.2;
      if (!on && !wood) air++; if (!two.plank && !two.far.on(f.pos, false, 0.05) && t < came) soon++;
    }
  }, false);
  expect(r.game.drift.to).toBe(0);
  // (nothing to do for a breath, no longer: the plank lies soon after the last of the three, and its bang and the boots on it are heard)
  expect(came).toBeLessThan(5); expect(first).toBeLessThan(9); expect(r.sounds[0]).toBe('car-stop'); expect(r.sounds).toContain('plank'); expect(boots).toBeLessThan(3);
  if (process.env.SAY) console.log('FIVE boots', boots.toFixed(1), 'plank', came.toFixed(1), 'first over', first.toFixed(1), 'all', end.t.toFixed(0));
  expect(soon).toBe(0); expect(air).toBe(0); expect(end.s).toBe('done'); expect(two.plank).toBeNull();
  // five and the man at the brake, who stays where he is
  expect(r.worn.length).toBe(6); expect(two.guard!.awake).toBe(false); expect(two.far.on(two.guard!.pos)).toBe(true);
  const his = r.ring.of('tell').filter((e) => e.tell.foe === (r.worn.find((f) => f !== two.guard) as typeof e.tell.foe));
  expect(his.length).toBeGreaterThan(0);
  for (const e of his) { expect(e.tell.attack.id).toBe('high'); expect(e.tell.strikeAt - e.tell.t0).toBeGreaterThan(0.95); }
}, 90_000);
it.each([2.6, 3, 3.4])('who is thrown off where the plank lies hangs beside it, and does not lie on it (z %d)', async (z) => {
  const r = await roof(9), p = await five({ place: r.game, game: r.game, fresh: true } as unknown as Cue), two = twoCars(r.game); let him: (typeof r.fight.foes)[number] | undefined;
  const on = (secs: number, until = () => false): void => { for (let t = 0; t < secs && !until(); t += M.tick) { r.whole(); r.ring.tick(); p.tick(M.tick); } };
  on(20, () => !!(him = r.fight.foes.find((f) => f !== two.guard && f.line && f.grounded && !f.act)));
  Object.assign(him!.pos, r.deck.point(1.4, z)); him!.hurl(1, 0, 5); on(3);
  expect(two.plank).not.toBeNull(); expect(him!.alive).toBe(true); expect(him!.line!.held).toBe(true); expect(r.local(him!).x).toBeGreaterThan(r.deck.hx); p.stop();
}, 60_000);
it.each([[0.06, true], [0.16, false]])('a block %d s before the blow: over the edge goes one of the five, %s', async (before, over) => {
  const r = await roof(7), p = await five({ place: r.game, game: r.game, fresh: true } as unknown as Cue), two = twoCars(r.game), got: boolean[] = []; let down = false, held = false;
  r.fight.on((e) => { if (e.type === 'parry') got.push(e.precise); });
  for (let t = 0; t < 25 && got.length < 1; t += M.tick) {
    r.whole(); const tell = r.fight.foes.map((x) => x.act?.tell).find((x) => x && !x.struck && x.foe !== two.guard);
    if (tell) r.ring.look.yaw = Math.atan2(r.hero.pos.x - tell.foe.pos.x, r.hero.pos.z - tell.foe.pos.z);
    if (tell && !down && tell.strikeAt - r.fight.time < before) { down = true; r.ring.hand.press('parry'); }
    r.ring.tick(); p.tick(M.tick);
  }
  r.ring.hand.release('parry'); for (let t = 0; t < 1.5; t += M.tick) { r.whole(); r.ring.tick(); p.tick(M.tick); held ||= r.fight.foes.some((f) => f.alive && !!f.line?.held); }
  expect(got).toEqual([over]); expect(held).toBe(over); p.stop();
}, 60_000);
it('he is beaten, and the same beat begins again with nobody left over from before', async () => {
  const r = await roof(6), cue = { place: r.game, game: r.game, fresh: true } as unknown as Cue;
  for (const [beat, men] of [[three, 3], [ten, 10], [ho, 1]] as const) {
    const p = await beat(cue); let s = 'on';
    for (let t = 0; t < 7 && s === 'on'; t += M.tick) { r.ring.tick(); if (t > 5 && beat !== ho) r.fight.fighter.alive = false; s = p.tick(M.tick); }
    p.stop(); const again = await beat(cue);
    expect(r.fight.foes.filter((f) => !f.gone).length).toBe(men); if (beat !== ho) expect(s).toBe('lost');
    r.fight.fighter.revive(); r.fight.fighter.hp = r.fight.fighter.maxHp;
    for (let t = 0; t < 1; t += M.tick) { r.ring.tick(); expect(again.tick(M.tick)).toBe('on'); }
    again.stop(); expect(r.fight.foes.filter((f) => !f.gone && f.alive).length).toBe(0);
  }
}, 60_000);
it('ten drop from the pylon within three seconds, ten hooks go on, and none of them gives up; who only hangs is out of it', async () => {
  const r = await roof(4); let there = Infinity, gaveUp = false; r.ring.play();
  const end = await r.play(ten, 240, (t) => { r.whole(); if (r.sounds.filter((s) => s === 'clack').length >= 10) there = Math.min(there, t); gaveUp ||= r.fight.foes.some((f) => f.yielded && !f.line?.held); });
  expect(r.worn.length).toBe(10); expect(there).toBeLessThan(4.2); expect(gaveUp).toBe(false); expect(end.s).toBe('done'); expect(r.fight.fighting).toBe(false);
}, 90_000);
it('the ten fight him as three, three, two and two: whoever waits strikes nobody, and a cut in passing does not bring him in', async () => {
  const r = await roof(2); r.ring.play(); const foes = r.worn as { alive: boolean; gone: boolean; yielded: boolean; act: unknown; line: { held: boolean; climbs: boolean } | null }[], lots = ROOF.waves.map((n, w) => { const from = ROOF.waves.slice(0, w).reduce((s, x) => s + x, 0); return Array.from({ length: n }, (_, i) => from + i); });
  const first = new Map<number, number>(), gone = new Map<number, number>();
  const end = await r.play(ten, 240, (t) => { r.whole(); foes.forEach((f, i) => { if (f.act && !first.has(i)) first.set(i, t); if (!f.alive || f.gone || f.yielded || (f.line?.held && !f.line.climbs)) { if (!gone.has(i)) gone.set(i, t); } }); });
  expect(end.s).toBe('done'); expect(end.t).toBeGreaterThan(50); expect(end.t).toBeLessThan(110);
  // (one man of ten may come early: a shot or a finisher brings him in)
  let early = 0; for (let w = 1; w < lots.length; w++) { const before = Math.max(...lots[w - 1].map((i) => gone.get(i) ?? Infinity)); for (const i of lots[w]) if ((first.get(i) ?? Infinity) < before) early++; }
  expect(early, JSON.stringify([[...first], [...gone]])).toBeLessThanOrEqual(1);
}, 90_000);
it('keeps all five pads on the wire as Ho crosses the moving roof and the tools swing', async () => {
  const r = await roof(5, true);
  let suit!: Parameters<Game['wears']>[1];
  r.game.wears = (_, body) => { suit = body; };
  let frames = 0, skew = 0, swing = 0, wrist = 0, strike = 0;
  const dir = (part: THREE.Object3D, x: number, y: number) => new THREE.Vector3(x, y, 0).transformDirection(part.matrixWorld);
  const up = new THREE.Vector3(0, -1, 0);
  await r.play(ho, 9, () => {
    if (frames++ % 2) return;
    suit.draw(2 * M.tick, r.hero.pos);
    suit.group.updateMatrixWorld();
    let bucket!: THREE.Object3D;
    suit.group.traverse(o => { if (o.userData.level) bucket = o; });
    const socket = bucket.parent!, hand = socket.parent!, elbow = hand.parent!;
    const fore = hand.getWorldPosition(new THREE.Vector3()).sub(elbow.getWorldPosition(new THREE.Vector3()));
    wrist = Math.max(wrist, dir(hand, 0, 1).angleTo(fore));
    skew = Math.max(skew, dir(bucket, -1, 0).angleTo(dir(socket, 0, 1)));
    swing = Math.max(swing, dir(bucket, 0, -1).angleTo(up));
    strike = Math.max(strike, bucket.userData.strike);
    if (frames !== 41) return;
    const glove = suit.group.getObjectByName('skin') as THREE.SkinnedMesh;
    const { position, skinIndex } = glove.geometry.attributes;
    const where = socket.matrixWorld.clone().invert().multiply(glove.matrixWorld);
    const pads: number[] = [], p = new THREE.Vector3();
    let before = '';
    for (let i = 0; i < position.count; i++) {
      const bone = glove.skeleton.bones[skinIndex.getX(i)].name;
      if (!/^(th|mi)L/.test(bone)) continue;
      // Each digit starts again at its base, even on the shared joints.
      if (bone.endsWith('1') && before !== bone) pads.push(Infinity);
      before = bone;
      glove.applyBoneTransform(i, p.fromBufferAttribute(position, i)).applyMatrix4(where).divideScalar(1.68 / 1.75);
      if (Math.abs(p.y) > .047) continue;
      const edge = .008 + Math.max(0, Math.abs(p.y) - .034) / 13;
      pads[pads.length - 1] = Math.min(pads[pads.length - 1], Math.hypot(p.x, p.z) - edge);
    }
    expect(pads).toHaveLength(5);
    expect(Math.max(...pads.map(Math.abs))).toBeLessThan(.0012);
  });
  expect(skew).toBeLessThan(.001);
  expect(swing).toBeGreaterThan(.07);
  expect(swing).toBeLessThan(.131);
  expect(wrist).toBeLessThan(.75);
  expect(strike).toBeGreaterThan(.64);
  const notes = r.sounds.filter(s => s === 'pail-blades');
  expect(notes.length).toBeGreaterThan(0);
  expect(notes.length).toBeLessThan(8);
});

it.each(['stands', 'cuts', 'steps aside'])('Ho goes over the side by himself, whatever he does: he %s', async (does) => {
  const r = await roof(5), away = () => { if (does === 'cuts') r.ring.hand.tap('attack'); if (does === 'steps aside') r.ring.hand.move.x = 1; };
  // (he stands on the way from the hatch to the edge)
  if (does === 'stands') r.hero.teleport({ ...r.deck.point(0.6, -2.4) }, 0);
  let clacks = 0, close = 9;
  const end = await r.play(ho, 12, (t) => { away(); clacks = r.sounds.filter((s) => s === 'clack').length; const f = r.worn[0] as Parameters<typeof r.local>[0]; if (t > 1 && t < 5) close = Math.min(close, Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z)); }), f = r.worn[0] as Parameters<typeof r.local>[0], l = r.local(f);
  expect(close).toBeGreaterThan(0.6);
  expect(end.s).toBe('done'); if (does !== 'cuts') expect(end.t - 1).toBeGreaterThan(ROOF.says); expect(clacks).toBe(0); expect(r.cues).toEqual(['ho-out']);
  expect(l.x).toBeGreaterThan(r.deck.hx - 0.3); expect(Math.abs(l.z - 2.5)).toBeLessThan(0.7);
}, 30_000);
it('the bodies are made beforehand, one a picture, and nobody is made in a fight, nor when a beat begins again', async () => {
  const r = await roof(8), wears: { f: { gone: boolean }; group: THREE.Object3D }[] = [];
  Object.assign(r.game, { camera: new THREE.PerspectiveCamera(), wears: (f: { gone: boolean }, b: { group: THREE.Object3D }) => { wears.push({ f, group: b.group }); } });
  await readies(r.game); const left = r.game.scene.children.filter((o) => (o as THREE.Group).isGroup).length; expect(left).toBe(0);
  const play = async (beat: typeof three) => { const p = await beat({ place: r.game, game: r.game, fresh: true } as unknown as Cue); for (let t = 0; t < 0.5; t += M.tick) { r.ring.tick(); p.tick(M.tick); } return p; };
  for (const beat of [three, five, ten, ho, ten, ho]) {
    const p = await play(beat);
    // (everybody who is there has a body to himself, in a frame of his own)
    const now = wears.filter((w) => !w.f.gone); expect(new Set(now.map((w) => w.group)).size).toBe(now.length); expect(now.every((w) => w.group.children.length === 1)).toBe(true);
    p.stop();
  }
  // thirteen made, and never another one
  expect(new Set(wears.filter((w) => w.group.children.length).map((w) => w.group.children[0])).size).toBeLessThanOrEqual(13);
}, 60_000);

it('returning to the same square through another cable line reuses the thirteen prepared roof bodies', async () => {
  const { game } = await roof(8), prepared = new Set<THREE.Object3D>();
  Object.assign(game, { camera: new THREE.PerspectiveCamera(), light: { edge: { on: (body: THREE.Object3D) => prepared.add(body) } } });
  await readies(as(game, { id: 'car' }));
  expect(prepared.size).toBe(13);
  await readies(as(game, { id: 'car' }));
  expect(prepared.size).toBe(13);
}, 60_000);

it('the fight can claim a guard while the square is still making him in pieces', async () => {
  const { game, deck } = await roof(8), prepared = new Set<THREE.Object3D>();
  Object.assign(game, { camera: new THREE.PerspectiveCamera(), light: { edge: { on: (body: THREE.Object3D) => prepared.add(body) } } });
  const foe = game.fight.spawn('cleaver_boy', 1, deck.point(0, 1), { own: OWN.baton, nav: deck });
  let worn: FoeBody | undefined;
  const making = FoeBody.making, pieces = vi.spyOn(FoeBody, 'making').mockImplementationOnce((...args) => {
    queueMicrotask(() => { worn = dressed(game, foe, CREW[0]); });
    return making(...args);
  });
  try {
    await readies(game);
    expect(worn?.foe).toBe(foe);
    expect(pieces).toHaveBeenCalledTimes(13);
    expect(prepared.size).toBe(12);
    expect(prepared.has(worn!.body.group)).toBe(false);
    expect(worn!.body.group.scale.x).toBe(1);
    expect(worn!.body.group.parent).not.toBeNull();
  } finally { pieces.mockRestore(); }
}, 60_000);

it.each([-1, 1])('the clipped reserve steps round Tao when he changes ends along rail %i', async side => {
  const r = await roof();
  let placed = false, passed = false, least = Infinity, pace = 0;
  await r.play(ten, 8, t => {
    r.whole();
    if (t < 5) return;
    const man = r.fight.foes[side > 0 ? 9 : 8];
    const p = r.local(man);
    if (!placed) {
      expect(man.waits && !!man.line).toBe(true);
      expect(p.z).toBeGreaterThan(5);
      const at = r.deck.point(side * 1.85, 3.05);
      r.hero.teleport({ ...at, y: at.y + .04 }, Math.PI);
      placed = true;
    }
    const h = r.local(r.hero);
    least = Math.min(least, Math.hypot(p.x - h.x, p.z - h.z));
    pace = Math.max(pace, Math.hypot(man.vel.x, man.vel.z));
    if (p.z < h.z - 1 && man.waits) passed = true;
  });
  expect(passed).toBe(true);
  expect(pace).toBeLessThan(5);
  expect(least).toBeGreaterThan(.69);
}, 30_000);
