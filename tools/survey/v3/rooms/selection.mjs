// Select compatible rooms, not a count of overlapping variants of a doorway.
// Every name survives a different selection order, including the reserves.
import { blocks } from './walls.mjs';
import { bypass } from './deck.mjs';
import { demand } from './existing.mjs';

const role = ['route', 'fight', 'home', 'trade', 'secret'];
const radians = Math.PI / 180;
const round = (value, s = 1000) => Math.round(value * s) / s;
const address = (q) => q.foot.map((v) => Math.round(v * 100 + 25000).toString(36)).join('-');
export const idOf = (q) => q.owner + '-' + address(q) + '-' +
  Math.round((q.a / radians + 720) % 360 * 10).toString(36);
const possible = (q, purpose) => purpose === 'route' ? !!q.exit : purpose === 'fight' ? q.profile.kind === 'hall' : true;
const grade = (q, purpose) => {
  const wanted = { home: 'house', trade: 'shop', secret: 'shop', fight: 'hall', route: 'link' }[purpose];
  const attachment = { through: 5, cut: 4, left: 3, right: 3, back: 3, court: 1, rim: 1 }[q.kind] ?? 0;
  return (q.profile.kind === wanted ? 10 : 0) + attachment + (q.part ? 4 : 0) - (q.pad ? 1 : 0);
};

export function record(q, purpose) {
  const { wide, deep, high, hole } = q.profile;
  const turn = round((q.a / radians + 540) % 360 - 180, 1e5);
  return { id: idOf(q), owner: q.owner, area: q.part ?? q.owner, purpose,
    foot: q.foot.map((v) => round(v, 1e5)), turn, wide, deep: round(deep, 1e5), high, hole,
    construction: q.kind, ...(q.exit && purpose === 'route' && { rear: true }) };
}

const clearance = (q) => [q.room, q.approach, q.back].filter(Boolean)
  .map((b) => ({ ...b, hx: b.hx + .14, hy: b.hy + .14, hz: b.hz + .14 }));
const group = (q) => q.part ?? q.owner;

// Reserve all the footprints and the approach in both directions. Multiple cuts
// on one block must enter and leave together on the same streaming schedule.
export function selection({ overlap, cutRooms, graph }) {
  const occupied = blocks(), hosted = new Map(), gone = new Set(), rows = [];
  const report = {};
  function take(q, purpose, reserve = false) {
    const reject = (k) => { report[k] = (report[k] ?? 0) + 1; return false; };
    const empty = clearance(q);
    for (const b of empty) if (occupied.any(b, (p) => overlap(b, p))) return reject('touch');
    if (q.pad?.length && !bypass(graph, q.pad, gone, q.room)) return reject('path');
    const data = record(q, purpose), cut = { id: data.id, group: data.area, box: q.room };
    for (const solid of q.affected) {
      const old = hosted.get(solid);
      if (old && group(q) !== old[0].group) return reject('schedule');
      if (cutRooms([{ ...solid }], [...(old ?? []), cut]).left.length) return reject('slice');
    }
    for (const b of empty) occupied.put(b, data.id);
    for (const solid of q.affected) {
      if (!hosted.has(solid)) hosted.set(solid, []);
      hosted.get(solid).push(cut);
    }
    for (const i of q.pad ?? []) gone.add(i);
    rows.push({ data, q, reserve });
    return true;
  }
  return { take, rows, report, gone };
}

export function choose(sites, city, existing, graph) {
  const goals = demand(city.banks), chosen = selection({ ...existing, graph });
  const states = {};
  for (const [id, need] of Object.entries(goals)) {
    const pool = sites.filter((q) => q.owner === id);
    const candidates = Object.fromEntries(role.map((r) => [r, pool.filter((q) => possible(q, r)).sort((a, b) =>
      grade(b, r) - grade(a, r) || a.support - b.support || idOf(a).localeCompare(idOf(b)))]));
    states[id] = { need, candidates, pool, remaining: Object.fromEntries(role.map((r) => [r, need[r]])),
      used: new Set(), support: new Map(), reserve: 0 };
  }
  const order = Object.keys(goals).sort((a, b) => states[a].pool.length / goals[a].rooms - states[b].pool.length / goals[b].rooms);
  // Use supports across the district before placing more doors in the same wall.
  for (const spare of [false, true]) for (const r of role) for (const tier of [1, 2, Infinity]) for (const owner of order) {
    const state = states[owner], { candidates, remaining, used, support, need } = state;
    for (const q of candidates[r]) {
      if (spare ? state.reserve >= need.rooms / 4 : !remaining[r]) break;
      const hosted = support.get(q.support) ?? 0;
      if (hosted >= tier || used.has(q)) continue;
      if (!chosen.take(q, r, spare)) { used.add(q); continue; }
      used.add(q);
      support.set(q.support, hosted + 1);
      if (spare) state.reserve++; else remaining[r]--;
    }
  }
  const byOwner = {};
  for (const [id, s] of Object.entries(states)) {
    const missing = Object.values(s.remaining).reduce((a, b) => a + b, 0);
    byOwner[id] = { target: s.need.rooms, variants: s.pool.length, selected: s.need.rooms - missing,
      missing, roles: s.remaining, reserve: s.reserve, supports: s.support.size };
  }
  return { rows: chosen.rows, byOwner, conflicts: chosen.report, padPoints: chosen.gone.size };
}
