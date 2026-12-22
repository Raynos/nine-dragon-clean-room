// Do rooms and the collapse test share pieces? Every room piece is named by its bay. Shoot out ground bays, ask the collapse
// prototype (the parallel structure work's graph.ts, read only) what still stands, and see which room pieces go with it.
import { compile, solve, type Plan } from '../engine-big/graph';
import { BAY, makeFloor, STOREY } from './gen';
import { town } from './bench';
export async function run() {
  const out: any[] = [];
  for (const b of town(40).filter((q) => q.bx * q.bz >= 9 && q.storeys >= 10).slice(0, 4)) {
    const plan: Plan = { ground: () => 0, buildings: [{ id: 'b', foot: [0, 0, b.bx * BAY, b.bz * BAY], on: 'ground', storeys: b.storeys, mat: 'concrete', bay: BAY, storey: STOREY }], streets: [], spans: [], lifts: [] };
    const { graph, faults } = compile(plan), floors = Array.from({ length: b.storeys }, (_, s) => makeFloor(b, s)), key = new Map(graph.pieces.map((p, i) => [p.s * 1000 + p.k * b.bx + p.i, i]));
    let homeless = 0, all = 0; for (const f of floors) for (const p of f.pieces) { all++; if (!key.has(f.s * 1000 + p.bay)) homeless++; }
    const hit = (kill: number[]) => { const dead = new Uint8Array(graph.pieces.length); for (const k of kill) dead[key.get(k)!] = 1; const t = performance.now(); let st = solve(graph, dead); for (let n = 0; n < 50 && st.over.length; n++) { for (const i of st.over) dead[i] = 1; st = solve(graph, dead); } const ms = performance.now() - t; const gone = (f: typeof floors[0], bay: number) => !st.stands[key.get(f.s * 1000 + bay)!];
      let bays = 0, lost = 0, props = 0, rooms = 0; for (const f of floors) { for (let k = 0; k < b.bx * b.bz; k++) if (gone(f, k)) bays++; for (const p of f.pieces) if (gone(f, p.bay)) lost++; const bayAt = (x: number, z: number) => Math.min(b.bz - 1, Math.floor(z / BAY)) * b.bx + Math.min(b.bx - 1, Math.floor(x / BAY)); for (const p of f.props) if (gone(f, bayAt(p.x, p.z))) props++; for (const r of f.rooms) { let g = false; for (let z = r.z0; z < r.z1; z++) for (let x = r.x0; x < r.x1; x++) if (gone(f, bayAt(x + .5, z + .5))) g = true; if (g) rooms++; } }
      return { hit: kill.length, solveMs: +ms.toFixed(2), baysFallen: `${bays}/${graph.pieces.length}`, roomPiecesFallen: `${lost}/${all}`, furnitureFallen: props, roomsOpened: rooms }; };
    out.push({ building: `${b.bx}x${b.bz} bays, ${b.storeys} storeys`, faults: faults.length, roomPieces: all, piecesWithNoBay: homeless, 'one corner bay, ground': hit([0]), 'one whole side, ground': hit(Array.from({ length: b.bz }, (_, k) => k * b.bx)), 'one bay, fifth floor': hit([5000 + 1]) });
  }
  return out;
}
