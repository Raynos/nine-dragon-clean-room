import * as THREE from 'three/webgpu';

const N = 32;
let volume: Uint8Array<ArrayBuffer> | undefined;

// Sample at voxel centres so both sides of a repeated face have the
// same gradient. Three independent wavelengths share the same lookup.
function bands(): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(N*N*N*4);
  let seed = 6385;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) >>> 8) / 16777216;
  for (let i = 0; i < 3; i++) {
    const n = 4 << i, b = n - 1;
    const lattice = Float32Array.from({ length: n**3 }, random);
    const at = new Int32Array(N), f = new Float32Array(N);
    for (let x = 0; x < N; x++) {
      const t = (x+.5)*n/N, k = Math.floor(t);
      at[x] = k;
      const a = t-k;
      f[x] = a*a*(3 - 2*a);
    }
    let p = i;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) {
      const u = n*at[z], v = n*((at[z]+1)&b), a = at[y], c = (a+1)&b;
      const sw = n*(u+a), se = n*(u+c), nw = n*(v+a), ne = n*(v+c);
      const fy = f[y], fz = f[z];
      for (let x = 0; x < N; x++, p += 4) {
        const lo = at[x], hi = (lo+1)&b, fx = f[x];
        const l = (lattice[sw+lo]*(1-fx)+lattice[sw+hi]*fx)*(1-fy) + (lattice[se+lo]*(1-fx)+lattice[se+hi]*fx)*fy;
        const r = (lattice[nw+lo]*(1-fx)+lattice[nw+hi]*fx)*(1-fy) + (lattice[ne+lo]*(1-fx)+lattice[ne+hi]*fx)*fy;
        data[p] = Math.round((l*(1-fz) + r*fz)*255);
      }
    }
  }

  // Cellular distance for the broken edges. Only touch the 8³ samples
  // surrounding each point. Wrap splats before packing the last lane.
  const d = new Float32Array(N*N*N).fill(16);
  for (let z = 0; z < N; z += 4) for (let y = 0; y < N; y += 4) for (let x = 0; x < N; x += 4) {
    const a = x + random()*4, b = y + random()*4, c = z + random()*4;
    const u = Math.floor(a)-3, v = Math.floor(b)-3, w = Math.floor(c)-3;
    for (let k = w; k < w+8; k++) for (let j = v; j < v+8; j++) {
      const r = (k-c)**2 + (j-b)**2, row = N*((j&(N-1)) + N*(k&(N-1)));
      for (let i = u; i < u+8; i++) {
        const p = row + (i&(N-1));
        d[p] = Math.min(d[p], r + (i-a)**2);
      }
    }
  }
  for (let i = 0; i < d.length; i++) data[i*4+3] = Math.round(255 * Math.sqrt(d[i]) / 4);
  return data;
}

export function vapour(): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(volume ??= bands(), N, N, N);
  t.name = 'Clouds • humidity and erosion';
  t.format = THREE.RGBAFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
