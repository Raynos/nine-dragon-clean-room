// What the checker found on the climbing page (P6, P7), each as he found it: the umbrella that opened off a wall, the way back
// that was too far, the ledge's mark that broke its word, and the camera that turned his way for him.
import { beforeAll, describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { Catches } from '../../src/move/catches';
import { ClimbBot } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { FallCam } from '../../src/move/fall-cam';
import { N } from '../../src/move/numbers';
import { buildClimbYard, type Yard } from '../../src/move/yard';
import { Hands } from './hands';

let place: Place, yard: Yard, catches: Catches;
beforeAll(async () => { yard = buildClimbYard(); place = new Place(await Physics.create(), yard.geo); catches = new Catches(place.phys, yard.catches); });

describe('the umbrella on a wall', () => {
  it('the bot climbs the tower with it in his hand, and never opens it', () => {
    const hero = new Climber(place, yard.geo.spawn, Math.PI, yard.catches), bot = new ClimbBot(hero), look = { yaw: 0, pitch: 0 }; hero.umbrella = true;
    let opened = 0; for (let t = 0; t < 240 && !bot.done; t += M.tick) { bot.think(look); hero.tick(bot.pad, look); place.phys.step(); if (hero.st === 'glide') opened++; }
    expect(opened).toBe(0); expect(bot.done).toBe(true); expect(bot.misses + bot.again).toBe(0); expect(hero.pos.y).toBeGreaterThan(99.9);
  });
  it('a jump held all the way, at a wall and off it, opens none, from near or far', () => {
    for (const from of [2.5, 3.5, 4.5, 5.5]) {
      const h = new Hands(place, { x: 5, y: 0.05, z: 12 + from + 6 }, catches); h.hero.umbrella = true; h.stick(0, -1); h.run(4, () => h.hero.pos.z < 12 + from); h.pad.press('jump');
      let up = false; h.run(1.4, () => { up ||= h.hero.st === 'wallrun'; return h.hero.st === 'glide' || (up && h.hero.grounded); });
      expect(h.hero.st, `${from} m`).not.toBe('glide'); h.remove();
    }
  });
  it('nor does a clumsy second jump, too early and held, that ends against the wall', () => {
    for (const gap of [0.2, 0.35, 0.5, 0.7]) for (const from of [4, 6, 8]) {
      const h = new Hands(place, { x: 5, y: 0.05, z: 12 + from + 6 }, catches); let opened = false;
      h.hero.umbrella = true; h.stick(0, -1); h.run(4, () => h.hero.pos.z < 12 + from); h.pad.tap('jump'); h.run(gap); h.pad.press('jump');
      h.run(2.5, () => { opened ||= h.hero.st === 'glide' && h.hero.pos.z < 12 + N.wallNear; return h.hero.grounded; });
      expect(opened, `${gap} s after, from ${from} m`).toBe(false); h.remove();
    }
  });
  it('but it opens in the open on a held jump, and off a wall once he truly falls', () => {
    const a = new Hands(place, { x: 40, y: 0.05, z: 60 }, catches); a.hero.umbrella = true; a.stick(1, 0); a.run(0.5); a.pad.press('jump'); expect(a.run(1.5, () => a.hero.st === 'glide')).toBe(true); a.remove();
    const d = yard.drops[1], b = new Hands(place, { x: d.x.bare, y: 100, z: d.edge + 1 }, catches, Math.PI); b.hero.umbrella = true; b.stick(0, -1); b.pad.press('jump');
    expect(b.run(6, () => b.hero.st === 'glide')).toBe(true); b.remove();
  });
  it('a bot that is stuck gives up, and begins again at the foot', () => {
    const hero = new Climber(place, yard.geo.spawn, Math.PI, yard.catches), bot = new ClimbBot(hero), look = { yaw: 0, pitch: 0 }; let thrown = false;
    for (let t = 0; t < 240 && !bot.done; t += M.tick) { if (!thrown && bot.leg === 3) { thrown = true; hero.teleport({ x: 30, y: 0.05, z: 0 }, 0); } bot.think(look); hero.tick(bot.pad, look); place.phys.step(); }
    expect(thrown).toBe(true); expect(bot.again).toBe(1); expect(bot.done).toBe(true);
  });
});

it.each([3, 17])('240 deaths, wherever he runs (%i): he stands again within 10 m of where he left the ground, and does not fall from there by himself', (seed) => {
  const rng = new Rng(seed), r = (a: number, b: number) => rng.range(a, b), far: string[] = [], slipped: string[] = []; let n = 0;
  const starts = yard.route.slice(1).map((q) => ({ x: q.x, y: q.y + 0.05, z: q.z }));
  for (let k = 0; k < 330; k++) {
    const d = yard.drops[k % 3], at = [{ x: r(50, 115), y: d.height + 0.05, z: d.edge - r(1, 9) }, { x: 13.6, y: 45.05, z: -6 }, { x: r(-8, 8), y: 100.05, z: r(-8, 8) }, { x: -13.8, y: 74.45, z: 9 }, starts[k % starts.length]][k % 5];
    const h = new Hands(place, at, catches, 0), back = new Back(h.hero, () => ({ at: yard.geo.spawn, facing: 0 })); h.hero.umbrella = false;
    let a = r(0, 6.3), left = { ...h.hero.pos }, was = ''; const tale: string[] = [];
    for (let i = 0; i < 60 * 40 && !h.hero.dead; i++) {
      if (i % 40 === 0) { a += r(-0.9, 0.9); if (r(0, 1) < 0.5) h.pad.tap('jump'); if (r(0, 1) < 0.15) h.pad.tap('dodge'); }
      h.stick(Math.sin(a), Math.cos(a)); h.tick(); back.tick(M.tick);
      const now = `${h.hero.st}${h.hero.grounded ? '' : ' in the air'}`; if (now !== was) { was = now; tale.push(`${now} ${h.hero.pos.y.toFixed(0)}`); }
      if (h.hero.grounded && (h.hero.st === 'move' || h.hero.st === 'dodge')) left = { ...h.hero.pos };
    }
    if (h.hero.dead) { n++; for (let i = 0; i < 300 && h.hero.dead; i++) back.tick(M.tick); const p = h.hero.pos, m = Math.hypot(p.x - left.x, p.y - left.y, p.z - left.z); if (m >= N.backWithin) far.push(`${m.toFixed(0)} m, left at ${left.x.toFixed(1)} ${left.y.toFixed(1)} ${left.z.toFixed(1)}: ${tale.slice(-9).join(', ')}`);
      // he lets everything go, and is still there a second later
      h.pad.push(0, 0); const y = p.y; for (let i = 0; i < 60; i++) { h.tick(); back.tick(M.tick); } if (Math.abs(h.hero.pos.y - y) > 0.5 || !h.hero.grounded) slipped.push(`${y.toFixed(1)} to ${h.hero.pos.y.toFixed(1)}`); }
    h.remove();
  }
  if (process.env.SAY) console.log('deaths', n, 'too far', JSON.stringify(far), 'slipped', JSON.stringify(slipped));
  expect(n).toBeGreaterThan(200); expect(far).toEqual([]); expect(slipped).toEqual([]);
}, 400000);

it('while a ledge is marked a press takes it, however late; and wherever the fall is long enough a mark stands 0.7 s before its last moment', () => {
  const rng = new Rng(3), r = (a: number, b: number) => rng.range(a, b), failed: string[] = [], stood: number[] = [], short: string[] = [], late: number[] = [];
  for (let k = 0; k < 360; k++) {
    // he presses once, so long after a mark came (ticks), and not before he has fallen so far (m)
    const d = yard.drops[k % 3], h = new Hands(place, { x: d.x.ledges + r(-3, 3), y: d.height + 0.05, z: d.edge - 3 }, catches, 0), o = r(0.6, 2.6), wait = Math.floor(r(0, 54)), from = r(0, d.height * 0.6); h.hero.umbrella = false;
    h.stick(0, 1); h.run(3, () => h.hero.pos.z > d.edge - 0.3); h.pad.tap('jump'); h.run(0.1);
    // (marks may follow right on one another: he sees one all the while)
    let on = 0, at = -1;
    for (let i = 0; i < 60 * 14 && !h.hero.heldFast && !h.hero.dead; i++) {
      if (h.hero.near) on++; else { if (on && at < 0) { stood.push(on); if (h.hero.drop > 32 && on < N.ledgeFair * 60) short.push(`${d.height} m, ${o.toFixed(1)} m out, at ${h.hero.drop.toFixed(0)}: ${on}`); } on = 0; }
      if (at < 0 && h.hero.near && on > wait && h.hero.drop > from) { at = i; late.push(on); h.pad.tap('jump'); }
      const side = (i >> 3) % 2 ? 0.6 : -0.6, w = (d.edge + o - h.hero.pos.z) * 0.5 - h.hero.vel.z * 0.18;
      if (at >= 0) h.stick(side, 1); else h.stick(0, Math.max(-1, Math.min(1, w)));
      h.tick();
      if (at >= 0 && i > at + 70) break;
    }
    if (at >= 0 && h.hero.st !== 'hang' && h.hero.st !== 'mantle') failed.push(`${d.height} m, ${o.toFixed(1)} m out: pressed ${late.at(-1)} ticks in, ${h.hero.st}`);
    h.remove();
  }
  if (process.env.SAY) console.log('pressed', late.length, 'ticks in', late.sort((a, b) => a - b).join(' '), '| failed', JSON.stringify(failed), '| marks stood', stood.sort((a, b) => a - b).join(' '), '| short', JSON.stringify(short));
  expect(late.length).toBeGreaterThan(80); expect(failed).toEqual([]); expect(short).toEqual([]);
}, 180000);

it('a person who sees a mark 0.3 to 0.35 s late, and presses once, saves himself in most falls', () => {
  const rng = new Rng(11), r = (a: number, b: number) => rng.range(a, b), lost: string[] = []; let pressed = 0, byThemselves = 0, onIt = 0, n = 0;
  for (let k = 0; k < 120; k++) {
    const d = yard.drops[k % 3], h = new Hands(place, { x: d.x.ledges + r(-3, 3), y: d.height + 0.05, z: d.edge - 3 }, catches, 0), o = r(0.6, 2.6), late = Math.round(r(0.3, 0.35) * 60); h.hero.umbrella = false;
    h.stick(0, 1); h.run(3, () => h.hero.pos.z > d.edge - 0.3); h.pad.tap('jump'); h.run(0.1);
    let on = 0, press = false;
    for (let i = 0; i < 60 * 14 && !h.hero.heldFast && !h.hero.dead; i++) {
      on = h.hero.near ? on + 1 : 0; if (!press && on > late) { press = true; h.pad.tap('jump'); }
      const w = (d.edge + o - h.hero.pos.z) * 0.5 - h.hero.vel.z * 0.18; h.stick(0, Math.max(-1, Math.min(1, w))); h.tick();
    }
    n++; const held = h.hero.st === 'hang' || h.hero.st === 'mantle';
    // (he steered on to a ledge himself, and lives: his hands had nothing to do with it)
    if (h.hero.grounded && !h.hero.dead) onIt++; else if (!held) lost.push(`${d.height} m, ${o.toFixed(1)} m out: ${h.hero.st}${press ? ', pressed' : ''}`); else if (press) pressed++; else byThemselves++;
    h.remove();
  }
  if (process.env.SAY) console.log('late person: of', n, 'by a press', pressed, 'by themselves', byThemselves, 'came down on one alive', onIt, 'lost', JSON.stringify(lost));
  expect((pressed + byThemselves) / (n - onIt)).toBeGreaterThan(0.9); expect(n - onIt).toBeGreaterThan(60);
}, 180000);

it.each([60, 120, 250])('W held off the %i m roof: the camera looks down and never turns, and he lands straight ahead', (height) => {
  const d = yard.drops.find((x) => x.height === height)!, h = new Hands(place, { x: d.x.bare, y: height + 0.05, z: d.edge - 9 }, catches, 0), cam = new SpringCamera(place.phys), fall = new FallCam(h.hero, cam); h.hero.umbrella = false; cam.yaw = Math.PI;
  let turned = 0, down = 0;
  for (let i = 0; i < 60 * 14 && !h.hero.dead; i++) {
    h.look.yaw = cam.look.yaw; h.look.pitch = cam.look.pitch; h.pad.push(0, 1); const pace = h.hero.pace; h.tick(); fall.update(M.tick / pace, 16 / 9); cam.update(M.tick / pace, h.hero.pos, 16 / 9, undefined, h.pad.move); fall.over();
    turned = Math.max(turned, Math.abs(cam.yaw - Math.PI)); down = Math.min(down, cam.look.pitch);
  }
  expect(h.hero.dead).toBe(true); expect(turned).toBeLessThan(0.01); expect(Math.abs(h.hero.pos.x - d.x.bare)).toBeLessThan(0.5); expect(down).toBeLessThan(-0.7); h.remove();
});

it('200 m down over ground that has not come in yet he lives; off the end of the world he dies and is put back', () => {
  const f = new Hands(place, { x: 0, y: 240, z: 5000 }, catches); f.hero.umbrella = false; f.run(12, () => f.hero.pos.y < 0); expect(f.hero.drop).toBeGreaterThan(200); expect(f.hero.dead).toBe(false); f.remove();
  const h = new Hands(place, { x: 0, y: -200, z: 5000 }, catches), back = new Back(h.hero, () => ({ at: yard.geo.spawn, facing: 0 })); h.hero.umbrella = false;
  for (let i = 0; i < 60 * 10 && !back.took; i++) { h.tick(); back.tick(M.tick); }
  expect(back.deaths).toBe(1); expect(h.hero.dead).toBe(false); expect(h.hero.pos.y).toBeGreaterThan(-1); h.remove();
});
