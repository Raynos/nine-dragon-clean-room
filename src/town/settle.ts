// Who lives in a hand-built place: its layout says where somebody is and what they are at (spots.ts), and this says who it
// is and how their day goes. Whoever has a spot of their own leaves it twice a round, to buy something or to look at
// something, so the place is never the same two minutes long; who cooks, sells or leans on a rail stays. The same people
// every time. Worked out in a worker (settle-worker.ts).
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import type { Nav } from '../foes/nav';
import type { Job } from './jobs';
import { SOUNDS } from './life';
import type { StreetVoiceId } from './lines';
import type { Kind } from './looks';
import { turned, walk, type Resident, type Role, type Spot, type TownPlan, type Walk } from './plan';
import type { At, LifeSpot, LifeWay, PlaceLife, SpotDoing, SpotWho } from './spots';

const VOICE: Readonly<Record<Exclude<SpotWho, 'child'>, StreetVoiceId>> = { girl: 'shop', man: 'skewer', porter: 'porter', auntie: 'bun', granny: 'granny', 'old man': 'tiles' };
/** who it is where the place does not say, in turn: each group begins with those who have most to tell each other (lines.ts, TALK) */
const ANYBODY: readonly StreetVoiceId[] = ['granny', 'tiles', 'shop', 'porter', 'shop', 'skewer', 'bun'];
const COOKS: readonly StreetVoiceId[] = ['bun', 'skewer'], SELLERS: readonly StreetVoiceId[] = ['shop', 'bun', 'skewer'];
const JOB: Partial<Record<SpotDoing, Job>> = { cook: 'cook', sell: 'sell', watch: 'watch', drum: 'drum', lean: 'lean' };
/** these never leave: their work goes on, or there is no way for them to go */
const STAYS: ReadonlySet<SpotDoing> = new Set<SpotDoing>(['cook', 'sell', 'drum', 'lean']);
/** nobody lives at these: whoever comes by stops there for a while */
const VISITED: ReadonlySet<SpotDoing> = new Set<SpotDoing>(['buy', 'bow']);
/** how far a lion's ground is kept free, and how wide it dances */
export const HAND = 1.3;
const FREE = 4, DANCE = 5;
const RUNS: Record<'children' | 'thief and guard' | 'bicycles', { pace: number; apart: number; who: readonly { kind?: Kind; voice?: StreetVoiceId; carries?: Job }[] }> = {
  children: { pace: 3.1, apart: 0.75, who: [{ kind: 'child' }] },
  'thief and guard': { pace: 4.5, apart: 1.5, who: [{ kind: 'thief', carries: 'parcel' }, { kind: 'guard' }] },
  // (`apart` is nothing here: they are spread all along it)
  bicycles: { pace: 3.4, apart: 0, who: [{ voice: 'skewer', carries: 'ride' }, { voice: 'shop', carries: 'ride' }, { voice: 'tiles', carries: 'ride' }, { voice: 'porter', carries: 'ride' }] },
};

const vec = (p: At): Vec => ({ x: p[0], y: p[1], z: p[2] });
const away = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, (a.y - b.y) * 2, a.z - b.z);

export function settle(life: PlaceLife, nav: Nav): TownPlan {
  const rng = new Rng(`life ${life.place}`), residents: Resident[] = [], things: TownPlan['things'] = [];
  const lion = life.spots.find((s) => s.doing === 'lion'), heart = lion ? vec(lion.at) : null, free = heart ? [{ ...heart, r: FREE }] : [];
  // (who sits at a thing comes and goes past it)
  const round = (life.round ?? []).map(({ at, r }) => ({ ...vec(at), r })), rings = (a: Vec, b: Vec): { x: number; y: number; z: number; r: number }[] => [...free, ...round.filter((k) => away(k, a) > k.r && away(k, b) > k.r)];
  const live = (id: string, role: Role, voice: StreetVoiceId | null, stops: Resident['stops'], pace: number): Resident => {
    const r: Resident = { id, role, voice, seed: 1 + Math.floor(rng.next() * 1e6), pace, stops, walks: [] };
    residents.push(r);
    return r;
  };
  const spotOf = (s: LifeSpot): Spot => ({
    ...vec(s.at), face: s.facing, ...(s.doing === 'sit' && s.seat && { seat: s.seat }), dry: !!s.dry,
    kind: s.doing === 'sit' ? 'sit' : s.doing === 'buy' ? 'customer' : s.doing === 'cook' || s.doing === 'sell' ? 'vendor' : 'stand',
    ...(s.greets && { greets: true }), ...(s.doing === 'bow' && { act: { name: 'nod' as const, every: 7 } }), ...(JOB[s.doing] && { job: JOB[s.doing] }),
  });

  // ---- who has a spot of their own
  const turns = new Map<string, number>(), visits = life.spots.filter((s) => VISITED.has(s.doing)).map(spotOf), homes: Resident[] = [];
  let groups = 0;
  for (const s of life.spots) {
    const ahead = { x: s.at[0] + Math.sin(s.facing) * 0.6, y: s.at[1], z: s.at[2] + Math.cos(s.facing) * 0.6 };
    if (s.doing === 'drum') things.push({ kind: 'drum', ...ahead, face: s.facing, seed: 0 });
    if (s.on === 'stool') things.push({ kind: 'stool', x: s.at[0], y: s.at[1], z: s.at[2], face: s.facing, seed: rng.next() });
    if (s.doing === 'lion' || (VISITED.has(s.doing) && !s.always)) continue;
    const g = s.group ?? s.id, i = turns.get(g) ?? groups++ * 2, from = s.doing === 'cook' ? COOKS : s.doing === 'sell' ? SELLERS : ANYBODY;
    turns.set(g, i + 1);
    const voice = s.who === 'child' ? null : s.who ? VOICE[s.who] : s.doing === 'drum' ? 'porter' : from[i % from.length];
    const r = live(s.id, s.doing === 'cook' || s.doing === 'sell' ? 'vendor' : s.doing === 'lean' ? 'watcher' : s.doing === 'sit' ? 'sitter' : s.doing === 'watch' || s.doing === 'drum' ? 'doer' : 'stroller', voice, [{ spot: spotOf(s), secs: Infinity }], 1.15 * rng.range(0.9, 1.12));
    if (s.who === 'child') r.kind = 'child';
    if (s.routine) {
      // The pair share a long stop at home and leave at different times.
      // A round is only valid if the walk back is possible too.
      const stops = [r.stops[0], ...s.routine.errands.map(v=>({
        spot:spotOf({...v,id:s.id,dry:true}),secs:v.secs,
      }))];
      const walks:Walk[]=[];
      let awayTime=0;
      for(let i=0;i<stops.length;i++){
        const a=stops[i].spot,b=stops[(i+1)%stops.length].spot;
        const leg=walk(nav,a,b,[],rings(a,b),true);
        if(!leg)break;
        walks.push(leg);
        awayTime+=leg.length/r.pace+(i?stops[i].secs:0);
      }
      if(walks.length===stops.length){
        r.stops=stops;r.walks=walks;r.from=s.routine.offset;
        r.stops[0].secs=Math.max(60,180-awayTime);
        continue;
      }
    }
    if (!s.always && !STAYS.has(s.doing)) homes.push(r);
  }
  // ---- and where they go from it: two places, always one of those that fewest others go to (crowd.ts: who finds somebody
  // there walks on)
  const goes = new Map(rng.shuffle([...visits]).map((v) => [v, 0]));
  for (const r of homes) {
    const home = r.stops[0].spot, stops = [home], walks: Walk[] = [];
    let back: Walk | null = null;
    // (a place is only good if there is a way home from it as well)
    for (const no = new Set<Spot>([home]); stops.length < 3;) {
      const last = stops[stops.length - 1], [next] = [...goes.keys()].filter((v) => !no.has(v) && away(v, last) > 5 && away(v, home) < 46).sort((a, b) => goes.get(a)! - goes.get(b)!);
      if (!next) break;
      no.add(next);
      const way = walk(nav, last, next, [], rings(last, next), true), homeward = way && walk(nav, next, home, [], rings(next, home), true);
      if (way && homeward) { stops.push(next); walks.push(way); back = homeward; goes.set(next, goes.get(next)! + 1); }
    }
    if (!back) continue;
    r.stops = stops.map((spot, i) => ({ spot, secs: i ? rng.range(12, 30) : rng.range(150, 300) }));
    r.walks = [...walks, back];
  }

  // ---- who flies a kite
  for (const k of life.kites ?? []) {
    const [x, y, z] = k.hand, face = Math.atan2(k.up[0] - x, k.up[2] - z), voice = k.who === 'child' ? null : VOICE[k.who ?? 'old man'];
    const r = live(`${k.id}-flyer`, 'doer', voice, [{ spot: { x: x - Math.sin(face) * 0.4, y: y - HAND, z: z - Math.cos(face) * 0.4, face, kind: 'stand', dry: false, job: 'kite', see: vec(k.up) }, secs: Infinity }], 1.15);
    if (k.who === 'child') r.kind = 'child';
  }

  // ---- who is on the way
  const sights = [...new Set(life.spots.map((s) => s.group).filter((g) => g))].map((g) => { const of = life.spots.filter((s) => s.group === g), n = of.length; return { x: of.reduce((a, s) => a + s.at[0], 0) / n, y: of[0].at[1], z: of.reduce((a, s) => a + s.at[2], 0) / n }; });
  for (const w of life.ways) {
    if (w.who === 'children' || w.who === 'thief and guard' || w.who === 'bicycles') {
      const { pace, apart, who } = RUNS[w.who], bikes = w.who === 'bicycles', line = lineOf(w, 0, bikes ? 14 : 3), on = pause(line, 0, sights);
      for (let i = 0; i < w.people; i++) Object.assign(live(`${w.id}-${i}`, 'runner', null, [{ spot: on, secs: 0 }], pace), { walks: [line], from: bikes ? ((i + rng.range(0.1, 0.6)) / w.people) * (line.length / pace) : 1000 - i * apart, ...who[i % who.length] });
      continue;
    }
    // they keep to the right, so that those who meet pass each other; every other stroller goes round the other way
    const right = lineOf(w, 0.35), other = turned(lineOf(w, -0.35));
    for (let i = 0; i < w.people; i++) {
      const porter = w.who === 'porters', l = porter || i % 2 === 0 ? right : other, id = `${w.id}-${i}`;
      let walks: Walk[], stops: Resident['stops'];
      if (w.loop) {
        const n = porter ? 1 : 3, from = rng.next() / n, cut = Array.from({ length: n }, (_, k) => (from + k / n) * l.length);
        walks = cut.map((s, k) => part(l, s, k + 1 < n ? cut[k + 1] : cut[0] + l.length));
        stops = walks.map((k) => ({ spot: pause(k, 0, sights), secs: porter ? 0 : rng.range(8, 25) }));
      } else {
        walks = [right, other];
        stops = walks.map((k) => ({ spot: pause(k, 0, []), secs: rng.range(5, 11) }));
      }
      const r = live(id, porter ? 'porter' : 'stroller', porter ? 'porter' : ANYBODY[(i * 2 + 2) % ANYBODY.length], stops, (porter ? 1.5 : 1.15) * rng.range(0.94, 1.08)), day = stops.reduce((a, s, k) => a + s.secs + walks[k].length / r.pace, 0);
      Object.assign(r, { walks, from: ((i + rng.range(0.2, 0.8)) / w.people) * day, ...(porter && { carries: 'carry' as const }) });
    }
  }

  const bows = life.spots.find((s) => s.doing === 'bow');
  return {
    district: life.place, kites: life.kites, birds: life.birds, lanes: life.lanes, stalls: [], residents, things, heart, also: [], lion: heart && { ...heart, wide: DANCE },
    sounds: [...(life.spots.some((s) => s.doing === 'drum') && heart ? [{ at: heart, sound: SOUNDS.drum }] : []), ...(bows ? [{ at: vec(bows.at), sound: SOUNDS.bell }] : [])],
  };
}

/** the point a walk begins at, looking at the nearest thing that goes on, if it is near enough to look at */
function pause(w: Walk, k: number, sights: readonly Vec[]): Spot {
  const i = k * 4, [x, y, z] = w.pts.slice(i, i + 3), at = { x, y, z }, j = i + 4;
  const see = sights.filter((s) => away(s, at) < 16 && away(s, at) > 1.5).sort((a, b) => away(a, at) - away(b, at))[0] ?? { x: w.pts[j], y, z: w.pts[j + 2] };
  return { ...at, face: Math.atan2(see.x - x, see.z - z), kind: 'stand', dry: false };
}
/** a way's whole line, a point about every metre, its corners rounded (`round` times over), so far to the right of the middle (m) */
export function lineOf(w: LifeWay, right: number, round = 3): Walk {
  const ends = w.loop ? [...w.points, w.points[0]] : w.points;
  let pts: Vec[] = [vec(ends[0])];
  for (let i = 1; i < ends.length; i++) {
    const a = ends[i - 1], b = ends[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2])));
    for (let k = 1; k <= n; k++) pts.push({ x: a[0] + ((b[0] - a[0]) * k) / n, y: a[1] + ((b[1] - a[1]) * k) / n, z: a[2] + ((b[2] - a[2]) * k) / n });
  }
  const last = pts.length - 1, at = (i: number): Vec => pts[w.loop ? (i + last) % last : Math.min(last, Math.max(0, i))];
  const ease = (f: (p: Vec, a: Vec, b: Vec, i: number) => Vec): void => { pts = pts.map((p, i) => f(p, at(i - 1), at(i + 1), i)); if (w.loop) pts[last] = { ...pts[0] }; };
  for (let turn = 0; turn < round; turn++) ease((p, a, b, i) => (!w.loop && (i === 0 || i === last) ? p : { x: (a.x + 2 * p.x + b.x) / 4, y: p.y, z: (a.z + 2 * p.z + b.z) / 4 }));
  // (the two ways along a line that is no loop meet at its ends)
  if (right) ease((p, a, b, i) => { if (!w.loop && (i === 0 || i === last)) return p; const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return { x: p.x - (z / l) * right, y: p.y, z: p.z + (x / l) * right }; });
  return measured(pts);
}
function measured(pts: readonly Vec[]): Walk {
  const out = new Float32Array(pts.length * 4);
  let s = 0;
  pts.forEach((p, i) => { const q = pts[Math.max(0, i - 1)]; s += Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); out.set([p.x, p.y, p.z, s], i * 4); });
  return { pts: out, length: s };
}
/** from `a` to `b` m along a loop; `b` may be past its end */
function part(w: Walk, a: number, b: number): Walk {
  const n = w.pts.length / 4, pts: Vec[] = [], on = (s: number): Vec => {
    const m = s % w.length;
    let i = 0;
    while (i + 2 < n && w.pts[(i + 1) * 4 + 3] <= m) i++;
    const p = i * 4, q = p + 4, k = (m - w.pts[p + 3]) / (w.pts[q + 3] - w.pts[p + 3] || 1);
    return { x: w.pts[p] + (w.pts[q] - w.pts[p]) * k, y: w.pts[p + 1] + (w.pts[q + 1] - w.pts[p + 1]) * k, z: w.pts[p + 2] + (w.pts[q + 2] - w.pts[p + 2]) * k };
  }, steps = Math.max(1, Math.round(b - a));
  for (let i = 0; i <= steps; i++) pts.push(on(a + ((b - a) * i) / steps));
  return measured(pts);
}
