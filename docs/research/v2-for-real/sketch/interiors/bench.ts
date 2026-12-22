// How long does a floor take, what is in it, does every door lead somewhere, and how soon does one see the same flat again?
import { BAY, makeFloor, mix, MODS, plan, reach, rng, type Building, type Floor } from './gen';
export function town(n: number, seed = 1): Building[] { const r = rng(seed); return Array.from({ length: n }, (_, id) => { const bx = 2 + Math.floor(r() * 2), bz = 2 + Math.floor(r() * 4), storeys = 6 + Math.floor(r() * 9); return { id, seed: mix(seed, id), bx, bz, storeys, low: Math.floor(r() * 3), doors: [{ s: 0, side: 2 }, { s: Math.min(storeys - 1, 3 + Math.floor(r() * 5)), side: 3 }] }; }); }
const q = (l: number[], p: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))];
const hash = (f: Floor) => { let h = 0; for (const v of f.grid) h = Math.imul(h ^ v, 16777619); for (const p of f.props) h = Math.imul(h ^ (p.mod * 97 + Math.round(p.x * 100) * 13 + Math.round(p.z * 100) * 7 + p.yaw), 16777619); return h >>> 0; };
export async function run(a: string[]) {
  const B = town(500), times: number[] = [], perM2: number[] = [], counts = { rooms: [] as number[], units: [] as number[], pieces: [] as number[], props: [] as number[], solids: [] as number[], windows: [] as number[], area: [] as number[] };
  for (const b of B.slice(0, 40)) for (let s = 0; s < b.storeys; s++) makeFloor(b, s); // warm
  let floors = 0, bad = 0, badSeeds = 0, dropped = 0, tried = 0, flats = 0; const trades: Record<string, number> = {}, lost: Record<string, number> = {}, sig = new Map<string, number>(), coarse = new Map<string, number>(), order: string[] = [], roomArea: Record<string, number[]> = {};
  for (const b of B) for (let s = 0; s < b.storeys; s++) {
    const t = performance.now(), f = makeFloor(b, s); times.push(performance.now() - t); floors++;
    const area = f.nx * f.nz; perM2.push(times[times.length - 1] / area); counts.area.push(area); counts.rooms.push(f.rooms.length); counts.units.push(f.units.length); counts.pieces.push(f.pieces.length); counts.props.push(f.props.length); counts.solids.push(f.pieces.length + f.props.filter((p) => p.solid).length); counts.windows.push(f.windows.length);
    dropped += f.dropped; tried += f.tried; const w = reach(f); if (w.got < w.all) { bad++; for (const l of w.lost) lost[l] = (lost[l] ?? 0) + 1; }
    if (s % 5 === 0 && hash(f) !== hash(makeFloor(b, s))) badSeeds++;
    for (const u of f.units) { trades[u.trade] = (trades[u.trade] ?? 0) + 1; (roomArea[u.trade] ??= []).push((u.x1 - u.x0) * (u.z1 - u.z0));
      if (u.trade === 'flat' || u.trade === 'family') { flats++; const mine = f.props.filter((p) => f.rooms[p.room].unit === u.id), big = mine.filter((p) => p.w * p.d > .5);
        const k = `${u.trade} ${u.x1 - u.x0}x${u.z1 - u.z0} ` + big.map((p) => p.mod + '@' + Math.round((p.x - u.x0) * 1) + ',' + Math.round((p.z - u.z0) * 1)).sort().join(' '); sig.set(k, (sig.get(k) ?? 0) + 1);
        const c = `${u.trade} ${u.x1 - u.x0}x${u.z1 - u.z0} t${u.tone}`; coarse.set(c, (coarse.get(c) ?? 0) + 1); order.push(c); } }
  }
  // walking into flats at random: how many before one has the same size, plan and colour as one already seen?
  const r = rng(5), firsts: number[] = []; for (let i = 0; i < 2000; i++) { const met = new Set<string>(); let n = 0; for (;;) { n++; const c = order[Math.floor(r() * order.length)]; if (met.has(c)) break; met.add(c); } firsts.push(n); }
  const sizes = Object.fromEntries(Object.entries(roomArea).map(([k, v]) => [k, `${q(v, .1)}/${q(v, .5)}/${q(v, .9)}`]));
  if (a[0]) { const b = B[Number(a[0])]; console.log(`building ${b.id}: ${b.bx * BAY} x ${b.bz * BAY} m, ${b.storeys} storeys`); for (const s of [0, 4]) console.log(`\nfloor ${s}\n` + plan(makeFloor(b, s))); }
  const med = (l: number[]) => `${q(l, .5)} (p95 ${q(l, .95)}, max ${Math.max(...l)})`;
  return { buildings: B.length, floors, msPerFloor: { p50: +q(times, .5).toFixed(3), p95: +q(times, .95).toFixed(3), max: +Math.max(...times).toFixed(2) }, usPerM2: +(q(perM2, .5) * 1000).toFixed(2), wholeTownMs: Math.round(times.reduce((x, y) => x + y, 0)), perFloor: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, med(v)])), totals: { units: Object.values(trades).reduce((x, y) => x + y, 0), areaM2: counts.area.reduce((x, y) => x + y, 0), props: counts.props.reduce((x, y) => x + y, 0) }, trades, unitAreaP10P50P90: sizes, furnitureModules: MODS.length, floorsWithARoomNobodyCanReach: bad, lost, floorsThatDifferOnASecondMake: badSeeds, furnitureLeftOut: +(dropped / tried).toFixed(3), flats, distinctFlatsByBigFurniture: sig.size, distinctFlatsBySizeAndColour: coarse.size, flatsWalkedIntoBeforeOneLooksTheSame: { p10: q(firsts, .1), p50: q(firsts, .5), p90: q(firsts, .9) } };
}
