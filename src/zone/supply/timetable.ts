// One fresh load, one return. The post has to receive the load before a local hand can
// lift it. Everyone uses the city's saved clock, including while neither end is in view.
import type { Vec } from '../../core/hook';
import { on } from '../../districts/rope-street/where';
import { point, sites, type Site } from './sites';
import runs from './runs.json';

export type Goods = 'breakfast' | 'bedding' | 'light' | 'materials' | 'wind';
type Run = keyof typeof runs;
type Sort = readonly [run: Run, district: string, at: Site, seconds?: number];
export interface Hand {
  id: Run; district: string; site: Site; at: Vec;
  track: { at: Vec; second: number }[];
  first: number; ready: number; last: number;
  box: { min: Vec; max: Vec };
}
export interface Line {
  id: Goods; offset: number; hands: Hand[]; arrive: number; cycle: number;
}
const lift = 3, dwell = 6;
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const mix = (a: Vec, b: Vec, f: number): Vec => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f });
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const cycle = (line: Line, t: number) => ((t + line.offset) % line.cycle + line.cycle) % line.cycle;

function plan(id: Goods, offset: number, sorts: Sort[]): Line {
  let t = 0;
  const hands = sorts.map(([run, district, site, transfer = 0]) => {
    const first = t, at = point(sites[site]), track: Hand['track'] = [], box = { min: { ...at }, max: { ...at } };
    t += lift;
    let ready = first;
    for (const leg of runs[run]) {
      for (const [x, y, z] of leg) {
        const there = { x, y, z }, prev = track.at(-1)?.at;
        if (prev) {
          const d = gap(prev, there);
          if (d < .001) continue;
          // Slow down over steps. The light cart is the only wheeled load.
          t += d / (id === 'light' ? 1.29 : 1.62) + Math.abs(y - prev.y) * .65;
        }
        track.push({ at: there, second: t });
        for (const k of ['x','y','z'] as const) {
          box.min[k] = Math.min(box.min[k], there[k]);
          box.max[k] = Math.max(box.max[k], there[k]);
        }
      }
      const end = track.at(-1)!.at;
      if (gap(at, end) < .65) {
        t += dwell;
        track.push({ at: end, second: t });
        ready = t;
      }
    }
    t += lift;
    const last = t;
    t += transfer;
    return { id: run, district, site, at, track, first, last, ready, box };
  });
  return { id, hands, offset, arrive: t, cycle: 2*t + 18 };
}

// Minutes on a line are bounded by the loaded cart. Travel between blue map posts is
// a timed freight transfer. West Market has a working long rope instead.
export const lines = [
  plan('breakfast', 12, [
    ['kitchen', 'kitchen-line', 'kitchen', 48], ['east','station-road','east', 33], ['well', 'the-well', 'well'],
  ]),
  plan('bedding', 43, [
    ['hoist','west-market','scale', 38], ['rope','rope-street','shelf', 46], ['bed','coffin-row','door'],
  ]),
  plan('light', 75, [
    ['meter','hum-street','copper', 28], ['ward','white-wards','ward', 39], ['end','night-market','shelter'],
  ]),
  plan('materials', 134, [
    ['hot','foundry','stamp', 35], ['stores','sparrow-town','anvil', 79], ['landing','hanging-village','span'],
  ]),
  plan('wind', 30, [
    ['pattern','cloud-gardens','pattern', 82], ['gust','engine-row','sail', 76],
    ['patch','kite-roofs','stitch', 34], ['high','goodnight-bridge','bridge'],
  ]),
];
export const linesFor = (id: Goods) => lines.find(line => line.id === id)!;

/** The first load the player can still catch at the sorting stop. */
export function ships(line: Line, time: number): number {
  const t = cycle(line, time);
  return time - t + line.arrive + (t > line.hands[1].ready ? line.cycle : 0);
}

export function progress(line: Line, h: Hand, time: number) {
  const t = cycle(line, time), back = t >= line.arrive, sec = back ? 2 * line.arrive - t : t;
  const { track, first, last } = h;
  // While waiting for the other post, return the empty dockets and sort today's tags.
  // Work only on the first or last few paces of the same strip. Finish at the loading spot.
  let cursor = sec, reversed = back;
  if (sec < first || sec > last) {
    const start = sec < first;
    const rest = start ? line.cycle - 2 * line.arrive + 2 * first : 2 * (line.arrive - last);
    const elapsed = start ? (t + line.cycle - (2 * line.arrive - first)) % line.cycle : t - last;
    const angle = elapsed / rest * Math.PI * 2 * Math.max(1, Math.floor(rest / 18));
    const out = Math.min(rest / 9, 1) * (1 - Math.cos(angle));
    let end = track.length - 1;
    while (end > 1 && gap(track[end].at, track[end-1].at) < .001) end--;
    cursor = start ? track[0].second + out : track[end].second - out;
    reversed = start ? Math.sin(angle) < 0 : Math.sin(angle) > 0;
  }
  let i = 1;
  while (i < track.length - 1 && cursor > track[i].second) i++;
  const a = track[i-1], b = track[i], f = clamp((cursor - a.second)/(b.second - a.second));
  const at = mix(a.at, b.at, f), walk = f > 0 && f < 1 && gap(a.at, b.at) > .01;
  const yaw = Math.atan2(b.at.x - a.at.x, b.at.z - a.at.z) + (reversed ? Math.PI : 0);
  const amount = clamp(Math.min(sec - first, last - sec) / lift);
  return { at, walk, yaw, back, lift: amount, carrying: sec >= first && sec <= last };
}

/** A spare fall next to the two weighted ropes, avoiding their fixed loads. Only the bedding
 * moves between the terraces. Neither handler steps off the deck. */
export function crateOnRope(line: Line, time: number) {
  if (line.id !== 'bedding') return null;
  const t = cycle(line, time), back = t >= line.arrive, sec = back ? 2 * line.arrive - t : t;
  const [top, low] = line.hands, q = (sec - top.last) / (low.first - top.last);
  if (q < 0 || q > 1) return null;
  const [x, z] = on(5.54, 1.4), out = { x, y: 251.05, z }, down = { x, y: 181.05, z };
  const at = q < .08 ? mix({ ...point(sites.beam), y: 250.64 }, out, q / .08)
    : q > .92 ? mix(down, { ...point(sites.shelf), y: 180.74 }, (q - .92) / .08)
    : mix(out, down, (q - .08) / .84);
  return { at, back };
}
