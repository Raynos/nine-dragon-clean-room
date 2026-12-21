// node tools/playtest/physics-journey-report.mjs <physics-journey output directory>
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const dir = process.argv[2];
if (!dir) throw Error('Expected the journey output directory');
const tickFile = join(dir, 'ticks.jsonl');
const ticks = readFileSync(tickFile, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
const trailFile = join(dir, 'trail.json');
const trail = existsSync(trailFile) ? JSON.parse(readFileSync(trailFile, 'utf8')) : null;
const envFile = join(dir, 'environment.json');
const environment = existsSync(envFile) ? JSON.parse(readFileSync(envFile, 'utf8')) : null;
const labels = ['bodyWorld', 'bodyPlatform', 'bodyFoe', 'cameraWorld', 'cameraPlatform', 'cameraCutaway', 'cameraBench', 'slowInput'];
if (environment) labels.push('cameraVeil', 'cameraShell', 'hiddenWhileMoving');
// Keep the original count for cross-build comparisons. A bow can still be
// easing out of first person when the combat encounter has already ended.
if (environment?.bowLens) labels.push('hiddenWithBow', 'hiddenWithoutBow');
const counts = Object.fromEntries(labels.map(label => [label, {
  frames: 0, filmFrames: 0, aboardFrames: 0, seconds: 0, wallSeconds: 0, longerThanPointTwo: 0, run: null, largest: [],
}]));
let frames = 0, rides = 0, shots = 0, gaps = 0, worstGap = 0, stage = 0, step = 0, end = 0, wallEnd = 0;
let last = null, slow = false;
let ground = null, descent = null, footMetres = 0, afterEndingMetres = 0, lastCombat = -Infinity;
const drops = [], ending = ticks.find(tick => tick.over)?.played ?? Infinity;
const round = n => +n.toFixed(3);

// The new columns are optional. Old traces retain their original metrics.
const stats = new Map(), peaks = {};
function observe(name, gap, calls, triangles, pixels) {
  let s = stats.get(name);
  if (!s) {
    s = { gap: [], calls: [], triangles: [], pixels: [], total: 0, long: 0, heavy: 0, overDraw: 0, overGeo: 0 };
    stats.set(name, s);
  }
  s.gap.push(gap); s.calls.push(calls); s.triangles.push(triangles); s.pixels.push(pixels);
  s.total += gap;
  if (gap > 50) s.long++;
  if (calls >= 250) s.overDraw++;
  if (triangles >= 1_000_000) s.overGeo++;
  if (calls >= 250 || triangles >= 1_000_000) s.heavy++;
}
function percentiles(samples) {
  samples.sort((a,b) => a-b);
  const at = p => samples[Math.ceil(p*samples.length)-1];
  return { p50: at(.5), p95: at(.95), p99: at(.99), peak: samples.at(-1) };
}
function profile() {
  const views = {};
  for (const [name, s] of stats) {
    views[name] = { frames: s.gap.length, fps: round(1000*s.gap.length/s.total), over50: s.long,
      ...(environment?.phone ? { outsidePhoneBudget: s.heavy, atLeast250Draws: s.overDraw, atLeast1MTriangles: s.overGeo } : {}),
      ms: percentiles(s.gap), calls: percentiles(s.calls), triangles: percentiles(s.triangles), pixels: percentiles(s.pixels) };
  }
  function memory(key) {
    const values = ticks.map(t => t[key]).filter(Number.isFinite);
    if (!values.length) return undefined;
    return { first: values[0], last: values.at(-1), peak: Math.max(...values) };
  }
  const audio = ticks.filter(t => t.audio && !t.paused);
  return { environment, views, peaks,
    heap: memory('heap'), textures: memory('textures'), geometry: memory('geometry'),
    audio: { samples: audio.length, running: audio.filter(t => t.audio.state === 'running').length,
      withSpeech: audio.filter(t => t.audio.speech > 0).length, withMusic: audio.filter(t => t.audio.musicVoices > 0).length } };
}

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
  const [time, wall, gap, x, y, z, ex, ey, ez, body, fixed, vehicle, film, aboard, grounded, paused, fighting, box, moving, , mode,
    hitStop, action, appliedStick, calls, triangles, yaw, pitch, shown, street, stops, width, height, bow] = row;
  const dt = last ? time - last.time : 0;
  const moved = dt > 0 ? Math.hypot(x - last.x, y - last.y, z - last.z) : 0;
  slow = !!moving && (dt > 0 ? moved < .18 * dt : slow);
  if (!film && !aboard && !paused && grounded && last?.onFoot && moved < 27 * dt + .3) {
    footMetres += moved;
    if (time >= ending) afterEndingMetres += moved;
  }
  last = { time, x, y, z, onFoot: !film && !aboard && !paused && !!grounded };
  frames++; rides += aboard; shots += film; end = time; wallEnd = wall;
  if (fighting) lastCombat = time;
  worstGap = Math.max(worstGap, gap);
  if (gap > 200) gaps++;
  while (stage + 1 < ticks.length && ticks[stage + 1].played < time) stage++;
  const status = ticks[stage];
  const events = trail?.steps;
  while (events && step + 1 < events.length && events[step + 1].at <= time) step++;
  const key = events?.[step]?.key ?? status?.key;
  if (environment && Number.isFinite(calls)) {
    const category = paused ? 'paused' : film ? 'film' : fighting ? 'fight' : aboard ? 'ride' : box ? 'talk' : 'street';
    for (const name of ['all', category, street?.split(/[:/]/, 1)[0] || 'unassigned'])
      observe(name, gap, calls, triangles, width * height);
    for (const [metric, value] of [['gap', gap], ['calls', calls], ['triangles', triangles]]) {
      if (value > (peaks[metric]?.value ?? -1)) peaks[metric] = {
        value, time, street, category, step: key, feet: [x, y, z], eye: [ex, ey, ez], yaw, pitch, calls, triangles, gap,
      };
    }
  }
  if (film || aboard || paused || box) { ground = descent = null; }
  else if (grounded) {
    if (descent && descent.height - descent.low >= 2.5) drops.push({ ...descent, landed: time, metres: round(descent.height - descent.low) });
    ground = { time, x, y, z }; descent = null;
  } else if (ground) {
    descent ??= { time: ground.time, height: ground.y, from: [ground.x, ground.y, ground.z], low: y, moves: [], step: key };
    descent.low = Math.min(descent.low, y);
    if (!descent.moves.includes(mode)) descent.moves.push(mode);
  }
  const hidden = moving && shown === 0;
  const hits = [body & 1, body & 2, body & 4, fixed, vehicle & 1, vehicle & 2, vehicle & 4, slow, stops & 1, stops & 2, hidden,
    hidden && bow > 0, hidden && bow === 0];
  for (const [i, label] of labels.entries()) {
    const item = counts[label];
    if (!hits[i]) { endContact(label, time, wall); continue; }
    item.frames++; item.filmFrames += film; item.aboardFrames += aboard;
    if (!item.run) item.run = { time, wall, player: [x, y, z], camera: [ex, ey, ez], film: !!film, aboard: !!aboard,
      talking: !!box, paused: !!paused, hitStop, action, appliedStick, bow, secondsSinceCombat: Number.isFinite(lastCombat) ? round(time - lastCombat) : null,
      street: street ?? status?.street, step: key };
  }
}
for (const name of labels) endContact(name, end, wallEnd);
const lost = [];
for (const [i, tick] of ticks.entries()) {
  if (tick.lost <= (ticks[i - 1]?.lost ?? 0)) continue;
  const start = Math.max(0, i - 6), was = ticks[start], now = tick.pos;
  let travelled = 0;
  for (let j = start + 1; j <= i; j++) {
    const a = ticks[j - 1].pos, b = ticks[j].pos;
    travelled += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  lost.push({ count: tick.lost, step: tick.key, playing: round(tick.played), street: tick.street,
    recentSeconds: round(tick.played - was.played), displacement: round(Math.hypot(now.x - was.pos.x, now.y - was.pos.y, now.z - was.pos.z)),
    travelled: round(travelled), position: now });
}
for (const item of Object.values(counts)) { delete item.run; item.seconds = round(item.seconds); item.wallSeconds = round(item.wallSeconds); }
console.log(JSON.stringify({ ...(environment ? { profile: profile() } : {}), frames, rides, shots, gapsOver200Ms: gaps, worstGap, counts, lost, ending: trail?.over ?? false,
  played: ticks.at(-1)?.played ?? 0, wall: ticks.at(-1)?.elapsed ?? 0, footMetres: round(footMetres), afterEndingMetres: round(afterEndingMetres),
  drops: drops.sort((a, b) => b.metres - a.metres), detours: trail?.detours ?? [] }, null, 2));
