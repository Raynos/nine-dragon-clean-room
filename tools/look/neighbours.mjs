// node tools/look/neighbours.mjs <basisu> [preview.tga]
// Bake the game's own posed, clothed residents into a sheet. One performance
// spans two rows, 24 samples. The sill hides the bottom of each frame.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Vector3 } from 'three';
import { lamp } from './lamp.mjs';
import { outline } from './outline.mjs';
import { createServer } from 'vite';

const actors = [
  // wardrobe slot, pose, start and end in seconds, yaw, change in yaw
  [1, 'sill', 0, 6.6, .32, .18],
  [0, 'fold', 1, 5.4, 1.21, -.41],
  [2, 'listen', .07, 2.4, .92, -.25],
  [5, 'talk', .2, 1.9, 1.1, .22],
  [4, 'rail', 2.3, 8.7, -.16, .35],
  [10, 'fold', 2, 8, .67, .46],
];
const W = 144, H = 168, N = 12, samples = 3;
const w = W * samples, h = H * samples, pixel = w / 1.2;
const file = Buffer.alloc(18 + W * N * H * N * 4);
file[2] = 2;
file.writeUInt16LE(W * N, 12);
file.writeUInt16LE(H * N, 14);
file[16] = 32;
file[17] = 40;

// Orthographic, 1.2 by 1.4 m. Keep the brightest side towards a
// lamp behind the resident. The face picks up softer light from below.
function draw(body, matrix, yaw, frame) {
  const { pos, bones, weights, idx, mat } = body;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const p = new Float32Array(pos.length), depth = new Float32Array(w * h).fill(-Infinity);
  const tone = new Uint8Array(w * h), flesh = new Uint8Array(w * h);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i+1], z = pos[i+2];
    let u = 0, v = 0, d = 0;
    for (let k = i / 3 * 4; k < i / 3 * 4 + 4; k++) {
      const a = weights[k], j = 12 * bones[k];
      if (!a) continue;
      for (let l = 0; l < 3; l++) {
        const t = j + l * 4;
        const value = a * (matrix[t]*x + matrix[t+1]*y + matrix[t+2]*z + matrix[t+3]);
        if (l === 0) u += value;
        else if (l === 1) v += value;
        else d += value;
      }
    }
    // Leave space for both hands when the speaker reaches forward.
    p[i] = w * .5 + pixel * (c * u + s * d - (actors[Math.floor(frame / 24)][1] === 'talk' ? .19 : 0));
    p[i+1] = pixel * (v - .52);
    p[i+2] = pixel * (c * d - s * u);
  }
  for (let j = 0; j < idx.length; j += 3) {
    const a = 3 * idx[j], b = 3 * idx[j+1], c = 3 * idx[j+2];
    const x = p[a], y = p[a+1], z = p[a+2];
    const i0 = Math.max(0, Math.floor(Math.min(x,p[b],p[c])));
    const i1 = Math.min(w, Math.ceil(Math.max(x,p[b],p[c])));
    const j0 = Math.max(0, Math.floor(Math.min(y,p[b+1],p[c+1])));
    const j1 = Math.min(h, Math.ceil(Math.max(y,p[b+1],p[c+1])));
    if (i0 >= i1 || j0 >= j1) continue;
    const dx = p[b]-x, dy = p[b+1]-y, dz = p[b+2]-z;
    const ex = p[c]-x, ey = p[c+1]-y, ez = p[c+2]-z;
    const nz = dx*ey - ex*dy, nx = dy*ez - ey*dz, ny = ex*dz - dx*ez;
    if (Math.abs(nz) < 1e-5) continue;
    const inv = Math.sign(nz)/Math.hypot(nx,ny,nz);
    const shine = Math.max(0, (nx*.79 + ny*.54 - nz*.26) * inv);
    const fill = Math.max(0, (nz*.65 - nx*.56 - ny*.45) * inv);
    const kind = mat[idx[j]], skin = kind === 5 || kind === 10;
    const dark = kind === 7 ? .44 : skin ? 1.22 : .86;
    const light = Math.min(1, .083 * dark + shine * .42 + .27 * fill * dark);
    for (let r = j0; r < j1; r++) for (let i = i0; i < i1; i++) {
      const rx = i+.5-x, ry = r+.5-y;
      const u = (rx*ey - ry*ex)/nz, v = (dx*ry - dy*rx)/nz;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const value = z + dz*u + ez*v, at = r*w+i;
      if (value <= depth[at]) continue;
      depth[at] = value;
      tone[at] = Math.round(255 * light);
      flesh[at] = skin ? 144 : 0;
    }
  }
  // BGRA. Red and green hold lamplight, blue carries the flesh
  // signal plus some of the same light to keep the ETC1S palette
  // correlated. Alpha holds the signed edge in a separate plane.
  lamp(depth,tone,w,pixel);
  const edge = outline(tone,w,3*samples);
  const start = frame % N * W + Math.floor(frame/N) * H * W * N;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let lit = 0, skin = 0, alpha = 0;
    for (let i = 0; i < samples; i++) for (let j = 0; j < samples; j++) {
      const k = (y*samples + i)*w + x*samples + j;
      lit += tone[k];
      skin += flesh[k];
      alpha += edge[k];
    }
    const offset = 18 + 4 * (start + y * W * N + x);
    file[offset] = (skin + .43*lit) / (samples*samples);
    file[offset+1] = lit / (samples*samples);
    file[offset+2] = lit / (samples*samples);
    file[offset+3] = alpha / (samples*samples);
  }
}

const [encoder, preview] = process.argv.slice(2);
if (!encoder) throw new Error('Supply a path to the Basis Universal encoder');
const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const { wanted, make } = await load('crowd/cut');
  const { Bones } = await load('crowd/body');
  const { Knuckles } = await load('crowd/knuckles');
  const { Doll } = await load('town/jobs');
  const { stance, carry, bend } = await load('crowd/poses');
  const { resolveParams } = await load('hero/params');
  const { buildRig } = await load('hero/skeleton');
  const bones = new Bones(64, 1);
  for (const [i, [slot, pose, from, to, yaw, turn]] of actors.entries()) {
    const o = { ...wanted(slot), figure: undefined }, { body } = await make(o);
    const rig = buildRig(resolveParams(o.params, o.seed), o.outfit.boots.sole, false);
    const doll = new Doll(rig), habit = (slot * .618 + .13) % 1;
    const inverse = rig.restQ.map(q => q.clone().invert()), fingers = new Knuckles(rig);
    for (let n = 0; n < 24; n++) {
      const u = n / 23, time = from + (to - from) * u;
      doll.set(rig.localQ, rig.localPos[0]);
      doll.solve();
      stance(doll, habit, time, pose);
      carry(doll, habit, time, pose);
      doll.solve();
      bend(doll, pose, time, habit);
      doll.solve();
      for (let k = 0; k < rig.names.length; k++) {
        const q = doll.wq[k].clone().multiply(inverse[k]);
        const t = new Vector3().copy(rig.restPos[k]).applyQuaternion(q).negate().add(doll.wp[k]);
        bones.set(0,k,q,t.x,t.y,t.z);
      }
      fingers.lay(bones, 0, doll, inverse);
      draw(body, bones.data, yaw + u*turn, 24*i + n);
    }
  }
  bones.picture.dispose();
} finally {
  await server.close();
}

const dir = mkdtempSync(join(tmpdir(), 'neighbours-'));
try {
  const original = preview ?? join(dir, 'neighbours.tga');
  writeFileSync(original, file);
  execFileSync(encoder, ['-ktx2','-mipmap','-linear','-etc1s','-quality','52','-effort','4',
    '-max_threads','3',original,'-output_file','src/look/painted/neighbours.ktx2'], { stdio: 'inherit' });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
