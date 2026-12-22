// What must be saved, and what a loaded floor weighs in memory as plain data.
import { makeFloor } from './gen';
import { town } from './bench';
import { gzipSync } from 'node:zlib';
export async function run() {
  const B = town(400); const hold: any[] = []; (globalThis as any).gc?.(); const m0 = process.memoryUsage().heapUsed; let n = 0; for (const b of B) for (let s = 0; s < b.storeys; s++) { hold.push(makeFloor(b, s)); n++; } (globalThis as any).gc?.(); const per = (process.memoryUsage().heapUsed - m0) / n;
  // the plan of 400 buildings as text; then a save after touching 1,000 rooms: key + bit field of things taken, broken, opened
  const planText = JSON.stringify(B.map((b) => [b.seed, b.bx, b.bz, b.storeys, b.low, b.doors.map((d) => [d.s, d.side])]));
  let units = 0; for (const f of hold) units += f.units.length; const save: Record<string, [number, number]> = {}; for (let i = 0; i < 1000; i++) { const b = B[(i * 7) % 400]; save[`${b.id}.${i % b.storeys}.${i % 9}`] = [(i * 2654435761) >>> 0, i % 7]; }
  const txt = JSON.stringify(save); return { floors: n, units, heapKBPerFloor: +(per / 1024).toFixed(1), planOf400Buildings: { bytes: planText.length, gz: gzipSync(planText).length }, saveOf1000TouchedRooms: { bytes: txt.length, gz: gzipSync(txt).length, bytesPerRoom: +(txt.length / 1000).toFixed(1) } };
}
