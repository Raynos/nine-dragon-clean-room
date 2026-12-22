// N walkable streets on one vertical line, through the game's own physics, nav bake, way-finder, map tracer, hero and camera.
import { Bot } from './repo/tests/bot';
import { SpringCamera } from './repo/src/actors/camera';
import { Physics, turn, type BoxCol } from './repo/src/core/physics';
import { Place, type Solid } from './repo/src/core/place';
import { cellsNear } from './repo/src/core/space';
import { findOpenGround, isOpenGround } from './repo/src/core/safe-ground';
import { feel } from './repo/src/ground/feel';
import { FlatNav, pack, unpack } from './repo/src/ground/flat-nav';
import { pieces } from './repo/src/ui/map-shape';
import { M } from './repo/src/metrics';

const HALF = 32, HOLE = 6; // a 64 m square of city with a 12 m atrium through every level
/** `gap`: metres from one street to the next */
function city(n: number, gap: number) {
  const solids: Solid[] = [], y0 = 60;
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: Solid['tone'] = 'floor', rot?: BoxCol['rot']) => solids.push({ x, y, z, hx, hy, hz, tone, rot });
  const run = Math.max(8, gap * 1.6), a = Math.atan2(gap, run);
  for (let i = 0; i < n; i++) {
    const y = y0 + i * gap, side = i % 2 ? 1 : -1, sx = side * 24;
    // slab in strips round the atrium and, but for the lowest, round the stair that comes up through it
    const from = -side * 24, top = i > 0 ? { x0: from - 3, x1: from + 3, z0: -run / 2, z1: run / 2 } : null;
    for (let x = -HALF; x < HALF; x += 2) for (let z = -HALF; z < HALF;) {
      const cut = (z: number): boolean => i > 0 && ((Math.abs(x + 1) < HOLE && Math.abs(z + 1) < HOLE) || (!!top && x + 1 > top.x0 && x + 1 < top.x1 && z + 1 > top.z0 && z + 1 < top.z1));
      if (cut(z)) { z += 2; continue; }
      let e = z; while (e < HALF && !cut(e)) e += 2;
      box(x + 1, y - .2, (z + e) / 2, 1, .2, (e - z) / 2); z = e;
    }
    // houses with real walls, one storey under the next slab
    for (const [hx, hz] of [[-14, -20], [14, -20], [-14, 20], [14, 20], [0, -24], [0, 24]]) box(hx, y + gap / 2 - .2, hz, 4, gap / 2 - .2, 4, 'wall');
    // the stair to the next street
    if (i < n - 1) box(sx, y + gap / 2 - .2 * Math.cos(a), 0, 2.5, .2, Math.hypot(run, gap) / 2 + .2, 'floor', turn('x', -a));
  }
  return { solids, y0, run };
}
const ms = <T>(f: () => T): [T, number] => { const t = performance.now(), r = f(); return [r, performance.now() - t]; };
const r1 = (v: number) => +v.toFixed(1), r3 = (v: number) => +v.toFixed(3);

export async function run(args: string[]) {
  const rows: any[] = [];
  for (const [n, gap] of args.length ? [args.map(Number) as [number, number]] : [[1, 8], [5, 8], [10, 8], [20, 8], [20, 4], [20, 3]] as [number, number][]) {
    const { solids, y0, run } = city(n, gap), phys = await Physics.create();
    const [place, install] = ms(() => new Place(phys, { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: y0, z: 12 } }));
    const start = { x: 10, y: y0, z: 10 }, topY = y0 + (n - 1) * gap, goal = { x: 10, y: topY, z: 10 };
    const [data, bake] = ms(() => feel(phys, { min: { x: -HALF - 1, y: y0 - 2, z: -HALF - 1 }, max: { x: HALF + 1, y: topY + gap, z: HALF + 1 } }, [start], []));
    const file = pack(data), [nav, build] = ms(() => new FlatNav(unpack(file)));
    let mem = 0; for (const o of [nav, data]) for (const v of Object.values(o as any)) if (ArrayBuffer.isView(v)) mem += v.byteLength;
    const levels = new Set([...data.y].map((y) => Math.round((y - y0) / gap * 10) / 10).filter((v) => Math.abs(v - Math.round(v)) < .001));
    // does the question "what ground is near here" ever answer with another street?
    let wrong = 0; for (let i = 0; i < n; i++) for (const up of [0, .4, 1, 1.4]) { const q = nav.nearest({ x: 11, y: y0 + i * gap + up, z: 11 }, 2.5); if (!q || Math.abs(q.y - (y0 + i * gap)) > .1) wrong++; }
    const [way, search] = ms(() => nav.path(start, goal, Infinity)), [near, foe] = ms(() => nav.path(start, { ...start, x: -10 }));
    const foeUp = n > 1 ? ms(() => nav.path(start, { x: 10, y: y0 + gap, z: 10 }))[1] : 0;
    const [map, trace] = ms(() => pieces(data));
    // the real hero walks from the lowest street to the highest
    let ok = n === 1, secs = 0, stuck: any = null;
    if (way && n > 1) {
      const bot = new Bot(place, { ...start, y: start.y + .05 }); let i = 0, pts = way as { x: number; y: number; z: number }[], mark = { ...bot.hero.pos }, since = 0, replans = 0;
      ok = bot.run(30 * n, () => {
        const h = bot.hero.pos; if (Math.abs(h.y - topY) < .3 && Math.hypot(h.x - goal.x, h.z - goal.z) < 1) return true;
        if (++since > 90) { if (Math.hypot(h.x - mark.x, h.z - mark.z) < 1) { const w = nav.path(h, goal, Infinity); if (w) { pts = w; i = 0; replans++; } } mark = { ...h }; since = 0; }
        const p = pts[Math.min(i, pts.length - 1)], dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz);
        if (d < .5 && i < pts.length - 1) i++;
        bot.stick(dx / (d || 1), dz / (d || 1)); return false;
      });
      secs = bot.n / 60; if (!ok) stuck = { ...bot.hero.pos, replans }; else if (replans) stuck = { replans };
      bot.remove();
    }
    // the cost of a tick for one body and its camera on the middle street, and how much of the boom is left indoors
    const midY = y0 + Math.floor(n / 2) * gap, bot = new Bot(place, { x: 20, y: midY + .05, z: 8 }), cam = new SpringCamera(phys);
    let arm = 0, k = 0; const t0 = performance.now();
    for (; k < 600; k++) { bot.stick(Math.cos(k / 60), Math.sin(k / 60)); bot.hero.tick(bot.pad, cam); bot.pad.now += M.tick; }
    const hero = (performance.now() - t0) / 600, t1 = performance.now();
    for (let j = 0; j < 600; j++) { cam.update(1 / 60, bot.hero.pos, .46); arm += cam.arm; }
    const lens = (performance.now() - t1) / 600, t2 = performance.now(); for (let j = 0; j < 100; j++) phys.step(); const step = (performance.now() - t2) / 100;
    bot.remove();
    // over the atrium rail at the top: where, how fast and how hurt do they land? Then the same with the umbrella
    let fall: any = null;
    if (n > 1) {
      const b = new Bot(place, { x: 0, y: topY + 1, z: 0 }); let v = 0, land = false, state = ''; const ok = b.run(30, () => { v = Math.min(v, b.hero.vel.y); if (b.hero.grounded) { state = b.hero.st; return land = true; } return false; });
      fall = { secs: r1(b.n / 60), y: r1(b.hero.pos.y - y0), metres: r1(topY - b.hero.pos.y), fastest: r1(-v), state, land: land && ok }; b.remove();
    }
    const q = findOpenGround(phys, 12, midY, 12), safe = isOpenGround(phys, 11, midY + .02, 11);
    rows.push({ n, gap, solids: solids.length, colliders: phys.world.colliders.len(), install: r1(install), floors: nav.size, streetsFound: levels.size, bakeMs: r1(bake), fileKB: Math.round(file.byteLength / 1024), navBuildMs: r1(build), navMB: r1(mem / 1e6), bytesPerFloor: Math.round(mem / nav.size), wrong, way: way?.length ?? null, searchMs: r1(search), foeMs: r1(foe), foeUpMs: r1(foeUp), nearOk: !!near, mapPieces: map.length, traceMs: r1(trace), climbOk: ok, climbSecs: r1(secs), stuck, heroMs: r3(hero), cameraMs: r3(lens), arm: r3(arm / 600), stepMs: r3(step), fall, safe, rescueNear: q && r1(q.y - midY), cellsRound: cellsNear(0, midY, 0, M.streamNear).length, run });
  }
  return rows.map((r) => JSON.stringify(r)).join('\n');
}
