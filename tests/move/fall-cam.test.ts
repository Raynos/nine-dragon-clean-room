// P7: all the way down a 250 m drop the place he will land on is in the picture, and the lens never goes through a wall.
import { beforeAll, describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { G_PLATFORM, G_WORLD, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Catches } from '../../src/move/catches';
import { FallCam } from '../../src/move/fall-cam';
import { buildClimbYard, type Yard } from '../../src/move/yard';
import { box, floor, Hands, yard as bare } from './hands';

let yard: Yard, place: Place, catches: Catches;
beforeAll(async () => { yard = buildClimbYard(); place = new Place(await Physics.create(), yard.geo); catches = new Catches(place.phys, yard.catches); });

/** where a point is in the picture: -1 to 1 across and up; null: behind the lens */
function seen(cam: SpringCamera, p: { x: number; y: number; z: number }, aspect: number): { x: number; y: number } | null {
  const e = cam.eye, dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, sy = Math.sin(cam.look.yaw), cy = Math.cos(cam.look.yaw), sp = Math.sin(cam.look.pitch), cp = Math.cos(cam.look.pitch);
  const right = cy * dx - sy * dz, ahead = -sy * cp * dx + sp * dy - cy * cp * dz, up = sy * sp * dx + cp * dy + cy * sp * dz, t = Math.tan((cam.fov * Math.PI) / 360);
  return ahead <= 0.05 ? null : { x: right / (ahead * t * aspect), y: up / (ahead * t) };
}
function fall(i: number, aspect: number, way: number, lean = true, lane: 'bare' | 'ledges' = 'bare') {
  const d = yard.drops[i], h = new Hands(place, { x: d.x[lane], y: d.height + 0.05, z: d.edge - 6 }, catches, 0), cam = new SpringCamera(place.phys), over = new FallCam(h.hero, cam);
  h.hero.umbrella = false; cam.yaw = Math.PI;
  // (his hands stay open: past every ledge, and down)
  if (lane === 'ledges') Object.assign(h.hero, { may: (move: string) => move !== 'lip' });
  let near = 0, closest = 99, turned = 0, frames = 0, shown = 0, crossed = 0, inside = 0, held = 0;
  const step = () => {
    const pace = h.hero.pace; h.tick();
    if (lean) over.update(M.tick / pace, aspect);
    cam.update(M.tick / pace, h.hero.pos, aspect);
    const e = h.hero.ending;
    if (!e || h.hero.dead || h.hero.drop < 5) return;
    frames++; held = Math.max(held, h.hero.drop);
    const s = seen(cam, e.at, aspect), me = seen(cam, { x: h.hero.pos.x, y: h.hero.pos.y + 1, z: h.hero.pos.z }, aspect);
    if (s && me && Math.abs(s.x) < 0.97 && Math.abs(s.y) < 0.97 && Math.abs(me.x) < 1 && Math.abs(me.y) < 1) shown++;
    // (how far the lens is from his chest: the boom may be short with the lens high over him)
    const far = Math.hypot(cam.eye.x - h.hero.pos.x, cam.eye.y - h.hero.pos.y - 1.2, cam.eye.z - h.hero.pos.z); closest = Math.min(closest, far); if (far < 1.8) near++;
    turned = Math.max(turned, Math.abs(cam.yaw - Math.PI));
    // nothing solid between his chest and the lens, and the lens in nothing solid
    // (from where the picture begins: a wall it comes in through is cut away)
    const c = { x: h.hero.pos.x, y: h.hero.pos.y + 1.2, z: h.hero.pos.z }, b = cam.begins(c), dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z, l = Math.hypot(dx, dy, dz);
    if (place.phys.holds(0.02, b) || place.phys.cast(c.x, c.y, c.z, dx / l, dy / l, dz / l, l, G_WORLD | G_PLATFORM)) { crossed++; if (place.phys.holds(0.02, b)) inside++; }
  };
  h.stick(0, 1);
  for (let n = 0; n < 60 * 14 && !h.hero.dead; n++) { if (h.hero.drop > 3) h.stick(Math.sin(way) * 0.7, Math.cos(way) * 0.7); step(); }
  h.remove();
  return { frames, shown, crossed, inside, near, closest, turned, held, dead: h.hero.dead };
}

describe('the camera on the way down', () => {
  for (const [name, aspect] of [['wide', 16 / 9], ['a phone held up', 9 / 19.5]] as const) it(`${name}: 250 m with the landing in view, whichever way he steers, and no wall crossed`, () => {
    for (const way of [0, 1, -1, 2.4, Math.PI]) {
      const r = fall(2, aspect, way);
      if (process.env.SAY) console.log(name, way, JSON.stringify(r));
      expect(r.held).toBeGreaterThan(200);
      expect(r.shown / r.frames, `steering ${way}`).toBeGreaterThan(0.98);
      expect(r.crossed, `steering ${way}`).toBe(0);
      // and the lens is not pushed into his coat by a wall at his back
      expect(r.near / r.frames, `steering ${way}`).toBeLessThan(0.1);
      expect(r.turned, `steering ${way}`).toBeLessThan(0.01);
    }
  });
  it('past ledges that stand out over him, the lens is in none of them, and none hides him for more than a blink', () => {
    for (const aspect of [16 / 9, 9 / 19.5]) for (const way of [0, 2.4, Math.PI]) {
      const r = fall(2, aspect, way, true, 'ledges'); if (process.env.SAY) console.log('ledges', aspect, way, JSON.stringify(r));
      expect(r.frames).toBeGreaterThan(20); expect(r.inside, `steering ${way}`).toBe(0); expect(r.crossed, `steering ${way}`).toBeLessThanOrEqual(2);
    }
  });
  it('the broken one: without the lean it is not seen', () => { const r = fall(2, 16 / 9, 0, false); expect(r.shown / r.frames).toBeLessThan(0.2); });
  it('the look stick wins, for 1.1 s, and then the camera takes over again', () => {
    const d = yard.drops[2], h = new Hands(place, { x: d.x.bare, y: 250.05, z: d.edge - 6 }, catches, 0), cam = new SpringCamera(place.phys), over = new FallCam(h.hero, cam);
    h.hero.umbrella = false; cam.yaw = Math.PI; h.stick(0, 1);
    const step = () => { h.tick(); over.update(M.tick); cam.update(M.tick, h.hero.pos, 1.6); };
    for (let n = 0; n < 600 && h.hero.drop < 30; n++) step();
    expect(cam.look.pitch).toBeLessThan(-0.6);
    const was = cam.look.pitch;
    for (let n = 0; n < 12; n++) { cam.turn(0, -0.06); step(); }
    const up = cam.look.pitch; expect(up).toBeGreaterThan(was + 0.55);
    for (let n = 0; n < 55; n++) step();
    expect(Math.abs(cam.look.pitch - up)).toBeLessThan(0.05);
    for (let n = 0; n < 70; n++) step();
    expect(cam.look.pitch).toBeLessThan(up - 0.4);
    h.remove();
  });
});

/** stood on a ledge half way down, his back to the wall; how far off the lens is after 3 s, how far it has turned, and whether he is in the picture */
function onLedge(help: boolean, push: number, frames = 180) {
  const d = yard.drops[1], h = new Hands(place, { x: d.x.hooks, y: 46.03, z: d.edge + 1 }, catches, 0), cam = new SpringCamera(place.phys), over = new FallCam(h.hero, cam);
  cam.yaw = Math.PI; const was = cam.yaw;
  for (let n = 0; n < frames; n++) { h.stick(push, 0); h.tick(); if (help) over.update(M.tick, 16 / 9); cam.update(M.tick, h.hero.pos, 16 / 9, undefined, { x: push, y: 0 }); }
  const sees = cam.sees(h.hero.pos, 16 / 9); h.remove(); return { arm: cam.arm, turned: Math.abs(cam.yaw - was), sees };
}
describe('the camera on ledges and walls', () => {
  it('with the wall behind the lens it stays as he turned it, and he is in the picture', () => { const r = onLedge(true, 0); expect(r.turned, JSON.stringify(r)).toBeLessThan(1e-6); expect(r.sees).toBe(true); });
  it('and never while he walks: it would turn his way', () => expect(onLedge(true, 0.2, 90).turned).toBeLessThan(1e-6));
  it('caught by a ledge that is between them, he stays in the picture; it turns only once the stick is let go, and ends behind him', () => {
    for (const aspect of [16 / 9, 9 / 19.5]) for (const side of [Math.PI, 0]) { // (the lens over the drop as he falls, or already behind him)
      const d = yard.drops[2], h = new Hands(place, { x: d.x.ledges, y: d.height + 0.05, z: d.edge + 1.8 }, catches, 0), cam = new SpringCamera(place.phys), over = new FallCam(h.hero, cam); h.hero.umbrella = false; cam.yaw = side;
      const step = () => { const pace = h.hero.pace; h.tick(); over.update(M.tick / pace, aspect); cam.update(M.tick / pace, h.hero.pos, aspect, undefined, over.steers(h.pad.move)); };
      for (let i = 0; i < 300 && !(h.hero.near && h.hero.drop > 20); i++) step();
      h.pad.tap('jump'); for (let i = 0; i < 120 && h.hero.st !== 'hang'; i++) step();
      expect(h.hero.st).toBe('hang');
      let out = 0, turned = 0; const from = cam.yaw;
      // his hat or his chest on every frame, and his chest from a tenth of a second on
      const at = (y: number): boolean => { const s = seen(cam, { x: h.hero.pos.x, y: h.hero.pos.y + y, z: h.hero.pos.z }, aspect); return !!s && Math.abs(s.x) < 1 && Math.abs(s.y) < 1; };
      let n = 0; const look = () => { if (!(at(1.1) || (at(1.6) && ++n && n <= 6))) out++; };
      // (out from the wall: he goes nowhere, and holds a direction)
      for (let i = 0; i < 60; i++) { h.stick(0, 0.6); step(); look(); turned = Math.max(turned, Math.abs(cam.yaw - from)); }
      expect(turned).toBeLessThan(0.01);
      h.stick(0, 0); let shows = 0; for (let i = 0; i < 240; i++) { step(); look(); if (i >= 93 && at(2.4) && at(-3)) shows++; }
      // from 1.55 s on (0.05 s more than before 22 December: the lens is drawn in through the ledge now, it does not jump): the edge over his hands and what is on it, and the wall as far as 3 m under his feet
      expect(shows, `${cam.look.pitch.toFixed(2)}, ${cam.arm.toFixed(1)} m`).toBe(147);
      expect(h.hero.st).toBe('hang');
      // (one exception, by name: wide, with the lens over the drop, his chest is past the upper edge for 3 pictures, 0.05 s, as the lens comes in through the ledge)
      expect(out).toBeLessThanOrEqual(aspect > 1 && side === Math.PI ? 3 : 0); expect(Math.cos(cam.yaw - h.hero.facing - Math.PI)).toBeGreaterThan(0.8); h.remove();
    }
  });
  it.each([[false, 'the drop and the ground under him'], [true, 'the next lip over him']] as const)('hanging where he cannot stand (another lip above: %s), it shows %s', async (next, _what) => {
    // a cliff, a lip a hand wide 18 m up, and perhaps one more 4 m over it
    const cliff = await bare([floor(0, 60), box(0, 9, -10, 30, 9, 10), ...(next ? [box(0, 20, -10.15, 30, 2, 10), box(0, 56, -10.3, 30, 34, 10)] : [box(0, 54, -10.15, 30, 36, 10)])]);
    const h = new Hands(cliff, { x: 0, y: 70, z: 0.75 }, undefined, Math.PI), cam = new SpringCamera(cliff.phys), over = new FallCam(h.hero, cam); h.hero.umbrella = false; cam.yaw = 0;
    const step = () => { const pace = h.hero.pace; h.tick(); over.update(M.tick / pace, 16 / 9); cam.update(M.tick / pace, h.hero.pos, 16 / 9, undefined, over.steers(h.pad.move)); };
    for (let i = 0; i < 600 && h.hero.st !== 'hang'; i++) { if (h.hero.near && h.hero.pos.y < 18) h.pad.tap('jump'); step(); }
    expect(h.hero.st).toBe('hang'); expect(h.hero.lip!.y).toBeCloseTo(18, 1); expect(h.hero.lip!.stand).toBeNull();
    for (let i = 0; i < 120; i++) step();
    const { eye, yaw } = cam, inIt = (q: { x: number; y: number; z: number }): boolean => { const s = seen(cam, q, 16 / 9); return !!s && Math.abs(s.x) < 1 && Math.abs(s.y) < 1; };
    expect(inIt({ ...h.hero.pos, y: h.hero.pos.y + 1 })).toBe(true);
    if (next) expect(inIt({ x: h.hero.pos.x, y: 22, z: 0 })).toBe(true); else expect(inIt({ x: eye.x - Math.sin(yaw) * 16, y: 0, z: eye.z - Math.cos(yaw) * 16 })).toBe(true);
    h.remove();
  });
  it('on holds it comes round behind him', () => {
    const f = yard.catches.holds.find((x) => x.id === 'east')!, h = new Hands(place, { x: f.x + 0.4, y: f.y0 + 4, z: f.z }, catches, -Math.PI / 2), cam = new SpringCamera(place.phys), over = new FallCam(h.hero, cam);
    cam.yaw = 0; h.stick(-1, 0); h.run(1, () => h.hero.st === 'climb'); expect(h.hero.st).toBe('climb'); h.pad.push(0, 0);
    for (let n = 0; n < 240; n++) { h.tick(); over.update(M.tick, 16 / 9); cam.update(M.tick, h.hero.pos, 16 / 9); }
    const off = Math.cos(cam.yaw - (h.hero.facing + Math.PI)); expect(off).toBeGreaterThan(0.8); expect(cam.arm).toBeGreaterThan(2.2); h.remove();
  });
});

describe('with a wall at his back', () => {
  /** how far the lens has gone round him in 2 s, while nobody touches anything */
  const round = async (riding: boolean): Promise<number> => {
    const room = await bare([floor(0, 60), box(0, 5, -1.4, 30, 5, 0.5)]), h = new Hands(room, { x: 0, y: 0.05, z: 0 }, undefined, 0), cam = new SpringCamera(room.phys), over = new FallCam(h.hero, cam); cam.yaw = Math.PI; cam.riding = riding;
    for (let n = 0; n < 120; n++) { h.tick(); over.update(M.tick, 16 / 9); cam.shot.boom = riding ? 0.45 : 1; cam.update(M.tick, h.hero.pos, 16 / 9); }
    h.remove(); return Math.abs(cam.yaw - Math.PI);
  };
  it('it does not look round for more room: only he turns the picture', async () => expect(await round(false)).toBeLessThan(1e-6));
  it('but not in a small room, where the lens is near because the room says so', async () => expect(await round(true)).toBeLessThan(0.01));
});

describe('into the water', () => {
  /** how deep under the top of the water the lens got (m), and how much of the time he was out of the picture once in it */
  const plunge = (on: boolean): { under: number; lost: number } => {
    const d = yard.drops[2], w = catches.waters.find((x) => x.x0 < d.x.water && x.x1 > d.x.water && x.z1 > d.edge)!, h = new Hands(place, { x: d.x.water, y: 250.05, z: d.edge - 3 }, catches, 0), cam = new SpringCamera(place.phys), fall = new FallCam(h.hero, cam);
    h.hero.umbrella = false; cam.yaw = Math.PI; let under = -Infinity, wet = 0, lost = 0;
    const step = () => { h.tick(); fall.update(M.tick, 16 / 9); cam.update(M.tick, h.hero.pos, 16 / 9); if (on) fall.over(); if (h.hero.pos.y > w.top) return; under = Math.max(under, w.top - cam.eye.y); wet++; const s = seen(cam, { ...h.hero.pos, y: h.hero.pos.y + 1 }, 16 / 9); if (!s || Math.abs(s.x) > 1 || Math.abs(s.y) > 1) lost++; };
    h.stick(0, 1); for (let i = 0; i < 200 && h.hero.pos.z < d.edge - 0.3; i++) step();
    h.pad.tap('jump');
    for (let i = 0; i < 60 * 16; i++) { const k = (d.edge + 9 - h.hero.pos.z) * 0.5 - h.hero.vel.z * 0.18; h.stick(0, h.hero.st === 'swim' ? 0 : Math.max(-1, Math.min(1, k))); step(); }
    expect(h.hero.st).toBe('swim');
    return { under, lost: lost / wet };
  };
  it('the lens never goes under, and he stays in the picture', () => { const r = plunge(true); expect(r.under).toBeLessThan(0); expect(r.lost).toBeLessThan(0.02); });
  it('the broken one: left alone it does', () => expect(plunge(false).under).toBeGreaterThan(0.5));
});
