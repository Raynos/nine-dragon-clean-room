// How somebody runs away over the ways that people walk in a district: all of them in one net, and on it always to where he is before whoever is after him.
import type { Vec } from '../core/hook';

export const between = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** m: a point at least every so many; two ways that come so near to each other are joined; he looks so far ahead; m/s of him and of whoever is after him, as he reckons */
export const FLIGHT = { step: 1.5, joins: 2.2, ahead: 60, /** a shorter run is none */ least: 6, own: 7.5, his: 9, /** a place has to be so much better (m) before he changes his mind */ sure: 7, dear: 2.5 } as const;

/** the points, and from each the others that he can reach straight, how far (m), and how gladly: 1, or `FLIGHT.dear` where he would be behind the stalls */
export interface Net { at: Vec[]; to: { n: number; m: number; dear: number }[][] }
/** `clear`: nothing solid between two points */
export function netOf(ways: readonly (readonly Vec[])[], clear: (a: Vec, b: Vec) => boolean, free: (p: Vec) => boolean = () => true): Net {
  const net: Net = { at: [], to: [] }, of: number[] = [], joined = new Set<string>();
  const join = (a: number, b: number): void => { const m = between(net.at[a]!, net.at[b]!); net.to[a]!.push({ n: b, m, dear: 1 }); net.to[b]!.push({ n: a, m, dear: 1 }); };
  ways.forEach((way, w) => {
    let last = -1;
    way.forEach((p, i) => {
      const a = way[i - 1], n = a ? Math.max(1, Math.ceil(between(a, p) / FLIGHT.step)) : 1;
      for (let k = 1; k <= n; k++) {
        const q = a ? { x: a.x + (p.x - a.x) * k / n, y: a.y + (p.y - a.y) * k / n, z: a.z + (p.z - a.z) * k / n } : { x: p.x, y: p.y, z: p.z };
        if (!free(q)) { last = -1; continue; }
        net.at.push(q); net.to.push([]); of.push(w); if (last >= 0) join(last, net.at.length - 1); last = net.at.length - 1;
      }
    });
  });
  // (two ways side by side need no rung at every step: one every 6 m)
  for (let a = 0; a < net.at.length; a++) for (let b = a + 1; b < net.at.length; b++) {
    if (of[a] === of[b]) continue; const p = net.at[a]!, q = net.at[b]!; if (Math.abs(p.x - q.x) > FLIGHT.joins || Math.abs(p.z - q.z) > FLIGHT.joins || Math.abs(p.y - q.y) > 0.4 || between(p, q) > FLIGHT.joins) continue;
    const rung = `${of[a]} ${of[b]} ${Math.round(p.x / 6)} ${Math.round(p.z / 6)}`; if (joined.has(rung) || !clear(p, q)) continue; joined.add(rung); join(a, b);
  }
  return net;
}

/** every point he can come to from `from`: how far it is, and over which one. `safe`: only as long as he is there first */
function reach(net: Net, from: number, foe: Vec | null, far: number): Map<number, { m: number; dear: number; by: number }> {
  // (sorted into half metres: the nearest first costs nothing then)
  const got = new Map([[from, { m: 0, dear: 0, by: -1 }]]), open: number[][] = [[from]], done = new Set<number>();
  for (let k = 0; k < open.length; k++) for (const n of open[k] ?? []) {
    const g = got.get(n)!; if (done.has(n)) continue; done.add(n);
    for (const t of net.to[n]!) {
      const m = g.m + t.m, dear = g.dear + t.m * t.dear, was = got.get(t.n); if (m > far || (was && was.dear <= dear)) continue;
      if (foe && between(net.at[t.n]!, foe) / FLIGHT.his < m / FLIGHT.own + 0.35) continue;
      got.set(t.n, { m, dear, by: n }); (open[Math.max(k, Math.floor(dear * 2))] ??= []).push(t.n);
    }
  }
  return got;
}
/** all that hangs together with a point (m of way, each once) */
export const roomFrom = (net: Net, from: number): number => { let m = 0; for (const n of reach(net, from, null, Infinity).keys()) for (const t of net.to[n]!) m += t.m / 2; return m; };

/** Out of sight by the shortest way, as a line of points without the one he is at: when nobody is after him any more. Empty: there is no such place, or he is there */
export function hides(net: Net, from: number, seen: (p: Vec) => boolean): number[] {
  const got = reach(net, from, null, Infinity); let best = -1, least = Infinity; for (const [n, g] of got) if (g.dear < least && !seen(net.at[n]!)) { least = g.dear; best = n; }
  const line: number[] = []; for (let n = best; n >= 0 && n !== from; n = got.get(n)!.by) line.unshift(n); return line;
}

/** Where he runs to next, as a line of points without the one he is at. Empty: he is cornered. `now`: where he was running to, which he keeps to unless another place is much better */
export function flees(net: Net, from: number, foe: Vec, now = -1, /** past him, however near he is */ past = false): number[] {
  const got = reach(net, from, past ? null : foe, FLIGHT.ahead); let best = -1, most = -Infinity;
  for (const [n, g] of got) { if (g.m < FLIGHT.least && n !== now) continue; const score = Math.min(50, between(net.at[n]!, foe)) + g.m * 0.4 - (g.dear - g.m) * 0.8 + (n === now ? FLIGHT.sure : 0); if (score > most) { most = score; best = n; } }
  const line: number[] = []; for (let n = best; n >= 0 && n !== from; n = got.get(n)!.by) line.unshift(n); return line;
}
