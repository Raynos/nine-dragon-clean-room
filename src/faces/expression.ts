// The arithmetic of a face lives apart from the renderer. It runs in
// the same order in a worker, in the frame budget, or synchronously.
import { deltas, type Deltas } from './deltas';
import { diction } from './diction';
import type { Head, Piece } from './file';

type Places = Piece['place'];
export interface Expression {
  head: Pick<Head, 'file' | 'data' | 'diction'>;
  name: string;
  turn: boolean;
  slim: boolean;
}
export interface Skin {
  place: Float32Array;
  normal: Float32Array;
  by: Deltas[];
  tilt?: Deltas[];
  listed?: import('./list').Listed;
}

const places = (data: ArrayBuffer, [at, count, reach]: Places): Float32Array => {
  const from = new Int16Array(data, at, count), to = new Float32Array(count), k = reach / 32767 / 1000;
  for (let i = 0; i < count; i++) to[i] = from[i] * k;
  return to;
};

/** Expand only the points that move. Creating a new typed array view per
 * point made even the play head allocate tens of thousands in one load. */
function offsets(data: ArrayBuffer, move: Piece['moves'][string], to: Float32Array): void {
  const points = new Uint16Array(data, ...move.at), [start, count, reach] = move.by;
  const from = new Int16Array(data, start, count), k = reach / 32767 / 1000;
  for (let i = 0; i < points.length; i++) {
    const p = points[i] * 3;
    to[p] = from[i * 3] * k; to[p + 1] = from[i * 3 + 1] * k; to[p + 2] = from[i * 3 + 2] * k;
  }
}

/** Smooth normals of a mesh whose texture seams are joined by `same`. */
function normals(place: Float32Array, index: Uint16Array, same: Uint16Array, reuse?: Float32Array): Float32Array {
  const n = reuse ? reuse.fill(0) : new Float32Array(place.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const j = a * 3, k = b * 3, l = c * 3;
    const ux = place[k] - place[j], uy = place[k + 1] - place[j + 1], uz = place[k + 2] - place[j + 2];
    const vx = place[l] - place[j], vy = place[l + 1] - place[j + 1], vz = place[l + 2] - place[j + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const A = same[a] * 3, B = same[b] * 3, C = same[c] * 3;
    n[A] += x; n[A + 1] += y; n[A + 2] += z;
    n[B] += x; n[B + 1] += y; n[B + 2] += z;
    n[C] += x; n[C + 1] += y; n[C + 2] += z;
  }
  for (let i = 0; i < same.length; i++) {
    const q = same[i] * 3;
    if (same[i] === i) { const l = Math.sqrt(n[q] ** 2 + n[q + 1] ** 2 + n[q + 2] ** 2) || 1; n[q] /= l; n[q + 1] /= l; n[q + 2] /= l; } else { n[i * 3] = n[q]; n[i * 3 + 1] = n[q + 1]; n[i * 3 + 2] = n[q + 2]; }
  }
  return n;
}

/** Below the jaw the neck goes straight on down instead of widening to the shoulders: the game's bodies have collars, and shoulders of their own. */
function straight(place: Float32Array, chin: number): void {
  // where it is narrowest from behind, a little above the chin's height: below that it may only get a touch wider, or a ledge stands over the collar
  const mid = -.088; let top = chin, wide = Infinity, back = 0;
  for (let y = chin + .035; y > chin - .012; y -= .004) {
    let w = 0, b = 0, n = 0;
    for (let i = 0; i < place.length; i += 3) if (Math.abs(place[i + 1] - y) < .008 && place[i + 2] < -.070) { n++; w = Math.max(w, Math.abs(place[i])); if (Math.abs(place[i]) < .02) b = Math.max(b, mid - place[i + 2]); }
    if (n > 5 && b && w < wide) { wide = w; top = y; back = b; }
  }
  if (!back) return;
  const ease = (x: number): number => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); }, front = Math.max(.044, back), soft = .05;
  for (let i = 0; i < place.length; i += 3) {
    const y = place[i + 1]; if (y > top) continue;
    const z = place[i + 2] - mid, r = Math.hypot(place[i] / wide, z / (z < 0 ? back : front)); if (r <= 1) continue;
    // (above the chin's height only the back of it: the jaw stays)
    const u = ease((top - y) / .016) * Math.max(ease((chin - .004 - y) / .012), ease((-.045 - place[i + 2]) / .030)), k = 1 + ((1 + soft * (1 - Math.exp((1 - r) / soft))) / r - 1) * u;
    place[i] *= k; place[i + 2] = mid + z * k;
  }
}

/** One expression per yield. The page keeps the file for the other levels. */
export function* unfold({head, name, turn, slim}: Expression): Generator<undefined, Skin> {
  const p = head.file.parts[name], data = head.data[p.file];
  const place = places(data, p.place), index = new Uint16Array(data, p.index[0], p.index[1]), same = p.same ? new Uint16Array(data, p.same[0], p.same[1]) : null;
  const before = slim ? place.slice() : null; if (slim) straight(place, head.file.lips.chin[1] / 1000);
  const small = new Int8Array(data, p.normal[0], p.normal[1]), n = new Float32Array(small.length);
  for (let i = 0; i < n.length; i++) n[i] = small[i] / 127;
  // the packed normals come from the fine shape. Where the neck was moved they are reckoned anew; anywhere else that would draw the coarse triangles, on the brow as a hard edge
  if (before && same) {
    const anew = normals(place, index, same);
    for (let i = 0; i < n.length; i += 3) {
      const k = Math.min(1, Math.hypot(place[i] - before[i], place[i + 1] - before[i + 1], place[i + 2] - before[i + 2]) / .001); if (!k) continue;
      const x = n[i] + (anew[i] - n[i]) * k, y = n[i + 1] + (anew[i + 1] - n[i + 1]) * k, z = n[i + 2] + (anew[i + 2] - n[i + 2]) * k, l = Math.hypot(x, y, z) || 1; n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l;
    }
  }
  const rest = turn && same ? normals(place, index, same) : null, by: Deltas[] = [], tilt: Deltas[] = [];
  const under = p.rides ? head.file.parts[p.rides] : undefined;
  const skin = under && p.root ? { under, roots: new Uint16Array(data, ...p.root), shift: new Float32Array(under.points * 3) } : undefined;
  let direct: Float32Array | undefined;
  const moved = rest ? new Float32Array(place.length) : undefined;
  let scratch: Float32Array | undefined;
  const add = (d: Float32Array, roots?: Uint16Array): void => {
    by.push(deltas(d, 0, roots));
    if (rest && same && moved) {
      for (let i = 0; i < place.length; i += 3) {
        const j = roots ? roots[i / 3] * 3 : i;
        moved[i] = place[i] + d[j]; moved[i + 1] = place[i + 1] + d[j + 1]; moved[i + 2] = place[i + 2] + d[j + 2];
      }
      const delta = scratch = normals(moved, index, same, scratch);
      for (let i = 0; i < delta.length; i++) delta[i] -= rest[i];
      tilt.push(deltas(delta, 0));
    }
  };
  for (const move of head.file.moves) {
    const rides = skin?.under.moves[move] ? skin : undefined;
    const d = (rides?.shift ?? (direct ??= new Float32Array(place.length))).fill(0);
    if (rides) offsets(head.data[rides.under.file], rides.under.moves[move], d);
    else if (p.moves[move]) offsets(data, p.moves[move], d);
    add(d, rides?.roots);
    yield;
  }
  const face = skin?.under ?? p;
  if (head.diction && face.shade && face.moves.jawOpen) {
    const raw = head.data[face.file], jaw = (skin?.shift ?? direct!).fill(0);
    offsets(raw, face.moves.jawOpen, jaw);
    for (const d of diction(head.file, skin ? places(raw, face.place) : place, jaw)) {
      add(d, skin?.roots);
      yield;
    }
  }
  return {place, normal: n, by, tilt: rest ? tilt : undefined};
}

/** Only send the files used by this part. The hair may follow the skin
 * in a separate file. The head's textures stay on the page. */
export function expression(head: Head, name: string, turn: boolean, slim: boolean): Expression {
  const {file, diction} = head, part = file.parts[name];
  const data = { [part.file]: head.data[part.file] };
  const rides = part.rides && file.parts[part.rides];
  if (rides) data[rides.file] = head.data[rides.file];
  return {head: {file, data, diction}, name, turn, slim};
}

export function arrays(skin: Skin): ArrayBuffer[] {
  const all = [skin.place.buffer, skin.normal.buffer];
  if (skin.listed) all.push(skin.listed.data.buffer);
  for (const d of [...skin.by, ...skin.tilt ?? []]) all.push(d.at.buffer, d.by.buffer);
  return all as ArrayBuffer[];
}
