// Does the hand-written floor work in the game's own physics and nav, what does a sheet weigh, and how alike are homes?
import { gzipSync } from 'node:zlib';
import { Physics } from './repo/src/core/physics';
import { feel } from './repo/src/ground/feel';
import { FlatNav, pack } from './repo/src/ground/flat-nav';
import { makeFloor, plan, reach, STOREY } from './gen';
import { town } from './bench';
import { boxesOf } from './phys';
import { alike, build, FLOOR9 } from './hand';
const q = (l: number[], p: number) => +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(2);
async function walk(f: any) { const phys = await Physics.create(); phys.addStatic(boxesOf(f)); phys.step(); phys.step(); phys.refreshQueries(); const st = f.rooms.find((r: any) => r.kind === 'corridor'), start = { x: st.x0 + 1, y: 0, z: st.z0 + 1 }; const t = performance.now(), d = feel(phys, { min: { x: -.5, y: -.5, z: -.5 }, max: { x: f.nx + .5, y: 2.2, z: f.nz + .5 } }, [start], []), ms = performance.now() - t, nav = new FlatNav(d), shut: string[] = []; let n = 0;
  for (const r of f.rooms) { if (['stair', 'shaft', 'niche'].includes(r.kind)) continue; n++; let ok = false; for (let z = r.z0 + .5; z < r.z1 && !ok; z += .5) for (let x = r.x0 + .5; x < r.x1 && !ok; x += .5) { if (f.grid[Math.floor(z) * f.nx + Math.floor(x)] !== r.id) continue; const near = nav.nearest({ x, y: 0, z }, .4); if (near && Math.abs(near.y) < .3 && nav.path(start, near, Infinity)) ok = true; } if (!ok) shut.push(r.kind); }
  return { rooms: n, shut, bakeMs: +ms.toFixed(1), navBytes: pack(d).byteLength }; }
export async function run() {
  const { f, faults } = build(FLOOR9), homes = Object.values(FLOOR9.homes), text = JSON.stringify(FLOOR9);
  const mine = homes.map((_, i) => ({ mods: f.props.filter((p) => f.rooms[p.room].unit === i).map((p) => p.mod), area: [...f.grid].filter((v) => f.rooms[v].unit === i).length }));
  const pairs: number[] = []; for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) pairs.push(alike(mine[i], mine[j]));
  // the generator's homes, each against its nearest twin among 2,000 others
  const gen: { mods: number[]; area: number }[] = [], walks: any[] = []; for (const b of town(500, 3)) { for (let s = 1; s < b.storeys && gen.length < 2000; s++) { const g = makeFloor(b, s); for (const u of g.units) if (u.trade === 'flat' || u.trade === 'family') gen.push({ mods: g.props.filter((p) => g.rooms[p.room].unit === u.id).map((p) => p.mod), area: (u.x1 - u.x0) * (u.z1 - u.z0) }); } }
  const twin = gen.slice(0, 500).map((a, i) => Math.max(...gen.map((b, j) => (i === j ? 0 : alike(a, b))))), any = Array.from({ length: 5000 }, (_, i) => alike(gen[(i * 7919) % gen.length], gen[(i * 104729 + 13) % gen.length]));
  for (const b of town(30, 4)) walks.push(await walk(makeFloor(b, 3)));
  return { hand: { homes: homes.length, areas: mine.map((m) => m.area), things: mine.map((m) => m.mods.length), faults, reach: reach(f), walk: await walk(f), sheetBytes: text.length, bytesPerHome: Math.round(text.length / homes.length), gz: gzipSync(text).length, alikeWorstPair: q(pairs, 1), alikeTypical: q(pairs, .5) }, generated: { homes: gen.length, nearestTwin: { p10: q(twin, .1), p50: q(twin, .5), p90: q(twin, .9) }, twinsOver80pc: twin.filter((v) => v > .8).length / twin.length, anyPair: q(any, .5) }, generatedFloorsWalked: { floors: walks.length, rooms: walks.reduce((a, w) => a + w.rooms, 0), shut: walks.flatMap((w) => w.shut).length, shutKinds: Object.entries(walks.flatMap((w) => w.shut).reduce((a: any, k: string) => ((a[k] = (a[k] ?? 0) + 1), a), {})).map((e) => e.join(' ')).join(', '), bakeMsP50: q(walks.map((w) => w.bakeMs), .5), navKBP50: q(walks.map((w) => w.navBytes / 1024), .5) } };
}
void STOREY;
