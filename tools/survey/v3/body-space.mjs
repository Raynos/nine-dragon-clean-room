// Measure the room left for a vertical player, one centre per cubic metre.
// Intersect the vertical segment with offset hull planes. Conservative on
// sharp corners, unlike just eroding a binary picture of a thin rail.
import { planesOf, vertices } from './geometry.mjs';
import { bit } from './volume.mjs';

export function bodySpace(world, metrics) {
  const { width: w, half: h, bins, plane } = world;
  const blocked = new Uint8Array(bins.length);
  const radius = metrics.bodyRadius + metrics.bodySkin, up = metrics.bodyHalfHeight;
  let terrain = false;
  const put = (box, name, lens) => {
    if (lens) return;
    if (!terrain) {
      // The city draws the land cuts before putting its first structure.
      terrain = true;
      for (let m = 0; m < bins.length; m++) if (bins[m] & bit.solid) {
        blocked[m] = 1;
        if (m >= plane) blocked[m - plane] = 1;
        if (m + plane < bins.length) blocked[m + plane] = 1;
      }
    }
    const corners = vertices(box), planes = planesOf(corners);
    const left = Math.ceil(Math.min(...corners.map(p => p[0])) - radius + h - .5);
    const right = Math.floor(Math.max(...corners.map(p => p[0])) + radius + h - .5);
    const near = Math.ceil(Math.min(...corners.map(p => p[2])) - radius + h - .5);
    const far = Math.floor(Math.max(...corners.map(p => p[2])) + radius + h - .5);
    for (const p of planes) p[3] += radius * Math.hypot(p[0], p[1], p[2]);
    for (let z = Math.max(0, near); z <= Math.min(w - 1, far); z++) {
      for (let x = Math.max(0, left); x <= Math.min(w - 1, right); x++) {
        let a = 0, b = w;
        for (let k = 0; k < planes.length; k++) {
          const p = planes[k], t = p[3] - p[0] * (x + .5 - h) - p[2] * (z + .5 - h);
          if (p[1] > 1e-8) b = Math.min(b, t / p[1]);
          else if (p[1] < -1e-8) a = Math.max(a, t / p[1]);
          else if (t < 0) { a = Infinity; break; }
        }
        if (a > b) continue;
        const bottom = Math.max(0, Math.ceil(a - up - .5)), top = Math.min(w - 1, Math.floor(b + up - .5));
        for (let y = bottom; y <= top; y++) blocked[x + z * w + y * plane] = 1;
      }
    }
  };
  return { blocked, put };
}

// Six-neighbour connectivity of potential body centres, and a separate
// downhill glide envelope. Neither is evidence that every point can be
// visited on an actual trip. There is no free-flight input in the normal game.
export function channels(w, occupied, feet, M) {
  const plane = w*w, n = occupied.length;
  // Queue expands on demand. Never restart a flood from the boundary.
  const walk = new Uint8Array(n);
  let length = 0, head = 0, queue = new Uint32Array(8 * plane);
  function add(i) {
    if (walk[i] || occupied[i]) return;
    if (length - head === queue.length) {
      const next = new Uint32Array(queue.length * 2);
      for (let a = head; a < length; a++) next[a - head] = queue[a % queue.length];
      length -= head; head = 0; queue = next;
    }
    walk[i] = 1;
    queue[length++ % queue.length] = i;
  }
  const glide = new Uint8Array(n);
  let seeds = 0, missed = 0;
  for (let i = 0; i < n; i++) if (feet[i]) {
    seeds++;
    let j = i;
    if (occupied[j]) j += plane;
    if (j >= n || occupied[j]) { missed++; continue; }
    add(j);
    for (let dy = 0; dy <= Math.round(M.ledgeDoubleJump) && j < n; dy++, j += plane) {
      if (occupied[j]) break;
      glide[j] = 1;
    }
  }
  while (head < length) {
    const i = queue[head++ % queue.length], x = i % w, z = Math.floor(i / w) % w;
    if (x) add(i - 1);
    if (x + 1 < w) add(i + 1);
    if (z) add(i - w);
    if (z + 1 < w) add(i + w);
    if (i >= plane) add(i - plane);
    if (i + plane < n) add(i + plane);
  }
  // Descent can pass through every clear metre directly below the jumper.
  // Each metre of sink buys a limited horizontal distance. Start from a
  // mapped floor or from its possible jump, never from arbitrary sky.
  const per = M.glideSpeed / M.glideSink, height = Math.ceil(M.staminaMax * M.glideSink / M.glideCost);
  const row = new Uint32Array(plane);
  for (let y = w - 1; y >= 0; y--) {
    const base = y * plane;
    let size = 0;
    const hops = Math.floor((y + 1)*per) - Math.floor(y*per);
    for (let i = base; i < base + plane; i++) {
      if (!walk[i]) continue;
      if (!glide[i] && i + plane < n && glide[i + plane] && glide[i + plane] <= height) {
        glide[i] = glide[i + plane] + 1;
      }
      if (glide[i]) row[size++] = i;
    }
    let start = 0;
    function spread(i, value) {
      if (walk[i] && !glide[i]) { glide[i] = value; row[size++] = i; }
    }
    for (let k = 0; k < hops; k++) {
      const end = size;
      for (; start < end; start++) {
        const i = row[start], x = i % w, z = Math.floor(i / w) % w, v = glide[i];
        if (x) spread(i - 1, v);
        if (x + 1 < w) spread(i + 1, v);
        if (z) spread(i - w, v);
        if (z + 1 < w) spread(i + w, v);
      }
    }
  }
  return { walk, glide, seeds, missed };
}
