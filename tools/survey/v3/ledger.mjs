// An observation belongs to one exact camera, run, device and condition. A failed
// observation stays in the history. Rechecking changed inputs can only reopen a view.
import { appendFileSync, closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { readViews, signature } from './views.mjs';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const required = (s, title) => {
  const clean = typeof s === 'string' ? s.trim() : '';
  if (!clean) throw new Error('Missing ' + title);
  return clean;
};
const person = (s) => required(s, 'reviewer or builder').normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
export function independent(by, built) {
  const who = person(by);
  if (who.includes(',') || !Array.isArray(built) || !built.length) throw new Error('Name one reviewer and all builders');
  const makers = [...new Set(built.map(person))];
  if (makers.includes(who)) throw new Error(who + ' built it. Ask another reviewer.');
  return { by: who, built: makers };
}

export function digest(file) {
  const hash = createHash('sha256'), fd = openSync(file, 'r'), buffer = Buffer.allocUnsafe(1024 * 256);
  try {
    for (;;) {
      const n = readSync(fd, buffer, 0, buffer.length, null);
      if (!n) break;
      hash.update(buffer.subarray(0, n));
    }
    return hash.digest('hex');
  } finally {
    closeSync(fd);
  }
}

function media(dir, path, kind) {
  const f = resolve(required(path, kind)), info = statSync(f);
  if (!info.isFile() || info.size < 16) throw new Error('No usable ' + kind + ' at ' + path);
  const b = Buffer.alloc(16), fd = openSync(f, 'r');
  try { readSync(fd, b, 0, b.length, 0); } finally { closeSync(fd); }
  const start = b.toString('hex');
  const ok = kind === 'picture'
    ? start.startsWith('ffd8ff') || start.startsWith('89504e470d0a1a0a') || b.toString('ascii', 8, 12) === 'WEBP'
    : b.toString('ascii', 4, 8) === 'ftyp' || start.startsWith('1a45dfa3');
  if (!ok) throw new Error('Unknown format for ' + kind + ' at ' + path);
  return { path: relative(dir, f), bytes: info.size, digest: digest(f) };
}

/** Verify the camera index and survey before reading a row. A full check also verifies
 * the backing geometry, per-cell runs, floor positions and inputs. */
export function reference(dir, full = false) {
  const build = read(join(dir, 'build.json')), audit = read(join(dir, 'audit.json'));
  const { dependency, ...measurements } = audit;
  const { commit, signature: buildKey, ...inputs } = build.start;
  if (!build.stable || signature(inputs) !== buildKey || audit.game !== buildKey || audit.revision !== commit ||
    signature(measurements) !== dependency || audit.scene.failures.length || audit.scene.dropped.length ||
    audit.metres.unclassified.length || audit.metres.classified !== audit.metres.width ** 3)
    throw new Error('Incomplete or changed volume. Regenerate it before review.');
  for (const [key, hash] of Object.entries(audit.hashes)) if (full || key === 'cameras' || key === 'bins') {
    if (digest(join(dir, key + '.json')) !== hash) throw new Error('Changed survey file ' + key);
  }
  if (full) for (const [file, hash] of [['faces.bin', audit.faces.hash], ['floors.bin', audit.floors.hash], ['bins.rle', audit.metres.hash]]) {
    if (digest(join(dir, file)) !== hash) throw new Error('Changed survey file ' + file);
  }
  const cameras = read(join(dir, 'cameras.json')), cells = new Map(cameras.map((c) => [c.id, c]));
  if (cells.size !== cameras.length || cells.size !== (audit.metres.width / audit.metres.side) ** 3) throw new Error('Incomplete camera list');
  let key = null, list;
  function views(id) {
    if (!cells.has(id)) throw new Error('No cell ' + id);
    if (key !== id) { list = readViews(join(dir, 'views.jsonl'), cells.get(id)); key = id; }
    return list;
  }
  function view(id) {
    const [cell, index] = id.split('/'), job = views(cell)[Number(index) - 1];
    if (!job || job.id !== id) throw new Error('No camera ' + id);
    return job;
  }
  return { dir, build, audit, cameras, views, view };
}

export function dependency(ref, job, device, condition) {
  if (!job.devices.includes(device) || !job.variants.includes(condition)) throw new Error('Wrong device or condition for ' + job.id);
  return signature([ref.audit.dependency, job.dependency, device, condition, ref.audit.views.movement]);
}

const log = (dir) => join(dir, 'reviews.jsonl');
export function history(dir) {
  const f = log(dir);
  return existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s)) : [];
}
const keyOf = (entry) => JSON.stringify([entry.id, entry.device, entry.condition]);

export function record(ref, requested) {
  const { dir } = ref;
  const { id, by, built, picture, film, no, device, condition, reason, purpose, repair, build, phase, hour, weather } = requested;
  const job = ref.view(id), people = independent(by, built), passed = no === undefined;
  if (ref.build.start.commit !== build) throw new Error('Supply the exact game commit captured');
  const expected = dependency(ref, job, device, condition);
  if (!(Number.isFinite(hour) && hour >= 0 && hour < 24)) throw new Error('Supply the in-game hour in [0,24)');
  const entry = {
    id, ...people, device, condition, passed, build, dependency: expected, stamp: new Date().toISOString(),
    camera: job.eye, neighbours: job.sight.visited, name: job.name, owner: job.owner,
    purpose: required(purpose, 'purpose'), why: required(passed ? reason : no, 'reason'),
    phase: required(phase, 'story phase'), hour, weather: required(weather, 'weather'), repair,
    picture: media(dir, picture, 'picture'), ...(passed || film ? { film: media(dir, film, 'film') } : {}),
  };
  if (passed && history(dir).some((s) => s.passed && keyOf(s) !== keyOf(entry) && s.picture.digest === entry.picture.digest))
    throw new Error('A picture already belongs to another inspection');
  appendFileSync(log(dir), JSON.stringify(entry) + '\n');
  return entry;
}

function check(ref, logDir, entry) {
  independent(entry.by, entry.built);
  const job = ref.view(entry.id);
  if (entry.dependency !== dependency(ref, job, entry.device, entry.condition)) throw new Error('changed build, view or neighbour');
  for (const kind of entry.passed || entry.film ? ['picture', 'film'] : ['picture']) {
    const saved = entry[kind];
    const now = media(logDir, resolve(logDir, saved.path), kind);
    if (now.digest !== saved.digest || now.bytes !== saved.bytes) throw new Error('changed ' + kind);
  }
  return job;
}

/** Re-evaluate the most recent entry for each condition against the freshly generated
 * audit. Reopen every camera whose ray passed through a failed cell and the rest of the
 * same journey. No positive rating can suppress a different outstanding failure. */
export function status(ref, logDir = ref.dir) {
  const rows = history(logDir), last = new Map(rows.map((s) => [keyOf(s), s]));
  const stale = [], failed = [], accepted = [], blocked = new Set(), trips = new Set();
  for (const entry of last.values()) {
    try {
      const job = check(ref, logDir, entry);
      if (entry.passed) accepted.push({ job, entry });
      else {
        failed.push({ id: entry.id, device: entry.device, condition: entry.condition, why: entry.why });
        blocked.add(job.cell);
        for (const i of job.sight.visited) blocked.add(ref.cameras[i].id);
        if (job.story) trips.add(job.story);
      }
    } catch (error) {
      stale.push({ id: entry.id, device: entry.device, condition: entry.condition, reason: error.message });
    }
  }
  const reopened = [], credit = [];
  for (const { job, entry } of accepted) {
    const group = blocked.has(job.cell) || trips.has(job.story) || job.sight.visited.some((i) => blocked.has(ref.cameras[i].id)) ? reopened : credit;
    group.push({ id: job.id, device: entry.device, condition: entry.condition });
  }
  return { entries: rows.length, required: ref.audit.views.sequenceCount, credited: credit.length,
    outstanding: ref.audit.views.sequenceCount - credit.length, failed, stale, reopened, blockedCells: [...blocked], blockedMissions: [...trips] };
}
