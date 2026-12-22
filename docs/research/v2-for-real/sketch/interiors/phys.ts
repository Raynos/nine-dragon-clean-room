// What a floor of rooms costs the real physics wrapper: put in, step, sweep, take out.
import { Physics, type BoxCol } from './repo/src/core/physics';
import { StackCity } from './repo/src/ground/stack';
import { Place } from './repo/src/core/place';
import { makeFloor, STOREY, type Floor } from './gen';
import { town } from './bench';
const q = (l: number[], p: number) => +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(3);
export const boxesOf = (f: Floor, ox = 0, oy = 0, oz = 0): BoxCol[] => [...f.pieces.map((p) => ({ x: ox + p.x, y: oy + p.y, z: oz + p.z, hx: p.hx, hy: p.hy, hz: p.hz })), ...f.props.filter((p) => p.solid && p.w * p.d > .15).map((p) => ({ x: ox + p.x, y: oy + p.h / 2, z: oz + p.z, hx: p.w / 2, hy: p.h / 2, hz: p.d / 2 }))];
export async function run() {
  const phys = await Physics.create(), city = new StackCity(); new Place(phys, city.geo); phys.step(); phys.step();
  const cityColliders = phys.world.colliders.len(), B = town(120), put: number[] = [], out: number[] = [], n: number[] = [], refresh: number[] = [];
  const base: number[] = []; for (let i = 0; i < 300; i++) { const t = performance.now(); phys.step(); base.push(performance.now() - t); }
  for (const b of B) for (const s of [0, 1, 2]) { const boxes = boxesOf(makeFloor(b, s), 1000 + b.id * 30, s * STOREY, 0); const t = performance.now(); const body = phys.addStatic(boxes); put.push(performance.now() - t); n.push(boxes.length); const t1 = performance.now(); phys.step(); refresh.push(performance.now() - t1); const t2 = performance.now(); phys.world.removeRigidBody(body); out.push(performance.now() - t2); phys.step(); }
  // kept loaded: 3 floors of 4 buildings, as when standing at a lobby
  const mem0 = process.memoryUsage(); let kept = 0; for (const b of B.slice(0, 4)) for (const s of [0, 1, 2]) { const boxes = boxesOf(makeFloor(b, s), 1000 + b.id * 30, s * STOREY, 0); phys.addStatic(boxes); kept += boxes.length; }
  phys.step(); phys.step(); const with12: number[] = []; for (let i = 0; i < 300; i++) { const t = performance.now(); phys.step(); with12.push(performance.now() - t); }
  void mem0; const sweep = (x: number, y: number, z: number) => { const t = performance.now(); for (let i = 0; i < 2000; i++) phys.sweepBall(.22, x, y, z, Math.sin(i), -.1, Math.cos(i), 4.3); return +((performance.now() - t) / 2).toFixed(2); };
  const c = phys.capsule(1006, 1, 5, .55, .32, 2, 1), o = { x: 0, y: 0, z: 0 }, t = performance.now(); for (let i = 0; i < 2000; i++) phys.move(c, Math.sin(i) * .1, -.05, Math.cos(i) * .1, o); const move = +((performance.now() - t) / 2).toFixed(2);
  return { cityColliders, collidersPerFloor: { p50: q(n, .5), p95: q(n, .95) }, putFloorMs: { p50: q(put, .5), p95: q(put, .95), max: q(put, 1) }, firstStepAfterMs: { p50: q(refresh, .5), p95: q(refresh, .95) }, takeOutMs: { p50: q(out, .5), p95: q(out, .95) }, stepMs: { cityOnly: q(base, .5), with12Floors: q(with12, .5) }, keptColliders: kept, usPerSweep: { indoors: sweep(1006, 1.5, 5) }, usPerMoveIndoors: move };
}
