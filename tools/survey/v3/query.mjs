import { closeSync, openSync, readSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomInt } from 'node:crypto';
import { reference, status } from './ledger.mjs';
import { proposals, readFace } from './sights.mjs';
import { readCell } from './volume.mjs';
import { cellId, indexOf } from './space.mjs';

const data = (ref, name) => JSON.parse(readFileSync(join(ref.dir, name + '.json'), 'utf8'));
export function floorRecord(ref, node) {
  const { count, columns, flags, speeds } = ref.audit.floors;
  if (!Number.isInteger(node) || node < 0 || node >= count) throw new Error('Unknown floor node');
  const bytes = Buffer.alloc(columns.length * 4), fd = openSync(join(ref.dir, 'floors.bin'), 'r');
  try {
    if (readSync(fd, bytes, 0, bytes.length, bytes.length * node) !== bytes.length) throw new Error('Truncated floor data');
    const q = Object.fromEntries(columns.map((name, i) => [name,
      ['x', 'y', 'z', 'metres', 'returnMetres'].includes(name) ? bytes.readFloatLE(i * 4) :
        name === 'tileNav' ? bytes.readUInt32LE(i * 4) : bytes.readInt32LE(i * 4)]));
    const id = indexOf(q.x, q.y + .05, q.z);
    const rates = (d) => d < 0 ? null : Object.fromEntries(Object.entries(speeds).map(([k, v]) => [k, d / v]));
    return { node, cell: id < 0 ? null : cellId(id), ...q, flags: Object.keys(flags).filter((s) => flags[s] & q.flags),
      goal: q.goal < 0 ? null : data(ref, 'approaches')[q.goal], street: q.street < 0 ? null : data(ref, 'marks')[q.street],
      secondsAtSpeed: { outward: rates(q.metres), toStreet: rates(q.returnMetres) } };
  } finally {
    closeSync(fd);
  }
}

export function select(ref, id) {
  if (id.includes('/')) return ref.view(id);
  const i = ref.cameras.findIndex((c) => c.id === id);
  if (i < 0) throw new Error('No cell ' + id);
  const row = data(ref, 'bins')[i];
  const flags = readCell(join(ref.dir, 'bins.rle'), row, ref.audit.metres.side);
  if (flags.length !== ref.audit.metres.side ** 3) throw new Error('Incomplete cell');
  const { jobs, neighbours, close, worst } = ref.cameras[i];
  return { ...row, hazards: data(ref, 'layers')[i], neighbours, jobs, close, worst,
    queue: ref.views(id).map((q) => ({ id: q.id, name: q.name, eye: q.eye, issue: q.issue })) };
}

export function concealed(ref, count) {
  if (!Number.isInteger(count) || count < 1 || count > ref.cameras.length) throw new Error('Invalid sample size');
  const cells = [...ref.cameras], out = [];
  while (out.length < count) {
    const n = randomInt(cells.length), c = cells[n];
    cells[n] = cells[cells.length - 1]; cells.pop();
    const jobs = ref.views(c.id);
    out.push({ worst: c.worst, close: c.close, random: jobs[randomInt(jobs.length)].id });
  }
  return out;
}

export function query(verb, folder, arg, ...rest) {
  if (!folder || rest.length) throw new Error('Expected a volume folder and one optional identifier');
  const ref = reference(folder, verb === 'check');
  switch (verb) {
    case 'cell':
    case 'view': return select(ref, arg ?? '');
    case 'floor': return floorRecord(ref, Number(arg));
    case 'face': {
      const face = readFace(join(folder, 'faces.bin'), { ...ref.audit.faces, sources: data(ref, 'sources') }, Number(arg));
      if (face.seen < 0 || face.seen > 3) throw new Error('Invalid face mask');
      return { ...face, ...proposals(face) };
    }
    case 'sample': return concealed(ref, Number(arg ?? 12));
    case 'check': {
      let total = 0;
      for (const row of ref.cameras) for (const q of ref.views(row.id)) total += q.variants.length * q.devices.length;
      if (total !== ref.audit.views.sequenceCount) throw new Error('Lost inspection sequences');
      return status(ref, arg);
    }
    case 'mission': {
      const route = data(ref, 'campaign').find((q) => q.mission === Number(arg));
      if (!route) throw new Error('No mission ' + arg);
      return { ...route, legs: route.legs.map(({ path, back, ...l }) => ({ ...l, steps: path?.length, returnMetres: back?.metres })) };
    }
    default: throw new Error('Use cell, view, floor, face, sample, mission or check');
  }
}
