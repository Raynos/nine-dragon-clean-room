// node v2/tools/physics-journey-report.mjs <physics-journey output directory>
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const dir = process.argv[2];
if (!dir) throw Error('Expected the journey output directory');
const tickFile = join(dir, 'ticks.jsonl');
const ticks = readFileSync(tickFile, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
const trailFile = join(dir, 'trail.json');
const trail = existsSync(trailFile) ? JSON.parse(readFileSync(trailFile, 'utf8')) : null;
const labels = ['bodyWorld', 'bodyPlatform', 'bodyFoe', 'cameraWorld', 'cameraPlatform', 'cameraCutaway', 'cameraBench', 'slowInput'];
const counts = Object.fromEntries(labels.map(label => [label, {
  frames: 0, filmFrames: 0, aboardFrames: 0, seconds: 0, wallSeconds: 0, longerThanPointTwo: 0, run: null, largest: [],
}]));
let frames = 0, rides = 0, shots = 0, gaps = 0, worstGap = 0, stage = 0, end = 0, wallEnd = 0;
let last = null, slow = false;
let ground = null, descent = null, footMetres = 0, afterEndingMetres = 0;
const drops = [], ending = ticks.find(tick => tick.over)?.played ?? Infinity;
const round = n => +n.toFixed(3);

function endContact(label, now, wall) {
  const item = counts[label], run = item.run;
  if (!run) return;
  const seconds = round(now - run.time), wallSeconds = round((wall - run.wall) / 1000);
  item.seconds += seconds; item.wallSeconds += wallSeconds;
  if (wallSeconds < .2) { item.run = null; return; }
  item.longerThanPointTwo++;
  item.largest.push({ ...run, seconds, wallSeconds });
  item.largest.sort((a, b) => b.wallSeconds - a.wallSeconds);
  item.largest.length = Math.min(10, item.largest.length);
  item.run = null;
}

const rows = createInterface({ input: createReadStream(join(dir, 'frames.jsonl')), crlfDelay: Infinity });
for await (const line of rows) {
  let row;
  try { row = JSON.parse(line); } catch (error) { if (!trail) break; throw error; }
  const [time, wall, gap, x, y, z, ex, ey, ez, body, fixed, vehicle, film, aboard, grounded, paused, , box, moving, , mode,
    hitStop, action, appliedStick] = row;
  const dt = last ? time - last.time : 0;
  const moved = dt > 0 ? Math.hypot(x - last.x, y - last.y, z - last.z) : 0;
  slow = !!moving && (dt > 0 ? moved < .18 * dt : slow);
  if (!film && !aboard && !paused && grounded && last?.onFoot && moved < 27 * dt + .3) {
    footMetres += moved;
    if (time >= ending) afterEndingMetres += moved;
  }
  last = { time, x, y, z, onFoot: !film && !aboard && !paused && !!grounded };
  frames++; rides += aboard; shots += film; end = time; wallEnd = wall;
  worstGap = Math.max(worstGap, gap);
  if (gap > 200) gaps++;
  while (stage + 1 < ticks.length && ticks[stage + 1].played < time) stage++;
  const status = ticks[stage];
  if (film || aboard || paused || box) { ground = descent = null; }
  else if (grounded) {
    if (descent && descent.height - descent.low >= 2.5) drops.push({ ...descent, landed: time, metres: round(descent.height - descent.low) });
    ground = { time, x, y, z }; descent = null;
  } else if (ground) {
    descent ??= { time: ground.time, height: ground.y, from: [ground.x, ground.y, ground.z], low: y, moves: [], step: status?.key };
    descent.low = Math.min(descent.low, y);
    if (!descent.moves.includes(mode)) descent.moves.push(mode);
  }
  const hits = [body & 1, body & 2, body & 4, fixed, vehicle & 1, vehicle & 2, vehicle & 4, slow];
  for (const [i, label] of labels.entries()) {
    const item = counts[label];
    if (!hits[i]) { endContact(label, time, wall); continue; }
    item.frames++; item.filmFrames += film; item.aboardFrames += aboard;
    if (!item.run) item.run = { time, wall, player: [x, y, z], camera: [ex, ey, ez], film: !!film, aboard: !!aboard,
      talking: !!box, paused: !!paused, hitStop, action, appliedStick, street: status?.street, step: status?.key };
  }
}
for (const name of labels) endContact(name, end, wallEnd);
const lost = [];
for (const [i, tick] of ticks.entries()) {
  if (tick.lost <= (ticks[i - 1]?.lost ?? 0)) continue;
  const was = ticks[Math.max(0, i - 6)], now = tick.pos;
  lost.push({ count: tick.lost, step: tick.key, playing: round(tick.played), street: tick.street,
    lastElevenSeconds: round(Math.hypot(now.x - was.pos.x, now.y - was.pos.y, now.z - was.pos.z)), position: now });
}
for (const item of Object.values(counts)) { delete item.run; item.seconds = round(item.seconds); item.wallSeconds = round(item.wallSeconds); }
console.log(JSON.stringify({ frames, rides, shots, gapsOver200Ms: gaps, worstGap, counts, lost, ending: trail?.over ?? false,
  played: ticks.at(-1)?.played ?? 0, wall: ticks.at(-1)?.elapsed ?? 0, footMetres: round(footMetres), afterEndingMetres: round(afterEndingMetres),
  drops: drops.sort((a, b) => b.metres - a.metres), detours: trail?.detours ?? [] }, null, 2));
