// Every building can be entered: what making, walking, filming and dropping one costs, with the game's own hero, camera and nav bake.
import { Bot } from './repo/tests/bot';
import { SpringCamera } from './repo/src/actors/camera';
import { Physics, turn } from './repo/src/core/physics';
import { Place } from './repo/src/core/place';
import { feel } from './repo/src/ground/feel';
import { FlatNav, pack } from './repo/src/ground/flat-nav';
import { compile, solve, type Building } from './graph';
import { furnish, shutIn, type Inside, type Part } from './rooms';

const r2 = (v: number) => +v.toFixed(2);
const boxes = (parts: Part[]) => parts.filter((p) => p.kind !== 'door').map((p) => ({ x: p.x, y: p.y, z: p.z, hx: p.hx, hy: p.hy, hz: p.hz, ...(p.pitch ? { rot: turn('x', p.pitch) } : {}) }));
export async function run() {
  const N = 12, b: Building = { id: 'block', foot: [-10, -10, 10, 10], on: 'ground', storeys: N, mat: 'concrete' }, inside: Inside = { stair: [3, 2], hall: 1, use: [{ from: 0, to: 1, is: 'shop' }, { from: 1, to: N, is: 'flats' }], street: [{ storey: 0, bay: [0, 1], side: 2 }, { storey: 4, bay: [0, 1], side: 2 }] };
  const { graph: g, faults } = compile({ ground: () => 0, buildings: [b], streets: [], spans: [], lifts: [] });
  // warm up, then time
  for (let n = 0; n < 40; n++) for (let s = 0; s < N; s++) furnish(g, 'block', inside, s);
  let t = performance.now(); const all = Array.from({ length: N }, (_, s) => furnish(g, 'block', inside, s)), made = performance.now() - t, shut = shutIn(all), sealed = shutIn(Array.from({ length: N }, (_, s) => furnish(g, 'block', { ...inside, street: [] }, s)));
  const phys = await Physics.create(), place = new Place(phys, { solids: [{ x: 0, y: -1, z: 0, hx: 40, hy: 1, hz: 40, tone: 'floor' }], anchors: [], updrafts: [], labels: [], spawn: { x: -14, y: 0, z: -2.5 } });
  // put in and taken out again, a storey at a time
  const put: number[] = [], out: number[] = []; for (let n = 0; n < 60; n++) { t = performance.now(); const body = phys.addStatic(boxes(all[n % N].parts)); put.push(performance.now() - t); t = performance.now(); phys.world.removeRigidBody(body); out.push(performance.now() - t); }
  put.sort((a, b) => a - b); out.sort((a, b) => a - b);
  for (const s of all) phys.addStatic(boxes(s.parts)); phys.refreshQueries();
  const start = { x: -14, y: 0, z: -2.5 };
  t = performance.now(); const data = feel(phys, { min: { x: -16, y: -1, z: -12 }, max: { x: 12, y: N * 3.5 + 3, z: 12 } }, [start], []), bake = performance.now() - t; const nav = new FlatNav(data), floors = [...new Set([...data.y].map((y) => Math.round(y / 3.5 * 10) / 10))].filter((v) => Math.abs(v % 1) < .01).length;
  t = performance.now(); feel(phys, { min: { x: -11, y: 6.9, z: -11 }, max: { x: 11, y: 10.4, z: 11 } }, [{ x: -8, y: 7, z: -2.5 }], []); const one = performance.now() - t;
  // up from the street to a flat on the top floor
  const goal = { x: -7.5, y: (N - 1) * 3.5, z: 7.5 }, near = nav.nearest(goal, 2.5), way = near && nav.path(start, near, Infinity) as { x: number; y: number; z: number }[] | null;
  const bot = new Bot(place, { ...start, y: .05 }), cam = new SpringCamera(phys), arms: Record<string, number[]> = { hall: [], stair: [], room: [] }; let i = 0, ok = false, mark = { ...bot.hero.pos }, since = 0, replans = 0, pts = way ?? [];
  if (way && near) ok = bot.run(240, () => {
    const h = bot.hero.pos; if (Math.hypot(h.x - near.x, h.z - near.z) < .8 && Math.abs(h.y - near.y) < .6) return true;
    if (++since > 90) { if (Math.hypot(h.x - mark.x, h.z - mark.z) < .8) { const w = nav.path(h, near, Infinity) as typeof pts | null; if (w) { pts = w; i = 0; replans++; } } mark = { ...h }; since = 0; }
    const p = pts[Math.min(i, pts.length - 1)], dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz); if (d < .45 && i < pts.length - 1) i++;
    bot.stick(dx / (d || 1), dz / (d || 1)); cam.update(1 / 60, h, 16 / 9);
    if (h.x > -10) { const ci = Math.floor((h.x + 10) / 5), ck = Math.floor((h.z + 10) / 5); arms[ci === 3 && ck === 2 ? 'stair' : ck === 1 ? 'hall' : 'room'].push(cam.arm); }
    return false;
  });
  const arm = Object.fromEntries(Object.entries(arms).map(([k, v]) => { v.sort((a, b) => a - b); return [k, v.length ? { frames: v.length, p10: r2(v[Math.floor(v.length * .1)]), p50: r2(v[v.length >> 1]) } : null]; }));
  // stand in the middle of every flat and look round
  const look: number[] = []; for (const s of [1, 5, 9]) for (const [x, z] of [[-7.5, -7.5], [-2.5, 7.5], [2.5, 2.5], [-7.5, 2.5]]) { const c = new SpringCamera(phys); for (let y = 0; y < 8; y++) { c.yaw = y * Math.PI / 4; for (let n = 0; n < 40; n++) c.update(1 / 60, { x, y: s * 3.5 + .02, z }, 16 / 9); look.push(c.arm); } } look.sort((a, b) => a - b);
  // a stair bay is lost: which rooms go, and is the rest still reached?
  const dead = new Uint8Array(g.pieces.length); for (const n of g.owners.get('block')!) { const p = g.pieces[n]; if (p.s === 2 && p.i >= 2 && p.k >= 2) dead[n] = 1; } const st = solve(g, dead), gone = [...st.stands].filter((v) => !v).length, left = all.map((s) => ({ parts: s.parts.filter((p) => st.stands[p.piece]), rooms: s.rooms.filter((r) => { const n = g.pieces.findIndex((p) => p.s === Number(r.id.split('/')[0]) && p.i === r.bay[0] && p.k === r.bay[1]); return st.stands[n]; }) })), cutOff = shutIn(left.map((s) => ({ ...s, rooms: s.rooms.map((r) => ({ ...r, to: r.to })) })).map((s, _, a) => { const have = new Set(a.flatMap((q) => q.rooms.map((r) => r.id)).concat('street')); return { ...s, rooms: s.rooms.map((r) => ({ ...r, to: r.to.filter((t) => have.has(t)) })) }; }));
  const parts = all.map((s) => s.parts.length), n = parts.reduce((a, b) => a + b, 0), colliders = all.reduce((a, s) => a + boxes(s.parts).length, 0);
  return { faults, storeys: N, partsPerStorey: r2(n / N), collidersPerStorey: r2(colliders / N), things: all.reduce((a, s) => a + s.parts.filter((p) => p.kind === 'thing').length, 0), makeBuildingMs: r2(made), makeStoreyMs: r2(made / N), putStoreyMs: [r2(put[30]), r2(put[57])], takeStoreyMs: [r2(out[30]), r2(out[57])], shut, sealedRoomsFound: sealed.length, bakeBuildingMs: r2(bake), bakeStoreyMs: r2(one), navFloors: nav.size, navFileKB: r2(pack(data).byteLength / 1024), storeysWalkable: floors, way: way?.length, walked: ok, secs: r2(bot.n / 60), replans, end: bot.hero.pos, arm, roomArm: { p10: r2(look[Math.floor(look.length * .1)]), p50: r2(look[look.length >> 1]), least: r2(look[0]), under1_5: look.filter((v) => v < 1.5).length + '/' + look.length }, blast: { gone, cutOff: cutOff.length }, stepMs: (() => { const t = performance.now(); for (let i = 0; i < 100; i++) phys.step(); return r2((performance.now() - t) / 100); })() };
}
