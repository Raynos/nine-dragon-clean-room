// Taiping Ward on foot: the checks of its brief, of docs/v2/POLISH.md that count for a grey, and of the audit.
import { beforeAll, describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import type { Build, P3 } from '../../src/places/build';
import { SHOTS } from '../../src/places/taiping-ward/cameras';
import { buildTaiping, SPAWN } from '../../src/places/taiping-ward/layout';
import { DOES, HEART, HULL, JOINS, LIFE, WAYS } from '../../src/places/taiping-ward/plan';
import { SUN } from '../../src/places/light';
import { Bot } from '../bot';
import { bare, Eyes, yawTo } from './eyes';
import { lumps, Survey, type Spot } from './survey';

let b: Build, s: Survey, eyes: Eyes, lost: Spot[];
const HOME: P3 = [-72, 194, 85], at = (p: { x: number; y: number; z: number }): string => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`, v3 = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] });
const WALKED = WAYS.filter((w) => w.wide > 0);
beforeAll(async () => {
  b = buildTaiping(); s = await Survey.of(b, HULL.map((h) => h[0]) as unknown as P3, HULL.map((h) => h[1]) as unknown as P3); eyes = new Eyes(b);
  s.fill(HOME); s.link(); for (const w of WALKED) s.road(w.path); lost = s.homeward(HOME);
}, 60000);

interface Walk { ok: boolean; stop: number; secs: number; turns: number; note: string; tight: number }
function walk(path: readonly P3[], watch?: (bot: Bot) => void): Walk {
  const bot = new Bot(s.place, v3(path[0])); let stop = 0, note = '', head = 0, turns = 0;
  bot.hero.teleport({ x: path[0][0], y: path[0][1] + 0.05, z: path[0][2] }); bot.run(0.2);
  const from = bot.n;
  for (const [i, p] of path.slice(1).entries()) {
    const h0 = Math.atan2(p[0] - path[i][0], p[2] - path[i][2]); if (i && Math.abs(Math.atan2(Math.sin(h0 - head), Math.cos(h0 - head))) > 0.9) turns++; head = h0;
    let still = 0, was = { ...bot.hero.pos }, there = false;
    for (let n = 0; n < 60 * 30; n++) {
      const h = bot.hero.pos, dx = p[0] - h.x, dz = p[2] - h.z, d = Math.hypot(dx, dz);
      if (d < 0.8 && Math.abs(h.y - p[1]) < 0.9) { there = true; break; }
      bot.stick(dx / d, dz / d); bot.tick(); watch?.(bot);
      still = Math.hypot(h.x - was.x, h.z - was.z) < (0.5 * M.runSpeed) / 60 ? still + 1 : 0; was = { ...bot.hero.pos }; stop = Math.max(stop, still);
      if (still > 90) break;
    }
    if (!there) { note = `stuck at ${at(bot.hero.pos)} on the way to ${p.join(', ')}`; break; }
  }
  const out = { ok: !note, stop: stop / 60, secs: (bot.n - from) / 60, turns, note, tight: 0 };
  bot.remove(); return out;
}

describe('Taiping Ward on foot', () => {
  it('every way between zones is walked both ways, without a stop over half a second', () => {
    const bad: string[] = [];
    for (const w of WALKED) for (const back of [false, true]) { const r = walk(back ? [...w.path].reverse() : w.path); if (!r.ok || r.stop > 0.5) bad.push(`${w.from} ${back ? '<' : '>'} ${w.to}: ${r.note} stop ${r.stop.toFixed(2)} s`); }
    expect(bad).toEqual([]);
  }, 60000);

  it('from everywhere a body can stand there is a way back to the pot', () => {
    // (a spot or two in the corner of a balcony: ask the hero)
    const stuck = lost.filter((p) => {
      for (let k = 0; k < 8; k++) {
        const bot = new Bot(s.place, p), a = (k * Math.PI) / 4; bot.hero.teleport({ x: p.x, y: p.y + 0.05, z: p.z }); bot.run(0.2); bot.stick(Math.sin(a), Math.cos(a));
        bot.pad.press('jump'); bot.run(0.32); bot.pad.release('jump'); bot.run(0.05); bot.pad.press('jump'); bot.run(0.25); bot.pad.release('jump'); bot.run(2.2);
        const q = { ...bot.hero.pos }; bot.remove(); const n = s.near([q.x, q.y, q.z]); if (q.y > 165 && n !== null && s.spots[n].home) return false;
      }
      return true;
    });
    expect(lumps(stuck)).toEqual([]);
  }, 60000);

  it('every hold can be thrown at from somewhere, and the hero lands where it says', () => {
    const bad: string[] = [];
    for (const a of b.anchors) {
      const from = s.spots.filter((q) => { const d = Math.hypot(a.x - q.x, a.y - q.y - M.grappleFrom, a.z - q.z); return d > M.grappleMin + 0.5 && d < M.grappleRange - 0.7 && a.y > q.y + 2 && Math.hypot(a.x - q.x, a.z - q.z) > 1.2 && eyes.clear([q.x, q.y + M.grappleFrom, q.z], [a.x, a.y, a.z]); });
      let hits = 0, tries = 0; const r = new Rng(a.id);
      for (let n = 0; n < Math.min(24, from.length) && tries < 8; n++) {
        const q = from[r.int(0, from.length - 1)], bot = new Bot(s.place, q); bot.look.yaw = Math.atan2(q.x - a.x, q.z - a.z); bot.look.pitch = Math.atan2(a.y - q.y - 1.5, Math.hypot(a.x - q.x, a.z - q.z)); bot.hero.teleport({ x: q.x, y: q.y + 0.05, z: q.z }, bot.look.yaw + Math.PI); bot.run(0.3);
        if (bot.hero.hook?.id === a.id) { tries++; bot.pad.tap('grapple'); if (bot.run(4, () => bot.hero.grounded && Math.hypot(bot.hero.pos.x - a.land.x, bot.hero.pos.z - a.land.z) < 1.6 && Math.abs(bot.hero.pos.y - a.land.y) < 0.6)) hits++; }
        bot.remove();
      }
      if (hits < 1 || hits < tries * 0.7) bad.push(`${a.id}: ${hits} of ${tries}, from ${from.length} spots`);
    }
    expect(bad).toEqual([]);
  }, 90000);

  it('the glide from the Gate comes down by the pot, and a dive down the Light Shaft ends on its floor', () => {
    const fly = (from: P3, to: P3, glide: boolean): string => {
      const bot = new Bot(s.place, v3(from)); bot.hero.teleport({ x: from[0], y: from[1] + 0.05, z: from[2] }); bot.run(0.2); bot.pad.tap('jump'); let d = 0;
      for (let n = 0; n < 60 * 14; n++) { const h = bot.hero.pos, dx = to[0] - h.x, dz = to[2] - h.z; d = Math.hypot(dx, dz); bot.stick(d > 0.5 ? dx / d : 0, d > 0.5 ? dz / d : 0); if (glide && n === 30) bot.pad.press('jump'); bot.tick(); if (n > 50 && bot.hero.grounded) break; }
      const h = { ...bot.hero.pos }; bot.remove(); return d < 5 && Math.abs(h.y - to[1]) < 1.5 ? 'there' : `down at ${at(h)}`;
    };
    expect(fly([-56, 211, 90.9], [-68, 194, 82], true)).toBe('there'); expect(fly([-91, 187, 47.5], [-98, 168, 47.5], false)).toBe('there');
  });

  it('no fall over 2.5 m lies open beside a main way', () => {
    const bad = new Set<string>(), phys = s.place.phys;
    for (const w of WALKED) for (let i = 1; i < w.path.length; i++) {
      const a = w.path[i - 1], c = w.path[i], l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), nx = (c[2] - a[2]) / l, nz = -(c[0] - a[0]) / l;
      for (let t = 0.5; t < l; t += 1) for (const side of [1, -1]) {
        const x = a[0] + ((c[0] - a[0]) * t) / l, z = a[2] + ((c[2] - a[2]) * t) / l, g = phys.cast(x, a[1] + ((c[1] - a[1]) * t) / l + 1.2, z, 0, -1, 0, 2.6); if (!g) continue;
        const y = a[1] + ((c[1] - a[1]) * t) / l + 1.2 - g.t; let far = 0;
        for (; far < w.wide / 2 + 1.2; far += 0.3) { const q = phys.cast(x + nx * side * far, y + 1, z + nz * side * far, 0, -1, 0, 3.5); if (!q) break; }
        if (far >= w.wide / 2 + 1.2) continue;
        // something to stop you: a rail, a wall, a lip of 0.12 and more (0.4 m up, 0.8 m up)
        if ([0.12, 0.45, 0.85].some((h) => phys.cast(x, y + h, z, nx * side, 0, nz * side, far + 0.9))) continue;
        bad.add(`${w.from}-${w.to} near ${(x + nx * side * far).toFixed(0)}, ${y.toFixed(0)}, ${(z + nz * side * far).toFixed(0)}`);
      }
    }
    expect([...bad]).toEqual([]);
  });

  it('the camera has room behind the hero on every way: never in a wall, and seldom pressed close', () => {
    const phys = s.place.phys, bad: string[] = [];
    for (const w of WALKED) for (const back of [false, true]) {
      const cam = new SpringCamera(phys); let near = 0, run = 0, worst = 0, n = 0, inside = 0, first = true, where = '';
      walk(back ? [...w.path].reverse() : w.path, (bot) => {
        const h = bot.hero; if (first) { cam.yaw = h.facing + Math.PI; first = false; }
        cam.update(M.tick, h.pos, 1.6, { facing: h.facing, speed: Math.hypot(h.vel.x, h.vel.z) }); n++;
        if (n < 60) return; if (phys.sweepBall(0.06, cam.eye.x, cam.eye.y, cam.eye.z, 0, 1, 0, 0.02) < 0.01) inside++;
        if (cam.arm < 1.7) { near++; run++; if (run > worst) { worst = run; where = at(h.pos); } } else run = 0;
      });
      if (inside > 0 || worst > 120) bad.push(`${w.from} ${back ? '<' : '>'} ${w.to}: in a wall ${inside} ticks, close for ${(worst / 60).toFixed(1)} s by ${where}, ${((100 * near) / n).toFixed(0)}% of the way`);
    }
    expect(bad).toEqual([]);
  }, 60000);

  it('turn all the way round: no bare wall along any way, and in under 5% of all other spots', () => {
    const r = new Rng('spots'), cam = new SpringCamera(s.place.phys), eye = { x: 0, y: 0, z: 0 };
    const blank = (q: { x: number; y: number; z: number }): string => {
      for (let k = 0; k < 8; k++) {
        const yaw = (k * Math.PI) / 4 + 0.2; cam.probe(q, 1.6, yaw, -0.08, eye);
        const view = eyes.view([eye.x, eye.y, eye.z], yaw, -0.08, 52, 16, 10), part = bare(view);
        if (part > 0.5 && new Set(view.map((c) => c?.part.shade)).size < 5) return `${at(q)} facing ${((-yaw * 180) / Math.PI).toFixed(0)}: ${(100 * part).toFixed(0)}% one wall`;
      }
      return '';
    };
    const way: string[] = [];
    for (const w of WALKED) for (let i = 1; i < w.path.length; i++) {
      const a = w.path[i - 1], c = w.path[i], l = Math.hypot(c[0] - a[0], c[2] - a[2]);
      for (let t = 0; t < l; t += 3) { const n = blank({ x: a[0] + ((c[0] - a[0]) * t) / l, y: a[1] + ((c[1] - a[1]) * t) / l, z: a[2] + ((c[2] - a[2]) * t) / l }); if (n) way.push(`${w.from}-${w.to} ${n}`); }
    }
    expect(way).toEqual([]);
    const home = s.spots.filter((q) => q.home && q.y < 243 && q.z > 28 && q.z < 112), bad = Array.from({ length: 250 }, () => blank(home[r.int(0, home.length - 1)])).filter(Boolean);
    expect(bad.length / 250, bad.join(' | ')).toBeLessThan(0.05);
  }, 60000);
});

describe('Taiping Ward as a design', () => {
  it('from the pot one sees three floors to walk on over or under it, each within 40 s', () => {
    const d = s.walks(HOME), spot = (p: P3): number => d[s.near(p)!] / M.runSpeed, eye: P3 = [-67, 195.7, 80];
    for (const [name, floor, seen] of [['Dentist Row', [-89.5, 201, 70], [-88.3, 202.2, 71]], ['Laundry Deck', [-90, 218, 79], [-87.9, 219, 81]], ['the terrace', [-57.8, 201, 84], [-58.8, 201.7, 83]], ['the walk', [-70, 211, 91], [-70, 211.6, 90]]] as [string, P3, P3][]) { expect(spot(floor), name).toBeLessThan(40); expect(eyes.clear(eye, seen, 1.2), `${name} in sight`).toBe(true); }
  });
  it('the first look from the Gate has the pot in it', () => {
    const { eye } = SHOTS['01-water-gate'], [x, z] = [HEART.counter.x, HEART.counter.z]; let n = 0;
    for (let i = 0; i <= 8; i++) for (let k = 0; k <= 5; k++) if (eyes.clear(eye, [x[0] + i, 198, z[0] + k], 1.6)) n++;
    expect(n).toBeGreaterThan(20);
  });
  it('the neighbours are seen through their joins: the Dial from the gallery, the Arcade from the bottom of the Shaft, gold from its rail', () => {
    const V = JOINS['dragon-vein'].dial; expect(eyes.clear([-100, 188.6, 29], [V[0], V[1], V[2]], 2.5), 'the Dial').toBe(true);
    const up = eyes.look([-103, 169.6, 50], [0, 1, 0], 120); expect(up?.part.shade ?? 'sky', 'straight up').not.toBe('sky'); expect(up!.t, 'up to the Arcade').toBeGreaterThan(88);
    expect(eyes.view(SHOTS['07-light-shaft-down'].eye, ...yawTo(SHOTS['07-light-shaft-down'].eye, SHOTS['07-light-shaft-down'].look), 60, 48, 30).filter((q) => q?.part.shade === 'gold').length).toBeGreaterThan(10);
    for (const z of [130, 150]) expect(eyes.clear([-40, 212.6, 100], [-40, 211 + (z - 120) * 0.39 + 3, z], 1), 'the great stair').toBe(true);
  });
  it('nobody walks 50 m without something to do', () => {
    const bad: string[] = [], ours = (q: Spot): boolean => q.x > -120 && q.z > 17 && q.z < 112 && (q.y < 232 || (q.y > 239.8 && q.z > 56)), does = DOES.map(([, x, y, z]) => s.walks([x, y, z])), home = s.walks(HOME);
    s.spots.forEach((q, i) => { if (ours(q) && Number.isFinite(home[i]) && !does.some((d) => d[i] < 25)) bad.push(at(q)); });
    expect(bad.length / s.spots.filter(ours).length, `${bad.slice(0, 5).join(' | ')}`).toBeLessThan(0.02);
  });
  it('people have places: each on a floor, with air round them, away from the next', () => {
    expect(LIFE.length).toBeGreaterThan(20); const bad: string[] = [];
    for (const [does, x, y, z] of LIFE) { const g = s.place.phys.cast(x, y + 1.2, z, 0, -1, 0, 1.8); if (!g || Math.abs(1.2 - g.t) > 0.55) bad.push(`${does}: floor at ${g ? (y + 1.2 - g.t).toFixed(2) : 'nowhere'}`); if (LIFE.some((q) => q[0] !== does && Math.hypot(q[1] - x, q[2] - y, q[3] - z) < 0.9)) bad.push(`${does}: too near another`); }
    expect(bad).toEqual([]);
  });
  it('it is day: the sun is on the court floor, the Deck and the top of the Shaft, and the Flats are in shade', () => {
    const sun = (x0: number, x1: number, z0: number, z1: number, y: number): number => { let n = 0, all = 0; for (let x = x0 + 0.5; x < x1; x += 1) for (let z = z0 + 0.5; z < z1; z += 1) { const f = eyes.look([x, y + 1.4, z], [0, -1, 0], 3); if (!f) continue; all++; if (!eyes.look([x, y + 1.45 - f.t, z], [...SUN] as unknown as P3, 130)) n++; } return n / all; };
    expect(sun(-88, -59, 60, 90, 194), 'court').toBeGreaterThan(0.12); expect(sun(-99, -88, 57, 90, 218), 'Deck').toBeGreaterThan(0.4); expect(sun(-118, -111, 58, 110, 240), 'Sun terrace').toBeGreaterThan(0.6); expect(sun(-92, -88, 60, 76, 187), 'Flats').toBeLessThan(0.1);
    for (const p of [[-66, 195.7, 79], [-74, 195.7, 80], [-74, 195.7, 67.6], [-67.2, 195.7, 74]] as P3[]) { let sky = 0; for (let a = 0; a < 6.28; a += 0.3) if (!eyes.look(p, [Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5], 130)) sky++; expect(sky, `blue over ${p.join(', ')}`).toBeGreaterThan(4); }
  });
  it('a stranger who leans on the stick and jumps for four minutes never leaves the world', () => {
    const bot = new Bot(s.place, SPAWN), r = new Rng('stranger'); let low = Infinity;
    for (let n = 0; n < 60 * 240; n++) { if (n % 50 === 0) { const a = r.range(0, 6.28); bot.look.yaw = a; bot.stick(Math.sin(a), Math.cos(a)); if (r.chance(0.5)) bot.pad.tap('jump'); if (r.chance(0.25)) bot.pad.tap('grapple'); if (r.chance(0.2)) bot.pad.tap('dodge'); } bot.tick(); low = Math.min(low, bot.hero.pos.y); }
    bot.remove(); expect(low).toBeGreaterThan(165);
  }, 60000);
});
