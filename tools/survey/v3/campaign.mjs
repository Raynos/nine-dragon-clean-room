// The first six missions share the original survey's stops. The rest transform the same
// local marks through the same Doorways as src/one/stories/city. Arrow destinations are
// retained separately: several are intentionally high or point back at a re-entry door.
import { join } from 'node:path';
import { stations } from '../missions.mjs';
import { json } from './input.mjs';
import { xyz, vec, indexOf } from './space.mjs';
import { bit } from './volume.mjs';
import { markLine } from './scene.mjs';

const stories = [
  'one-hand', 'the-rent', 'the-door', 'the-show', 'nine-oclock', 'one-more-cut',
  'six-hundred-and-eleven', 'the-burying', 'goodnight', 'the-gate', 'the-count', 'the-first-station',
  'nobody-believes-a-screen', 'left-arm', 'supper', 'their-windows', 'the-cut', 'quiet', 'the-last-day', 'both-hands',
];

const position = (q) => Array.isArray(q) ? q : q.at ?? q;
const stop = (name, q, move = 'walk') => {
  const a = position(q), at = Array.isArray(a) ? a.slice(0, 3) : xyz(a);
  if (at.length !== 3 || !at.every(Number.isFinite)) throw new Error('Missing stage mark ' + name);
  return { name, at, move, cell: indexOf(...at) };
};
export function framed(name, door, marks, keys, move = 'handoff') {
  return keys.split(' ').map((key, i) => {
    const p = position(marks[key]);
    return stop(name + '/' + key, door ? door.to(p.x, p.y, p.z) : p, i ? 'walk' : move);
  });
}

export async function chapters({ root, load, cards }) {
  const routes = [];
  for (const [i, file] of stories.entries()) {
    const id = 'm' + (i + 1), script = 'src/one/stories/city/' + file + '.ts';
    const quest = json(join(root, 'story/quests', id + '.json')), { story } = await load(script);
    if (story.quest !== id || quest.id !== id) throw new Error('Wrong quest ' + script);
    routes.push({ mission: i + 1, name: quest.name, script, start: quest.place, steps: quest.steps.map((s) => ({
      id: s.id, verb: s.goal.do, target: s.goal.at ?? s.goal.to ?? s.goal.what, only: s.only,
    })), arrows: story.places ?? {}, stops: [] });
  }
  const keep = (mission, ...marks) => routes[mission - 1].stops.push(...marks);
  const goal = (mission, name, move) => stop(name, routes[mission - 1].arrows[name], move);
  const room = (m, file = 'where') => load('src/one/m' + m + '/' + file + '.ts');
  const first = await stations(load, cards);
  for (const { mission, stops, flies } of first) {
    const path = routes[mission - 1].stops;
    for (const [j, p] of stops.entries()) {
      const s = stop(p.name, p, !j ? 'handoff' : flies.includes(j - 1) ? 'transfer' : 'walk');
      if (!j && path.at(-1)?.at.join() === s.at.join()) continue;
      keep(mission, s);
    }
  }
  const a = await room(7), { DEEP_MARKS } = await room(7, 'inside'), { STOPS } = await room(7, 'lift');
  keep(7, ...framed('heap', a.HEAP, a.HEAP_MARKS, 'start foot talk slab mouth'),
    ...framed('under', a.DEEP, DEEP_MARKS, 'start sill'), ...framed('line', a.LINE, a.LINE_MARKS, 'start before fei'),
    ...STOPS.map((up, j) => framed('lift ' + j, a.carAt(up), a.LIFT_MARKS, 'roof', j ? 'ride' : 'handoff')[0]),
    stop('changing room', a.CHANGING.at, 'handoff'),
    ...a.ROOFS.map((p, j) => stop('glide ' + (j + 1), p, 'glide')), stop('hut', a.HUT_FRONT, 'glide'),
    ...framed('door', a.FRAMED, a.FRAMED_MARKS, 'evening kang-door table'));
  const b = await room(8);
  keep(8, stop('gathering', b.GATHERS), ...framed('ledge', b.LEG, b.LEG_MARKS, 'start'),
    stop('beside', b.BESIDE), ...framed('noon', b.NOON, b.NOON_MARKS, 'start seat'),
    ...framed('hats', null, b.HATS, 'hats hats-foot hats-stair hats-stair-out hats-exit'),
    ...framed('roofs', b.ROOFS_AT, (await room(8, 'roofs')).MARKS, 'start hatch'),
    stop('gate', b.GATE, 'handoff'), stop('back', b.BACK), stop('after', b.AFTER));
  const c = await room(9), last = await room(9, 'last');
  keep(9, stop('burial stair', c.BURIAL_AT), ...framed('rock', c.ROCK_AT, (await room(9, 'ride')).ROCK_MARKS, 'start', 'ride'),
    ...framed('gate', c.GATE_AT, last.GATE_MARKS, 'start house steel'),
    ...framed('room', c.ROOM_AT, (await room(9, 'room')).ROOM_MARKS, 'start floor table'),
    ...framed('rail', c.RAIL_AT, last.RAIL_MARKS, 'rail'), ...framed('back', c.GATE_AT, last.GATE_MARKS, 'again'));
  const d = await room(10), street = await room(10, 'street');
  keep(10, stop('begins', street.BEGINS), stop('street door', street.DOOR),
    ...framed('bench', d.LO_ROOM, (await room(10, 'room')).MARKS, 'start door bench fight lo after'),
    ...framed('yard', d.GATE_YARD, (await room(10, 'gate')).MARKS, 'start roller before fight pump lip under inside'));
  const e = await room(11);
  keep(11, stop('foundry', e.GATE), ...framed('road', e.ROAD, e.ROAD_MARKS, 'start queue rim hatch'),
    ...framed('drains', e.DRAINS, e.DRAINS_MARKS, 'start head foot stair'), stop('knock', e.KNOCK, 'handoff'));
  keep(12, goal(12, 'back-door'), goal(12, 'high-water-gate'), ...framed('hall', null,
    (await room(12, 'hall')).MARKS, 'doors phone talk bunks ladder board asks cable'));
  const g = await room(13), studio = await room(13, 'studio');
  keep(13, stop('steps', g.STEPS), ...framed('fall', g.FALL, g.FALL_MARKS, 'start through', 'fall'),
    ...framed('rock', g.CLIMB, g.CLIMB_MARKS, 'foot'),
    ...framed('rock', g.CLIMB, g.CLIMB_MARKS, 'lip', 'climb'), ...framed('pit', g.YARD, g.YARD_MARKS, 'yard'),
    ...framed('relay', g.SHOW_AT, (await room(13, 'bridge')).SHOW_MARKS, 'start relay beam'),
    ...framed('studio', g.STUDIO_AT, studio.STUDIO_MARKS, 'start room chair window'),
    ...g.LANDS.map((p, j) => stop('landing ' + (j + 1), p, 'glide')),
    ...framed('frame', a.FRAMED, g.FRAME_MARKS, 'door'), ...framed('valves', g.VALVE_AT, studio.VALVE_MARKS, 'start out'));
  const h = await room(14);
  keep(14, ...framed('ring', null, (await room(14, 'ring')).MARKS, 'start dark breaker bench watch out'),
    ...framed('ward', h.WARD_AT, (await room(14, 'night')).MARKS, 'start'),
    ...framed('bend', null, (await room(14, 'long')).MARKS, 'start'), goal(14, 'lin-stool', 'handoff'),
    ...framed('white', h.WHITE_AT, (await room(14, 'white')).MARKS, 'start light after'), goal(14, 'ward-beds', 'handoff'));
  const i = await room(15), palace = await room(15, 'palace');
  keep(15, ...framed('square', i.SQUARE_AT, (await room(15, 'square')).SQUARE_MARKS, 'start'),
    ...framed('path', i.PATH_AT, (await room(15, 'path')).PATH_MARKS, 'start fight end'),
    ...framed('rope', i.ANCHOR_AT, (await room(15, 'under')).ANCHOR_MARKS, 'lip', 'climb'),
    ...framed('palace', i.PALACE_AT, palace.PALACE_MARKS, 'start seat fight kitchen'),
    ...framed('ledge', i.LEDGE_AT, palace.LEDGE_MARKS, 'start'), ...framed('rail', i.RAIL_AT, palace.RAIL_MARKS, 'start'));
  const j = await room(16, 'ridge'), ledge = await room(16, 'ledge'), sand = await room(16, 'sand');
  keep(16, stop('lift', j.LIFT), ...framed('ledge', ledge.DOOR, ledge.MARKS, 'start before out'),
    ...framed('sand', sand.SAND, sand.MARKS, 'start plates wheel'), ...framed('ridge', null, j.MARKS, 'start ridge end beside'),
    stop('beside her', j.HIS));
  const k = await room(17);
  keep(17, stop('span', k.FOOT), ...framed('ledge', k.LEDGE_AT, (await room(17, 'ledge')).LEDGE_MARKS, 'start window'),
    ...framed('dance', k.CITY, (await room(17, 'ballroom')).HALL_MARKS, 'start dressed front asks chair out'),
    ...framed('cells', k.CELLS_AT, (await room(17, 'cells')).CELL_MARKS, 'start doors long in'),
    ...framed('garden', k.CITY, (await room(17, 'garden')).GARDEN_MARKS, 'start table ho landing bridge over pool lawn'),
    goal(17, 'new-tower-lift', 'handoff'));
  const l = await room(18, 'city'), ring = await room(18), n = await room(20);
  const { ROOF } = await load('src/one/roof/roof.ts');
  const roof = { start: { x: -7.6, y: .02, z: 4 }, stairhead: { x: ROOF.stair.x1 + .3, y: .02, z: ROOF.stair.z0 + .5 },
    middle: { x: 0, y: .02, z: 0 }, lever: { x: ROOF.lever.x - 1.05, y: .02, z: ROOF.lever.z }, ...(await room(20, 'up')).TOP_MARKS };
  keep(18, ...framed('gate', l.GATE_AT, l.GATE_MARKS, 'start out door'),
    ...['well', 'thirty-one', 'forty'].map((key, q) => {
      const p = ring.on(ring.doorAt(ring.DOOR.sixth), ring.RING.mid, .02);
      return stop('sixth landing door ' + key, xyz(l.AT[key]).map((v, i) => v + p[i]), q ? 'climb' : 'handoff');
    }),
    ...framed('roof', n.TOP, roof, 'start stairhead'), goal(18, 'red-door-frame', 'handoff'));
  const m = await room(19, 'room'), main = await room(19, 'main19'), stage = await room(19, 'stage19');
  keep(19, goal(19, 'fong-market-seat'), goal(19, 'fong-valve-hall'),
    ...framed('valves', m.VALVES_AT, (await room(19, 'hall')).HALL_MARKS, 'start water dark last'),
    ...framed('gate', m.VALVES_AT, (await room(19, 'gate19')).GATE_MARKS, 'start door'),
    ...framed('main', main.MAIN_AT, main.MAIN_MARKS, 'start l0 l1 l2 l3 l4 l5'),
    ...framed('stage', stage.STAGE_AT, stage.STAGE_MARKS, 'start stage tao'),
    ...framed('plan', a.FRAMED, (await room(19, 'plan')).PLAN_MARKS, 'start gift'),
    ...framed('street', n.LAST, n.LAST_MARKS, 'start'));
  const eve = await room(20, 'evening');
  keep(20, ...framed('last', n.LAST, n.LAST_MARKS, 'start door end'),
    ...framed('stairs', n.STAIRS, (await room(20, 'stairs')).STAIR_MARKS, 'start window landing landing-end window2 top door'),
    ...framed('roof', n.TOP, roof, 'start stairhead middle lamp inside begins hers lever'),
    ...framed('evening', eve.EVE, eve.DOOR_MARKS, 'start mat'));
  return routes;
}

/** Reuse search buffers between legs. Lift and flight strokes are never fed into the
 * walking graph. The heuristic is a lower bound on the 3D length of any path. */
export function navigator(graph, Heap) {
  const { points, from, outgoing } = graph;
  const previous = new Int32Array(points.length), cost = new Float64Array(points.length), stamp = new Uint32Array(points.length);
  const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  let epoch = 0;
  return (a, b) => {
    if (a < 0 || b < 0 || !points[a] || !points[b]) return null;
    epoch++;
    const heap = new Heap(), goal = points[b];
    cost[a] = 0; stamp[a] = epoch; previous[a] = -1;
    heap.push(gap(points[a], goal), a);
    while (heap.size) {
      const i = heap.pop();
      if (cost[i] + gap(points[i], goal) < heap.poppedCost - 1e-6) continue;
      if (i === b) {
        const path = [];
        for (let n = i; n >= 0; n = previous[n]) path.push(points[n]);
        return { metres: cost[i], path: path.reverse() };
      }
      for (let k = from[i]; k < from[i + 1]; k++) {
        const j = outgoing[k], next = cost[i] + gap(points[i], points[j]);
        if (stamp[j] === epoch && cost[j] <= next + 1e-8) continue;
        cost[j] = next; stamp[j] = epoch; previous[j] = i;
        heap.push(next + gap(points[j], goal), j);
      }
    }
    return null;
  };
}

export function measureRoutes(routes, graph, world, M, Heap) {
  const walk = navigator(graph, Heap);
  const totals = { chapters: routes.length, stops: 0, walks: 0, returns: 0, manual: 0, handoffs: 0, movements: 0, outside: [] };
  for (const r of routes) {
    r.legs = [];
    if (r.stops.length < 2) throw new Error('Incomplete mission ' + r.mission);
    for (const [j, b] of r.stops.entries()) {
      totals.stops++;
      if (b.cell < 0) totals.outside.push([r.mission, b.name, b.at]);
      world.mark(b.at, bit.portal | bit.changes);
      if (!j) continue;
      const a = r.stops[j - 1];
      const leg = { from: j - 1, to: j, move: b.move, review: 'open' };
      if (b.move === 'walk') {
        const start = graph.snap(vec(a.at)), end = graph.snap(vec(b.at));
        const step = walk(start, end);
        if (step) {
          const back = walk(end, start);
          for (const p of step.path) world.mark(p, bit.walk);
          for (const p of back?.path ?? []) world.mark(p, bit.walk);
          Object.assign(leg, step, { secondsAtSpeed: { walk: step.metres / M.walkSpeed, run: step.metres / M.runSpeed }, back });
          totals.walks++; if (back) totals.returns++;
        } else {
          leg.issue = start < 0 || end < 0 ? 'missing floor near stop' : 'no directed path';
          totals.manual++;
        }
      } else if (b.move === 'handoff') {
        leg.issue = 'inspect both mission spaces'; totals.handoffs++;
      } else {
        leg.issue = 'corridor estimate, capture the action';
        markLine(world, a.at, b.at, bit.travel | bit.changes);
        totals.movements++;
      }
      r.legs.push(leg);
    }
  }
  return totals;
}
