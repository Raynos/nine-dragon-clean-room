// Does a blast drop exactly what depended on it? 1) the quick local solve against the full one; 2) both against a slow second
// implementation of the rule; 3) how far overload spreads for a given spare strength.
import { compile, solve, touched, type Building, type Graph, type Plan, type Span } from './graph';
const mk = (): Plan => { const buildings: Building[] = [], spans: Span[] = []; for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) { buildings.push({ id: `h${i},${k}`, foot: [i * 32, k * 32, i * 32 + 20, k * 32 + 20], on: 'ground', storeys: 8 + (i * 7 + k * 5) % 12, mat: (i + k) % 4 ? 'concrete' : 'steel' }); if (!((i + k) % 3)) buildings.push({ id: `r${i},${k}`, foot: [i * 32, k * 32, i * 32 + 10, k * 32 + 15], on: `roof:h${i},${k}`, storeys: 3, mat: 'brick' }); if (i && !((i + k) % 2)) spans.push({ id: `b${i},${k}`, from: `h${i - 1},${k}@6`, to: `h${i},${k}@6`, axis: 'x', at: k * 32 + 10, wide: 4, mat: 'steel' }); } return { ground: () => 0, buildings, spans, streets: [], lifts: [] }; };
/** the rule again, written the slow and plain way, by asking until nothing changes */
function slow(g: Graph, dead: Uint8Array): Uint8Array {
  const P = g.pieces, up = new Uint8Array(P.length), bears = new Uint8Array(P.length);
  for (let changed = true; changed;) { changed = false; for (let i = 0; i < P.length; i++) { if (dead[i] || bears[i]) continue; const p = P[i]; if (p.ground || p.below.some((q) => up[q])) { bears[i] = up[i] = 1; changed = true; } }
    for (let i = 0; i < P.length; i++) { if (dead[i] || up[i]) continue; const p = P[i], reach = [0, 1, 2, 3].map((s) => { let q = i, d = 0; for (;;) { const r = P[q].side[s]; if (r < 0 || dead[r]) return Infinity; const h = (n: number): number => s % 2 ? P[n].hz : P[n].hx; d += h(q) + h(r); if (bears[r]) return d; q = r; if (d > 200) return Infinity; } }); const own = [p.hx, p.hz, p.hx, p.hz]; if (reach[0] + reach[2] - 2 * p.hx <= p.span || reach[1] + reach[3] - 2 * p.hz <= p.span || Math.min(...reach.map((d, s) => d - own[s])) <= p.over) { up[i] = 1; changed = true; } } }
  return up;
}
export function run() {
  const { graph: g, faults } = compile(mk()), n = g.pieces.length, out: string[] = [`${n} pieces, ${faults.length} faults`]; let seed = 5; const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let local = 0, plain = 0, fell = 0, far = 0; const tries = 300, st = solve(g, new Uint8Array(n));
  for (let t = 0; t < tries; t++) {
    const c = g.pieces[Math.floor(rnd() * n)], r = 3 + rnd() * 9, dead = new Uint8Array(n), hit = new Set<string>(); g.pieces.forEach((p, i) => { if (Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) < r) { dead[i] = 1; hit.add(p.owner); } });
    const only = touched(g, hit), quick = { stands: st.stands.slice(), load: st.load.slice(), over: [] as number[] }; solve(g, dead, quick, only); const full = solve(g, dead), s = slow(g, dead);
    let a = 0, b = 0; for (let i = 0; i < n; i++) { if (quick.stands[i] !== full.stands[i]) a++; if (full.stands[i] !== s[i]) b++; if (!full.stands[i] && !dead[i]) fell++; if (!full.stands[i] && !only.includes(g.pieces[i].layer)) far++; } if (a) local++; if (b) plain++;
  }
  out.push(`${tries} blasts: quick differs from full in ${local}, full differs from the plain rule in ${plain}; ${(fell / tries).toFixed(1)} pieces fall each time, ${far} outside the part looked at`);
  // one corner column of a 20-storey house, then two, then half the ground floor; with several spare strengths
  const house = compile({ ground: () => 0, buildings: [{ id: 'h', foot: [0, 0, 20, 20], on: 'ground', storeys: 16, mat: 'concrete' }], spans: [], streets: [], lifts: [] }).graph, base = solve(house, new Uint8Array(house.pieces.length)).load.slice();
  for (const spare of [1.2, 1.6, 2, 3]) { house.pieces.forEach((p, i) => { house.cap[i] = Math.max(base[i] * spare, p.t * 2); }); const row: string[] = []; for (const [name, gone] of [['corner bay', (i: number, k: number) => i + k === 0], ['middle bay', (i: number, k: number) => i === 1 && k === 1], ['one side', (_: number, k: number) => k === 0], ['half', (_: number, k: number) => k < 2]] as [string, (i: number, k: number) => boolean][]) { const dead = new Uint8Array(house.pieces.length); house.pieces.forEach((p, i) => { if (p.s === 0 && gone(p.i, p.k)) dead[i] = 1; }); let s = solve(house, dead), turns = 0; const first = house.pieces.filter((_, i) => !s.stands[i]).length; for (; s.over.length && turns < 40; turns++) { for (const i of s.over) dead[i] = 1; s = solve(house, dead); } row.push(`${name} ${first}→${house.pieces.filter((_, i) => !s.stands[i]).length} (${turns})`); } out.push(`spare ${spare}: of 256, down at once → after overload (rounds): ${row.join('; ')}`); }
  return out.join('\n');
}
