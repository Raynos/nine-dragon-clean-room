// Throwaway: a made-up 500 m cube of city with streets on ten levels, drawn five ways; and how much of it can be seen from a street.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const q = new URLSearchParams(location.search), mode = q.get('mode') ?? 'cells', phone = q.get('tier') === 'phone', num = (k: string, or: number) => Number(q.get(k) ?? or);
const LEVELS = num('levels', 10), SIZE = 512, CELL = num('cell', 64), COVER = num('cover', .45);
let seed = 7; const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; deck: boolean; tint: number }
const boxes: Box[] = [], gap = SIZE / LEVELS, STEP = 32;
// towers on a 32 m grid with 9 m lanes, cut at every street level so that a cell owns its own part; decks fill part of the lanes
for (let i = 0; i < SIZE / STEP; i++) for (let k = 0; k < SIZE / STEP; k++) {
  const x = -SIZE / 2 + (i + .5) * STEP, z = -SIZE / 2 + (k + .5) * STEP, tall = Math.min(LEVELS, 2 + Math.floor(rnd() * LEVELS * 1.15)), w = 9 + rnd() * 2.5, d = 9 + rnd() * 2.5;
  for (let s = 0; s < tall; s++) { const thin = 1 - .25 * rnd(); boxes.push({ x, y: (s + .5) * gap, z, hx: w * thin, hy: gap / 2, hz: d * thin, deck: false, tint: Math.floor(rnd() * 5) }); }
  for (let s = 1; s < LEVELS; s++) for (const [dx, dz, hx, hz] of [[STEP / 2, 0, 5, STEP / 2], [0, STEP / 2, STEP / 2, 5]]) if (rnd() < COVER) boxes.push({ x: x + dx, y: s * gap - .3, z: z + dz, hx, hy: .3, hz, deck: true, tint: 0 });
}
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: q.has('gl'), trackTimestamp: true }); await renderer.init();
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 2 : 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fb0bd); scene.fog = new THREE.FogExp2(0x9fb0bd, .0035); scene.add(new THREE.HemisphereLight(0xdfeaf4, 0x5c5248, 2.2)); const sun = new THREE.DirectionalLight(0xffe8c8, 2.4); sun.position.set(80, 200, 120); scene.add(sun); if (q.has('shadow')) { renderer.shadowMap.enabled = true; sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, far: 500 }); sun.position.set(80, 400, 120); }
const cam = new THREE.PerspectiveCamera(phone ? 74 : 60, innerWidth / innerHeight, .1, 900);
function facade(): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#cfc7b8'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { x.fillStyle = (i * 7 + k * 3) % 5 ? '#2a3842' : '#ffcf78'; x.fillRect(12 + i * 64, 14 + k * 64, 40, 34); x.fillStyle = '#8a8276'; x.fillRect(6 + i * 64, 50 + k * 64, 52, 6); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const mat = new THREE.MeshStandardNodeMaterial({ map: facade(), vertexColors: true, roughness: .9 }), TINT = [0xffffff, 0xe9c7a4, 0xb9d4d0, 0xe8b9a6, 0xd9dcae].map((h) => new THREE.Color(h));
/** `ledges`: storey ledges on it, for a street near enough to walk to soon */
function geometry(b: Box, ledges = false): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(b.hx * 2, b.hy * 2, b.hz * 2), uv = g.attributes.uv; for (let n = 0; n < 24; n++) { const f = n >> 2, top = f === 2 || f === 3; uv.setXY(n, b.deck || top ? .01 : uv.getX(n) * (f < 2 ? b.hz : b.hx) / 6, b.deck || top ? .01 : uv.getY(n) * b.hy / 6); }
  const list = [g]; if (ledges && !b.deck) for (let s = 1; s < b.hy * 2 / 3.5; s++) { const l = new THREE.BoxGeometry(b.hx * 2 + .8, .18, b.hz * 2 + .8); l.translate(0, -b.hy + s * 3.5, 0); const u = l.attributes.uv; for (let n = 0; n < 24; n++) u.setXY(n, .01, .01); list.push(l); }
  const out = list.length > 1 ? mergeGeometries(list)! : g, c = TINT[b.tint], col = new Float32Array(out.attributes.position.count * 3); for (let n = 0; n < col.length; n += 3) c.toArray(col, n); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); return out;
}
const cellOf = (b: Box): string => `${Math.floor((b.x + SIZE / 2) / CELL)},${Math.floor(b.y / CELL)},${Math.floor((b.z + SIZE / 2) / CELL)}`;
const t0 = performance.now(), byCell = new Map<string, Box[]>(); for (const b of boxes) { const k = cellOf(b), l = byCell.get(k); if (l) l.push(b); else byCell.set(k, [b]); }
const cells: THREE.Mesh[] = []; let triangles = 0;
const ledges = q.has('ledges');
if (mode === 'cells' || mode === 'seen') for (const l of byCell.values()) { const g = mergeGeometries(l.map((b) => { const g = geometry(b, ledges); g.translate(b.x, b.y, b.z); return g; }))!; g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; cells.push(m); scene.add(m); triangles += g.index!.count / 3; }
else if (mode === 'one') { const g = mergeGeometries(boxes.map((b) => { const g = geometry(b, ledges); g.translate(b.x, b.y, b.z); return g; }))!; scene.add(new THREE.Mesh(g, mat)); triangles = g.index!.count / 3; }
else if (mode === 'mesh' || mode === 'bundle') { const cap = num('n', 1e9); const to = new Map<string, THREE.Object3D>(); for (const b of boxes.slice(0, cap)) { const own = q.has('mats') ? mat.clone() : mat; const m = new THREE.Mesh(geometry(b, ledges), own); if (q.has('shadow')) m.castShadow = m.receiveShadow = true; m.position.set(b.x, b.y, b.z); m.updateMatrix(); m.matrixAutoUpdate = false; triangles += m.geometry.index!.count / 3; let p: THREE.Object3D = scene; if (mode === 'bundle') { const k = cellOf(b); p = to.get(k)!; if (!p) { p = new (THREE as any).BundleGroup(); to.set(k, p); scene.add(p); } } p.add(m); } }
else if (mode === 'batched') { const gs = boxes.map((b) => geometry(b, ledges)); const bm = new THREE.BatchedMesh(boxes.length, gs.reduce((a, g) => a + g.attributes.position.count, 0), gs.reduce((a, g) => a + g.index!.count, 0), mat); boxes.forEach((b, i) => { const id = bm.addInstance(bm.addGeometry(gs[i])); bm.setMatrixAt(id, new THREE.Matrix4().makeTranslation(b.x, b.y, b.z)); }); bm.sortObjects = !q.has('nosort'); scene.add(bm); triangles = gs.reduce((a, g) => a + g.index!.count / 3, 0); }
else if (mode === 'instanced') { const g = geometry({ x: 0, y: 0, z: 0, hx: .5, hy: .5, hz: .5, deck: false, tint: 0 }); const im = new THREE.InstancedMesh(g, mat, boxes.length); boxes.forEach((b, i) => { im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(b.x, b.y, b.z), new THREE.Quaternion(), new THREE.Vector3(b.hx * 2, b.hy * 2, b.hz * 2))); im.setColorAt(i, TINT[b.tint]); }); im.frustumCulled = false; scene.add(im); triangles = boxes.length * 12; }
const makeMs = performance.now() - t0;
/** stand in the lane on level `s`, looking along `yaw` */
function stand(s: number, yaw: number, x = 0, z = 0): void { cam.position.set(x, s * gap + 1.9, z + 1.5); cam.lookAt(x + Math.sin(yaw) * 10, s * gap + 2.4 + (s % 3 - 1) * 1.5, z + 1.5 - Math.cos(yaw) * 10); cam.updateMatrixWorld(); }
stand(num('at', 5), num('yaw', .3)); renderer.render(scene, cam);

async function seen(): Promise<unknown> {
  // each cell in its own colour, no light, no smoothing: the cells whose colour is there are the cells that show
  const W = 640, H = phone ? 1390 : 360, rt = new THREE.RenderTarget(W, H, { samples: 0 }), flat = cells.map((_, i) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.color.setRGB(((i + 1) & 255) / 255, ((i + 1) >> 8) / 255, 0, THREE.LinearSRGBColorSpace); return m; });
  const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color(0); scene.fog = null; cells.forEach((c, i) => { c.material = flat[i]; }); const c2 = cam.clone(); c2.aspect = innerWidth / innerHeight; const out: any[] = [];
  for (let s = 1; s < LEVELS; s++) for (let y = 0; y < 6; y++) { stand(s, y * Math.PI / 3 + .1, (s % 3 - 1) * STEP, 0); // (a lane with or without a deck: as it comes)
    c2.position.copy(cam.position); c2.quaternion.copy(cam.quaternion); c2.updateMatrixWorld(); c2.updateProjectionMatrix(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c2.projectionMatrix, c2.matrixWorldInverse)); let inside = 0, tri = 0; for (const c of cells) if (fr.intersectsObject(c)) { inside++; tri += c.geometry.index!.count / 3; }
    renderer.setRenderTarget(rt); await renderer.renderAsync(scene, c2); const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H) as Uint8Array, count = new Map<number, number>(); for (let n = 0; n < px.length; n += 4) { const id = px[n] | px[n + 1] << 8; if (id) count.set(id - 1, (count.get(id - 1) ?? 0) + 1); }
    let big = 0, triSeen = 0, below = 0, above = 0; const lvl = Math.floor(cam.position.y / CELL); for (const [id, n] of count) { if (!cells[id]) continue; if (n > W * H * .0005) big++; triSeen += cells[id].geometry.index!.count / 3; const cy = Math.floor(cells[id].geometry.boundingSphere!.center.y / CELL); if (cy < lvl) below++; if (cy > lvl) above++; } out.push({ s, y, inside, tri, seen: count.size, big, triSeen, below, above }); }
  renderer.setRenderTarget(null); scene.background = bg; scene.fog = fog; cells.forEach((c) => { c.material = mat; }); const mean = (k: string): number => +(out.reduce((a, r) => a + r[k], 0) / out.length).toFixed(1), most = (k: string): number => Math.max(...out.map((r) => r[k]));
  return { cells: cells.length, views: out.length, mean: { inFrustum: mean('inside'), seen: mean('seen'), big: mean('big'), tri: mean('tri'), triSeen: mean('triSeen'), below: mean('below'), above: mean('above') }, most: { inFrustum: most('inside'), seen: most('seen'), big: most('big'), tri: most('tri'), triSeen: most('triSeen') } };
}
const log: { cpu: number; dt: number }[] = []; let last = performance.now(), a = 0;
function frame(now: number): void { requestAnimationFrame(frame); const dt = now - last; last = now; if (q.has('still')) return; a += .004; stand(num('at', 5), .3 + a); const t = performance.now(); renderer.render(scene, cam); log.push({ cpu: performance.now() - t, dt }); if (log.length % 20 === 0) void renderer.resolveTimestampsAsync(THREE.TimestampQuery.RENDER); }
requestAnimationFrame(frame);
Object.assign(window, { demo: { seen, log, look(s: number, y: number) { stand(s, y); renderer.render(scene, cam); }, info: () => ({ mode, boxes: boxes.length, cells: byCell.size, triangles, makeMs: Math.round(makeMs), draws: renderer.info.render.drawCalls, drawn: renderer.info.render.triangles, gpuMs: renderer.info.render.timestamp, geoMB: renderer.info.memory, gpu: !!(renderer.backend as any).isWebGPUBackend }) } });
document.title = 'ready';
