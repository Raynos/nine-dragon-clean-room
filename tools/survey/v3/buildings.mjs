// The packed city keeps the measured pieces of each structure under g.
// A shell is an oriented block, not an apartment. The renderer paints
// bands across these blocks. Keep their ids, headroom, actual door cuts
// and walking graph evidence separate, including incomplete end bands.
import { basename, join, resolve } from 'node:path';
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { pinned } from '../v3.mjs';
import { cityFile, root } from './input.mjs';
import { mapFloors, reach } from './paths.mjs';
import { facades } from './building-fronts.mjs';

const round = v => Math.round(v * 1e5) / 1e5;
const key = (i, j, k) => (i * 1024 + j) * 1024 + k;
const index = v => Math.floor(v / 6);
const radius = 3;
const xyz = ([x, y, z]) => ({ x, y, z });
const unique = a => [...new Set(a)];
const number = (a, f) => a.reduce((n, q) => n + +!!f(q), 0);

export function levels(piece, b) {
  const bottom = b.y - b.hy, top = b.y + b.hy;
  // Read the same quarter-metre phase as pages/city/look.ts. When a
  // piece has no housing paint we have no evidence of a floor divide.
  const kind = b.paint?.as;
  const pitch = kind >= 64 && kind < 80 ? 3 : kind === 80 ? 3.2 : 0;
  const phase = pitch === 3 ? (kind - 64) / 4 : 0;
  const levels = [];
  for (let i = pitch ? Math.floor((bottom - phase + 1e-7) / pitch) : 0;; i++) {
    const start = pitch ? phase + i * pitch : bottom, end = pitch ? start + pitch : top;
    const low = round(Math.max(bottom, start)), high = round(Math.min(top, end));
    if (high > low) levels.push({ group: piece.g, piece: piece.id, index: i, low, high,
      kind: pitch ? high - low >= 2.16 ? 'storey' : 'trim' : 'unknown', pitch });
    if (end >= top - 1e-7) break;
  }
  return levels;
}

// Query each floor once against the same 6 m grid, followed by a test
// in the local axes of every nearby shell. A roof or a point on another
// level cannot stand in for a sill. Assign shared exterior floor only
// once, even in an alley with a house on each side.
export function access() {
  const cells = new Map(), totals = { atSides: 0, inShell: 0, atBoth: 0, neither: 0, otherLevel: 0 };
  const add = (b, levels) => {
    const angle = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0;
    const s = Math.sin(angle), c = Math.cos(angle);
    const dx = Math.abs(c) * b.hx + Math.abs(s) * b.hz + radius;
    const dz = Math.abs(c) * b.hz + Math.abs(s) * b.hx + radius;
    for (const level of levels) {
      if (level.kind === 'trim') continue;
      const q = { b, level, s, c };
      for (let x = index(b.x - dx); x <= index(b.x + dx); x++)
        for (let z = index(b.z - dz); z <= index(b.z + dz); z++)
          for (let y = index(level.low - 1); y <= index(level.high); y++) {
            const k = key(x, y, z);
            let bucket = cells.get(k);
            if (!bucket) cells.set(k, bucket = []);
            bucket.push(q);
          }
    }
  };
  const see = (point, node, twoWay) => {
    const [x, y, z] = point;
    let outside = false, inside = false, wrong = false;
    for (const { b, level, s, c } of cells.get(key(index(x), index(y), index(z))) ?? []) {
      const u = (x - b.x) * c - (z - b.z) * s, v = (x - b.x) * s + (z - b.z) * c;
      const a = Math.abs(u) - b.hx, d = Math.abs(v) - b.hz;
      // Leave corner-only points out of façade counts. A body centred
      // more than 30 cm inside the footprint has a separate category.
      const internal = a < -.3 && d < -.3;
      const side = a >= 0 && a <= radius && d <= -.3 ? u < 0 ? 3 : 1 :
        d >= 0 && d <= radius && a <= -.3 ? v < 0 ? 2 : 0 : -1;
      if (!internal && side < 0) continue;
      if (y < level.low - .48 || y + 1.67 > level.high + .16) { wrong = true; continue; }
      if (internal) inside = true; else outside = true;
      const field = internal ? 'within' : 'beside';
      const record = level[field] ??= { samples: 0, twoWay: 0 };
      record.samples++;
      if (!twoWay) continue;
      record.twoWay++;
      const away = internal ? Math.hypot(u, v) : Math.max(a, d);
      if (!record.example || away < record.example.away)
        record.example = { node, at: point, ...(internal ? {} : { side }), away: round(away) };
    }
    totals[inside ? outside ? 'atBoth' : 'inShell' : outside ? 'atSides' : wrong ? 'otherLevel' : 'neither']++;
  };
  return { add, see, totals };
}

function rows(dir, file, list) {
  const fd = openSync(join(dir, file + '.jsonl'), 'wx');
  try { for (const row of list) writeSync(fd, JSON.stringify(row) + '\n'); }
  finally { closeSync(fd); }
}

export async function measure(dir, city, start) {
  const { load, cards, groundOf, nav } = city;
  const [{ CARDS, settle, whose, spread, inside }, { solidsOf }, { isUnseen }, { ROOMS }, { cutRooms, overlap }] =
    await Promise.all(['src/zone/city/district.ts', 'src/page/pieces.ts', 'src/zone/city/bodies.ts',
      'src/zone/city/cuts-now.ts', 'src/zone/city/cut.ts'].map(load));
  settle(() => true);
  const masks = CARDS.flatMap(q => [...q.covers ?? [], ...q.gone ?? []].map(box => [q.id, box]));
  const packed = JSON.parse(gunzipSync(readFileSync(join(root, '.vite/films', basename(cityFile().file)))));
  const pieces = packed.city.pieces, groups = new Map(), fragments = [], storeys = [], grid = access();
  const shell = [];
  for (const [i, piece] of pieces.entries()) {
    const key = piece.g;
    if (key === undefined || key === null) throw new Error('Piece without group ' + piece.id);
    let group = groups.get(key);
    if (!group) groups.set(key, group = { id: key, pieces: [], shells: [], kinds: {}, levels: [], opened: [] });
    group.pieces.push(piece.id);
    group.kinds[piece.shape] = (group.kinds[piece.shape] ?? 0) + 1;
    if (piece.shape !== 'homes') continue;
    const solids = solidsOf(piece, i);
    if (solids.length !== 1 || solids[0].piece !== i) throw new Error('Unexpected residential piece ' + piece.id);
    const b = solids[0], area = spread(b);
    shell.push(b);
    const info = { piece: piece.id, group: key, at: piece.c, size: piece.size, turn: piece.yaw,
      paint: b.paint, hollow: isUnseen(b), coveredBy: unique(masks.filter(([, zone]) => inside(area, zone)).map(([id]) => id)) };
    const list = levels(piece, b);
    group.shells.push(piece.id);
    for (const level of list) {
      const mid = { x: b.x, y: (level.low + level.high) / 2, z: b.z };
      level.card = whose(mid, null)?.id ?? null;
      level.ground = groundOf(mid);
      if (level.kind === 'storey') group.levels.push(round(level.pitch * level.index +
        (level.pitch === 3 ? (b.paint.as - 64) / 4 : 0)));
      storeys.push(level);
    }
    info.bands = list.length;
    grid.add(b, list);
    fragments.push({ b, info, list, group });
  }
  const cuts = cutRooms(shell, ROOMS);
  const applied = new Set();
  for (const { b, info, list, group } of fragments) {
    info.doors = [];
    if (!b.room?.startsWith('cut ')) continue;
    for (const room of ROOMS) {
      if (b.room !== 'cut ' + room.group || !overlap(b, room.box) ||
        cuts.left.some(row => row.at === b && row.room === room.id)) continue;
      info.doors.push(room.id);
      group.opened.push(room.id);
      applied.add(room.id);
      for (const level of list) {
        const lo = room.box.y - room.box.hy, hi = room.box.y + room.box.hy;
        if (Math.min(hi, level.high) - Math.max(lo, level.low) > .02) (level.cuts ??= []).push(room.id);
      }
    }
  }
  console.log('Measured groups', groups.size, 'residential pieces', fragments.length, 'bands', storeys.length);
  const graph = mapFloors(nav);
  const marks = cards.flatMap(c => Object.values(c.spots).map(m => graph.snap(m.at)));
  const outward = reach(graph, marks);
  const back = reach({ points: graph.points, from: graph.to, outgoing: graph.incoming }, marks);
  let twoWay = 0;
  for (let i = 0; i < graph.points.length; i++) {
    const both = !!(outward[i] && back[i]);
    if (both) twoWay++;
    grid.see(graph.points[i], graph.ids[i], both);
  }
  for (const level of storeys) for (const sample of [level.beside, level.within]) {
    if (!sample?.example) continue;
    const p = xyz(sample.example.at), card = whose(p, null);
    sample.example.card = card?.id ?? null;
    sample.example.owner = card?.partOf ?? card?.id ?? null;
    sample.example.ground = groundOf(p);
  }
  const all = [...groups.values()], built = all.filter(q => q.shells.length);
  for (const g of all) {
    g.levels = unique(g.levels).sort((a, b) => a - b);
    g.opened = unique(g.opened);
    g.approach = []; g.inside = [];
  }
  for (const q of storeys) {
    const g = groups.get(q.group);
    if (q.beside?.twoWay) g.approach.push([q.piece, q.index, q.beside.example.node]);
    if (q.within?.twoWay) g.inside.push([q.piece, q.index, q.within.example.node]);
  }
  const faces = await facades(dir, city, pieces, groups, ROOMS);
  const summary = {
    faces,
    commit: start.commit, signature: start.signature, city: packed.city.city,
    pieces: pieces.length, groups: groups.size, residentialGroups: built.length,
    groupElevations: built.reduce((n, q) => n + q.levels.length, 0),
    groupsWithCut: number(built, q => q.opened.length), groupsWithApproach: number(built, q => q.approach.length),
    groupsWithInternalFloor: number(built, q => q.inside.length),
    shells: fragments.length, seenAsHollow: number(fragments, q => q.info.hollow),
    coveredByCard: number(fragments, q => q.info.coveredBy.length),
    shellsWithCut: number(fragments, q => q.info.doors.length),
    appliedCuts: applied.size, totalCuts: ROOMS.length, otherCuts: ROOMS.filter(q => !applied.has(q.id)).map(q => q.id),
    bands: storeys.length, storeys: number(storeys, q => q.kind === 'storey'),
    trim: number(storeys, q => q.kind === 'trim'), unknown: number(storeys, q => q.kind === 'unknown'),
    bandsWithApproach: number(storeys, q => q.beside?.twoWay),
    bandsWithInternalFloor: number(storeys, q => q.within?.twoWay),
    graph: graph.points.length, twoWay, uniqueFloorSamples: grid.totals,
  };
  if (Object.values(grid.totals).reduce((s, v) => s + v, 0) !== graph.points.length) throw new Error('Lost walking nodes');
  rows(dir, 'groups', all);
  rows(dir, 'shells', fragments.map(q => q.info));
  rows(dir, 'storeys', storeys);
  writeFileSync(join(dir, 'report.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ ...summary, otherCuts: summary.otherCuts.length, faces: { ...faces, cuts: undefined, columns: undefined } }));
}

async function main([target, revision = 'HEAD', ...extra]) {
  if (!target || extra.length) throw new Error('Use node tools/survey/v3/buildings.mjs <empty folder> [revision]');
  const out = resolve(target);
  if (out === root || out.startsWith(root + '/')) throw new Error('Keep the records outside the checkout');
  mkdirSync(out, { recursive: true });
  if (readdirSync(out).length) throw new Error('Use a fresh folder');
  await pinned(out, revision, async (source, start) => {
    const captured = await import(pathToFileURL(join(source.root, 'tools/survey/v3/buildings.mjs')).href);
    return source.withCity(out, city => captured.measure(out, city, start));
  });
}
if (import.meta.main) await main(process.argv.slice(2));
