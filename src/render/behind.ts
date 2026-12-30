// What stands behind a house costs nothing. three draws whatever lies in the lens's direction, and in a city most of that is behind something: in Dragon Gate Square
// 143 of 250 things and half of all triangles (23 December 2026). Nobody has to say what hides what: a small picture of how far one sees (160 x 90, the farthest
// of the pixels in each cell) is worked out on the graphics chip from the picture's own depth and read back, and the box round every thing is held against it.
//
// The answer is two or three pictures old. So:
// - a thing goes only after it was hidden in several answers in a row, and comes back with the first in which it isn't;
// - round a box more is looked at the faster he goes, for past a near corner much comes into sight at once; after a jump of the lens nothing is hidden;
// - what lies outside that older picture comes back as soon as the lens turns to it.
// What moves, bends or keeps itself out of three's own test (frustumCulled false: smoke, cloth, people) is always drawn, and so is everything in the sun's shadow,
// in mirrors, and while shaders are made. What moves but never leaves its place (trays on an endless rope) can say so: `staysIn`. A thing is drawn before it is ever hidden, so its shader is there when it comes back.
import * as THREE from 'three/webgpu';

const W = 160, H = 90, /** cells of the coarse one along a side of one */ BY = 4, CW = W / BY, CH = Math.ceil(H / BY);
const /** answers in a row until it goes */ SURE = 6, /** what is seen is asked again every so many answers */ TURNS = 5, /** pictures it was drawn in before it may go */ MET = 4, /** boxes worked out in one answer at the most */ BOXES = 3;
const /** m round every box */ ROUND = 0.2, /** m from the lens to the corner past which something comes into sight, and more of it for who flies fast */ CORNER = 3, OPEN = 15, /** cells more round a box, at the most */ MOST = 20, /** pictures an answer is old, at the most */ OLD = 4, /** m the lens may go in a picture */ JUMP = 1.5, /** radians it may have turned till one asks what has come in at the side */ TURN = 0.004, /** and at the most */ SWUNG = 0.6, /** m: a box is halved down to this */ PART = 3, /** halves of one box, at the most */ PARTS = 700;

const /** GPUTextureUsage.TEXTURE_BINDING: only such a depth can be read */ READ = 4;
const /** GPUBufferUsage and GPUMapMode, whose names the types don't know */ USE = { read: 1, from: 4, to: 8, storage: 128 };
/** `many`: that depth has several samples in a pixel, as on a phone: the first one says enough, for a cell looks at some fifty of them */ const CODE = (many: boolean): string => /* wgsl */ `
@group(0) @binding(0) var deep: ${many ? 'texture_depth_multisampled_2d' : 'texture_depth_2d'};
@group(0) @binding(1) var<storage, read_write> far: array<f32>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= ${W}u || id.y >= ${H}u) { return; }
  let size = textureDimensions(deep); let low = id.xy * size / vec2u(${W}u, ${H}u); let high = min(size, ((id.xy + 1u) * size + vec2u(${W - 1}u, ${H - 1}u)) / vec2u(${W}u, ${H}u));
  var most = 0.0; for (var y = low.y; y < high.y; y++) { for (var x = low.x; x < high.x; x++) { most = max(most, textureLoad(deep, vec2u(x, y), 0)); } }
  far[id.y * ${W}u + id.x] = most;
}`;

/** One thing, or one piece of a batch: its box in the city and what the answers said of it */
export interface Asked { box: Float64Array; /** the part of it that was seen */ by: Float64Array; /** where it stood when the box was worked out */ at: Float64Array; ready: boolean; /** answers in a row in which it was hidden */ row: number; hidden: boolean }
interface Thing extends Asked { o: THREE.Mesh; material: THREE.Material; version: number; drawn: number; last: number; geometry: number; /** of an instanced mesh: the state of its places */ places: number; /** how often they changed */ lively: number; pieces: (Asked & { of: unknown })[] | null }
const placesOf = (o: THREE.Mesh): number => { const m = o as THREE.InstancedMesh; return m.isInstancedMesh ? m.count * 1e6 + m.instanceMatrix.version : 0; };
interface Batch extends THREE.Mesh { isBatchedMesh?: boolean; perObjectFrustumCulled: boolean; _instanceInfo: { visible: boolean; active: boolean; geometryIndex: number }[]; _geometryInfo: { boundingBox: THREE.Box3 | null; start: number; count: number; indexStart: number; indexCount: number }[]; getBoundingBoxAt(n: number, to: THREE.Box3): THREE.Box3 | null; getMatrixAt(n: number, to: THREE.Matrix4): THREE.Matrix4; _matricesTexture: unknown; _updateDrawParameters(camera: THREE.Camera, ...rest: unknown[]): void }

const asked = (): Asked => ({ box: new Float64Array(6), by: new Float64Array(6), at: new Float64Array(16), ready: false, row: 0, hidden: false });

/** How far one saw, in cells, and through which lens */
export class Seen {
  readonly far = new Float32Array(W * H).fill(1); private readonly coarse = new Float32Array(CW * CH).fill(1); readonly lens = new THREE.Matrix4(); readonly eye = new THREE.Vector3(); readonly ahead = new THREE.Vector3();
  takes(far: Float32Array): void {
    this.far.set(far); this.coarse.fill(0);
    for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, n++) { const c = Math.floor(y / BY) * CW + Math.floor(x / BY); if (far[n]! > this.coarse[c]!) this.coarse[c] = far[n]!; }
  }
  private left = 0; private round = 1; private by: Float64Array | null = null; /** the lens of now, if it has turned since */ private now: ArrayLike<number> | null = null; private wide = 1;
  /** Is all of this box (low x, y, z, high x, y, z) behind something, with so many cells round it? A hall under the square reaches from under his feet to far away: what can't be told
   *  of the whole is asked of its halves. Of what lies outside that picture nothing is known; it only matters if the lens has turned to it (`now`: its matrix, and how much wider it is taken) */
  hides(b: ArrayLike<number>, round = 1, now: ArrayLike<number> | null = null, wide = 1, /** the part of it that was seen the last time: asked first, and written here */ by: Float64Array | null = null): boolean {
    this.left = PARTS; this.round = round; this.now = now; this.wide = wide; this.by = by; if (by && by[0]! < by[3]! && !this.one(by[0]!, by[1]!, by[2]!, by[3]!, by[4]!, by[5]!)) return false; return this.part(b[0]! - ROUND, b[1]! - ROUND, b[2]! - ROUND, b[3]! + ROUND, b[4]! + ROUND, b[5]! + ROUND);
  }
  private part(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    if (this.left-- <= 0) return false; const is = this.one(x0, y0, z0, x1, y1, z1); if (is) return true;
    const x = x1 - x0, y = y1 - y0, z = z1 - z0; if (x <= PART && y <= PART && z <= PART) { const { by } = this; if (by) { by[0] = x0; by[1] = y0; by[2] = z0; by[3] = x1; by[4] = y1; by[5] = z1; } return false; }
    if (x >= y && x >= z) { const m = (x0 + x1) / 2; return this.part(x0, y0, z0, m, y1, z1) && this.part(m, y0, z0, x1, y1, z1); }
    if (y >= z) { const m = (y0 + y1) / 2; return this.part(x0, y0, z0, x1, m, z1) && this.part(x0, m, z0, x1, y1, z1); }
    const m = (z0 + z1) / 2; return this.part(x0, y0, z0, x1, y1, m) && this.part(x0, y0, m, x1, y1, z1);
  }
  private one(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    if (!corners(this.lens.elements, ax, ay, az, bx, by, bz, 1)) return false;
    const [x0, y0, x1, y1, near, front] = RECT as unknown as [number, number, number, number, number, number], all = front > 0 && x0 < 1 && x1 > -1 && y0 < 1 && y1 > -1, out = !all || x0 < -1 || x1 > 1 || y0 < -1 || y1 > 1, { round } = this;
    if (all) {
      const a = cell(Math.floor((x0 + 1) / 2 * W) - round, W), b = cell(Math.floor((x1 + 1) / 2 * W) + round, W), c = cell(Math.floor((1 - y1) / 2 * H) - round, H), d = cell(Math.floor((1 - y0) / 2 * H) + round, H), i1 = b >> 2, j1 = d >> 2;
      for (let j = c >> 2; j <= j1; j++) for (let i = a >> 2; i <= i1; i++) {
        if (this.coarse[j * CW + i]! < near) continue;
        for (let y = Math.max(c, j * BY), y9 = Math.min(d, j * BY + BY - 1); y <= y9; y++) for (let x = Math.max(a, i * BY), x9 = Math.min(b, i * BY + BY - 1); x <= x9; x++) if (this.far[y * W + x]! >= near) return false;
      }
    }
    if (!out || !this.now) return true; const { wide } = this; if (!corners(this.now, ax, ay, az, bx, by, bz, wide)) return false; return !(RECT[5]! > 0 && RECT[0]! < wide && RECT[2]! > -wide && RECT[1]! < wide && RECT[3]! > -wide);
  }
}
/** where a box lies in the picture: low x, y, high x, y, how near its nearest corner is, and how far before the lens its farthest */
const RECT = new Float64Array(6), cell = (v: number, n: number): number => Math.max(0, Math.min(n - 1, v));
/** False: it reaches through the lens's own plane, and nothing can be said of all of it. What lies wholly behind the lens or beside the picture has RECT[5] = 0 */
function corners(e: ArrayLike<number>, ax: number, ay: number, az: number, bx: number, by: number, bz: number, wide: number): boolean {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, near = Infinity, before = 0, left = 0, right = 0, under = 0, over = 0;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? bx : ax, y = i & 2 ? by : ay, z = i & 4 ? bz : az, w = e[3]! * x + e[7]! * y + e[11]! * z + e[15]!, cx = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, cy = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!;
    if (cx < -w * wide) left++; if (cx > w * wide) right++; if (cy < -w * wide) under++; if (cy > w * wide) over++; if (w < 0.11) continue; before++;
    const px = cx / w, py = cy / w, pz = (e[2]! * x + e[6]! * y + e[10]! * z + e[14]!) / w;
    if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (pz < near) near = pz;
  }
  RECT[0] = x0; RECT[1] = y0; RECT[2] = x1; RECT[3] = y1; RECT[4] = near; RECT[5] = before; if (left === 8 || right === 8 || under === 8 || over === 8) RECT[5] = 0; return RECT[5] === 0 || before === 8;
}

/** Is somebody who stands there (feet, m) behind something? For a crowd: three draws all who look alike as one thing, however far apart they are. Asked by a phone (crowd/view.ts); nobody: it can't be told here */
export const FOLK: { hides: ((x: number, y: number, z: number) => boolean) | null } = { hides: null };
const /** m to either side of somebody, and over the ground: an umbrella, or a load on a pole */ ARMS = 0.7, TALL = 2.4, /** radians a picture: whoever turns faster than this is told nothing */ FAST = 0.02;

type Draws = (object: THREE.Object3D, scene: unknown, camera: unknown, geometry: unknown, material: THREE.Material, ...rest: unknown[]) => void;
interface Inner { renderObject: Draws; _compilationPromises: unknown; getRenderTarget(): unknown; backend: { isWebGPUBackend?: boolean; device?: GPUDevice; get(t: unknown): { texture?: GPUTexture } } }

export class Behind {
  /** drawn all the same, for whoever compares */ off = false;
  /** what the last picture asked for and what of it was hidden */ readonly told = { asked: 0, hidden: 0, pieces: 0, ms: 0, /** ms of the last tests that had a new answer */ last: 0 };
  private readonly things = new Map<THREE.Object3D, Thing>(); private readonly seen = new Seen(); private has = false; private fresh = false; private tested = false; /** something was asked for this picture, so it is drawn */ private drew = false; private turn = 0; private picture = 0; private jumped = true; /** m from where the last answer was taken: further on it says nothing */ private holds = 0; private speed = 0; private swing = 0; private readonly way = new THREE.Vector3(); private readonly lens = new THREE.Matrix4(); private readonly before = new THREE.Vector3();
  private readonly undo: () => void; private readonly batches = new Set<Batch>(); private ended = false;
  private gpu: { device: GPUDevice; pipelines: [one: GPUComputePipeline | null, many: GPUComputePipeline | null]; out: GPUBuffer; of: GPUTexture | null; group: GPUBindGroup | null; free: { buffer: GPUBuffer; lens: THREE.Matrix4; eye: THREE.Vector3; ahead: THREE.Vector3 }[] } | null = null;

  constructor(renderer: THREE.WebGPURenderer, private readonly camera: THREE.PerspectiveCamera, /** the pass whose depth is read, and in which things are left out */ private readonly pass: () => { renderTarget: THREE.RenderTarget } | null | undefined) {
    const r = this.r = renderer as unknown as Inner, was = r.renderObject, { device } = r.backend; this.undo = () => { r.renderObject = was; };
    if (!r.backend.isWebGPUBackend || !device) { this.ended = true; return; }
    const size = W * H * 4;
    this.gpu = { device, pipelines: [null, null], out: device.createBuffer({ label: 'behind', size, usage: USE.storage | USE.from }), of: null, group: null,
      free: [0, 1, 2].map((i) => ({ buffer: device.createBuffer({ label: `behind ${i}`, size, usage: USE.read | USE.to }), lens: new THREE.Matrix4(), eye: new THREE.Vector3(), ahead: new THREE.Vector3() })) };
    FOLK.hides = this.folk;
    const own = this; r.renderObject = function (object, scene, camera, geometry, material, ...rest) { if (camera === own.camera && (object as THREE.Mesh).isMesh && own.hides(object as THREE.Mesh, material)) return; was.call(this, object, scene, camera, geometry, material, ...rest); };
  }
  private readonly r: Inner; /** cells round a box, as the last answer was judged */ private round = 1; private readonly body = new Float64Array(6);
  private readonly folk = (x: number, y: number, z: number): boolean => {
    if (!this.has || this.off || this.ended || this.jumped || this.swing > FAST) return false; const { body, camera } = this; body[0] = x - ARMS; body[1] = y; body[2] = z - ARMS; body[3] = x + ARMS; body[4] = y + TALL; body[5] = z + ARMS;
    return this.seen.hides(body, this.round + 1, this.lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, 1.2);
  };

  /** once a picture, after it was drawn: how far one saw in it is worked out and sent for */
  looks(): void {
    /* (stills and tools take several steps of the game for one picture that is drawn. In the others the depth is still that of an older lens, and nothing is asked: they don't count) */ const { drew } = this; this.drew = this.tested = false; if (!drew) return;
    if (++this.picture % 30 === 0) this.forgets(); const { gpu, camera } = this, target = this.pass()?.renderTarget; if (this.ended || !gpu || !target?.depthTexture) return;
    const from = gpu.free.pop(); if (!from) return; const { texture } = this.r.backend.get(target.depthTexture); if (!texture || !(texture.usage & READ)) { gpu.free.push(from); return; }
    const many = texture.sampleCount > 1, pipeline = gpu.pipelines[many ? 1 : 0] ??= gpu.device.createComputePipeline({ label: 'behind', layout: 'auto', compute: { module: gpu.device.createShaderModule({ label: 'behind', code: CODE(many) }), entryPoint: 'main' } });
    if (gpu.of !== texture) { gpu.of = texture; gpu.group = gpu.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: texture.createView({ aspect: 'depth-only' }) }, { binding: 1, resource: { buffer: gpu.out } }] }); }
    from.lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); from.eye.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(from.ahead);
    const to = gpu.device.createCommandEncoder({ label: 'behind' }), pass = to.beginComputePass({ label: 'behind' }); pass.setPipeline(pipeline); pass.setBindGroup(0, gpu.group); pass.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8)); pass.end(); to.copyBufferToBuffer(gpu.out, 0, from.buffer, 0, W * H * 4); gpu.device.queue.submit([to.finish()]);
    from.buffer.mapAsync(USE.read).then(() => { if (this.ended) return; this.seen.takes(new Float32Array(from.buffer.getMappedRange())); from.buffer.unmap(); this.seen.lens.copy(from.lens); this.seen.eye.copy(from.eye); this.seen.ahead.copy(from.ahead); this.has = this.fresh = true; gpu.free.push(from); }, () => { /* (the card was lost, or it has ended) */ });
  }

  /** is it left out of the picture that is being drawn */
  private hides(o: THREE.Mesh, material: THREE.Material): boolean {
    const { r } = this; if (r._compilationPromises || r.getRenderTarget() !== this.pass()?.renderTarget) return false; this.drew = true; /* (without a first answer nothing is hidden, so nothing is noted either) */ if (!this.has || this.off) return false;
    if (!this.tested) try { this.tests(); } catch (e) { /* (better all of it drawn than no picture) */ console.error('what is hidden is drawn from now on:', e); this.off = true; return false; }
    // A kite flies all the way home with the same matrix and geometry.
    // Only its points move. Three tests its live sphere, but a cached box
    // could still describe its first flight high above the street.
    const points = o.geometry.attributes.position;
    if (points && ('isInterleavedBufferAttribute' in points ? points.data : points).usage !== THREE.StaticDrawUsage &&
        !o.userData.room && !(o as unknown as Batch).isBatchedMesh) return false;
    let t = this.things.get(o); if (!t) { if (!this.may(o, material)) return false; this.things.set(o, t = { ...asked(), o, material, version: material.version, drawn: 0, last: 0, geometry: -1, places: -1, lively: 0, pieces: (o as unknown as Batch).isBatchedMesh ? [] : null }); if (t.pieces) this.wraps(o as unknown as Batch, t.pieces); }
    t.last = this.picture; if (t.material !== material || t.version !== material.version) { t.material = material; t.version = material.version; t.drawn = 0; }
    // A thing may return from outside the lens before tests() asks again.
    // An answer for its old shape or position cannot hide it here.
    if (t.hidden && !t.pieces && !o.userData.room && (t.geometry !== o.geometry.id || t.places !== placesOf(o) || !same(t.at, o.matrixWorld.elements))) {
      t.hidden = false;
      t.row = 0;
    }
    this.told.asked++; if (t.drawn < MET || !(t.pieces || o.frustumCulled) || !this.gone(t)) { t.drawn++; return false; } this.told.hidden++; return true;
  }
  private gone(t: Asked): boolean { return t.hidden && !this.jumped; }
  private may(o: THREE.Mesh, material: THREE.Material): boolean {
    const b = o as unknown as Batch; if ((o as THREE.SkinnedMesh).isSkinnedMesh || o.morphTargetInfluences?.length || material.depthTest === false) return false;
    return b.isBatchedMesh ? b.perObjectFrustumCulled : o.frustumCulled && o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender;
  }
  /** the pieces of a batch are picked out one by one, for this lens only */
  private wraps(b: Batch, pieces: NonNullable<Thing['pieces']>): void {
    if (this.batches.has(b)) return; this.batches.add(b); const own = this, was = Object.getPrototypeOf(b)._updateDrawParameters as Batch['_updateDrawParameters'], out: { visible: boolean }[] = [];
    b._updateDrawParameters = function (camera, ...rest) {
      if (camera !== own.camera || own.off || own.ended) { was.call(this, camera, ...rest); return; }
      const all = this._instanceInfo; for (let i = 0; i < pieces.length; i++) { const p = pieces[i], q = all[i]; if (p && q && q.active && q.visible && p.of === this._geometryInfo[q.geometryIndex]?.boundingBox && own.gone(p)) { q.visible = false; out.push(q); } }
      own.told.pieces += out.length; try { was.call(this, camera, ...rest); } finally { for (const q of out) q.visible = true; out.length = 0; }
    };
  }

  /** before the first thing of a picture: the newest answer, for all that is hidden and some of the rest */
  private tests(): void {
    this.tested = true; const t0 = performance.now(), { camera, seen, told } = this, eye = V.setFromMatrixPosition(camera.matrixWorld); told.asked = told.hidden = told.pieces = 0;
    this.speed = Math.max(this.speed * 0.85, eye.distanceTo(this.before)); this.before.copy(eye); const ahead = camera.getWorldDirection(A), turned = ahead.angleTo(seen.ahead); this.swing = Math.max(this.swing * 0.8, ahead.angleTo(this.way)); this.way.copy(ahead); const gone = eye.distanceTo(seen.eye), cells = (H / 2) * camera.projectionMatrix.elements[5]! / (CORNER + this.speed * OPEN), late = (): boolean => !this.has || gone > this.holds || this.speed > JUMP || turned > SWUNG;
    /* (the more he moves the more is looked at round a box, and so far that answer holds) */ if (this.fresh) this.holds = Math.max(0.025, Math.min(this.speed * OLD, MOST / cells)); this.jumped = late();
    if (this.fresh && !this.jumped) {
      this.fresh = false; this.turn = (this.turn + 1) % TURNS; let left = BOXES, n = 0; const round = Math.max(1, Math.ceil(this.holds * cells)), now = turned > TURN || this.swing > TURN ? this.lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements : null, wide = 1 + this.swing * 2.5 * camera.projectionMatrix.elements[5]!; this.round = round;
      /* (as long as the lens stands still, what is hidden is asked every other time) */ const still = this.speed < 0.002 && this.swing < 0.0005 && this.turn % 2 === 1, judge = (q: Asked): void => { if (q.ready && seen.hides(q.box, round, now, wide, q.by)) { if (++q.row >= SURE) q.hidden = true; } else { q.row = 0; q.hidden = false; } };
      for (const t of this.things.values()) {
        /* (it isn't in the scene just now) */ if (t.last < this.picture - 2) continue; const { o, pieces } = t; if (pieces && !(o as unknown as Batch)._matricesTexture) { /* its buffers were given up */ this.things.delete(o); this.unwraps(o); continue; }
        if (!pieces) { if (t.row ? still && t.hidden : n++ % TURNS !== this.turn) continue; if (left > 0 || t.ready) left -= this.stands(t); judge(t); continue; }
        const b = o as unknown as Batch, all = b._instanceInfo; let some = false, any = false;
        for (let i = 0; i < all.length; i++) {
          const q = all[i]!; if (!q.active || !q.visible) { const p = pieces[i]; if (p) { p.row = 0; p.hidden = false; } continue; }
          const p = pieces[i] ??= { ...asked(), of: null }; any = true; if (p.row ? !(still && p.hidden) : n++ % TURNS === this.turn) { if (left > 0 || p.ready) left -= this.piece(b, q.geometryIndex, i, p); judge(p); } if (!this.gone(p) || p.of !== b._geometryInfo[q.geometryIndex]!.boundingBox) some = true;
        }
        t.hidden = any && !some;
      }
      told.last = performance.now() - t0;
    }
    told.ms = performance.now() - t0;
  }
  /** A street behind the camera is useful when he turns back. Once it
   * leaves the scene even one stall here holds its whole district. */
  private forgets(): void {
    for (const t of this.things.values()) {
      if (t.last >= this.picture - 600 && !(t.pieces && !(t.o as unknown as Batch)._matricesTexture)) {
        if (t.last >= this.picture - 2) continue;
        let top: THREE.Object3D = t.o;
        while (top.parent) top = top.parent;
        if ((top as THREE.Scene).isScene) continue;
      }
      this.things.delete(t.o);
      this.unwraps(t.o);
    }
  }
  private unwraps(o: THREE.Object3D): void { const b = o as unknown as Batch; if (this.batches.delete(b)) delete (b as { _updateDrawParameters?: unknown })._updateDrawParameters; }
  /** Its box, if it isn't known or no longer right; 1 if that took work. What was moved since is seen for now */
  private stands(t: Thing): number {
    const room = t.o.userData.room as THREE.Box3 | undefined; if (room) { if (!t.ready) t.ready = put(t.box, BOX.copy(room).applyMatrix4(t.o.matrixWorld)); return 0; }
    const { o, at } = t, g = o.geometry, m = o as THREE.InstancedMesh, places = placesOf(o), unchanged = t.geometry === g.id && t.places === places;
    if (t.ready && unchanged && same(at, o.matrixWorld.elements)) return 0;
    if (t.ready && t.places !== places && ++t.lively > 8) { t.ready = false; t.places = places; return 0; } if (t.lively > 8) { t.ready = false; return 0; }
    const known = unchanged && !!(m.isInstancedMesh ? m.boundingBox : g.boundingBox); t.geometry = g.id; t.places = places; t.by.fill(0); t.row = 0; t.hidden = false; keep(at, o.matrixWorld.elements);
    if (!g.boundingBox && !bounds(g)) { t.ready = false; return 0; }
    if (m.isInstancedMesh) { if (!known) m.computeBoundingBox(); BOX.copy(m.boundingBox!); } else BOX.copy(g.boundingBox!);
    t.ready = put(t.box, BOX.applyMatrix4(o.matrixWorld)); return known ? 0 : 1;
  }
  private piece(b: Batch, geometry: number, i: number, p: Asked & { of: unknown }): number {
    const info = b._geometryInfo[geometry]!; b.getMatrixAt(i, M).premultiply(b.matrixWorld); if (p.ready && p.of === info.boundingBox && info.boundingBox && same(p.at, M.elements)) return 0;
    p.ready = p.hidden = false; p.of = null; p.by.fill(0); p.row = 0;
    const known = info.boundingBox;
    if (known) BOX.copy(known);
    else {
      // A batch may have released either list already. If this one
      // piece has no box, leave it visible and keep testing the rest.
      const { index, attributes } = b.geometry;
      if (!attributes.position?.array.length || (index && !index.array.length)) return 0;
      const { start, count } = info;
      try {
        // All of it, including the part not drawn from this far away.
        if (index) { info.start = info.indexStart; info.count = info.indexCount; }
        if (!b.getBoundingBoxAt(geometry, BOX)) return 0;
      } finally { info.start = start; info.count = count; }
    }
    p.of = info.boundingBox; keep(p.at, M.elements); p.ready = put(p.box, BOX.applyMatrix4(M)); return known ? 0 : 1;
  }

  dispose(): void { if (FOLK.hides === this.folk) FOLK.hides = null; if (this.ended && !this.gpu) return; this.ended = true; this.undo(); for (const b of [...this.batches]) this.unwraps(b); this.things.clear(); const { gpu } = this; if (gpu) { gpu.out.destroy(); for (const f of gpu.free) f.buffer.destroy(); } this.gpu = null; }
}

/** Many of one shape that are always on their way and never leave this room (in the mesh's own space): it is asked for as a whole, by three's own test and here */
export function staysIn(mesh: THREE.InstancedMesh, room: THREE.Box3): void { mesh.userData.room = mesh.boundingBox = room; mesh.boundingSphere = room.getBoundingSphere(new THREE.Sphere()); mesh.frustumCulled = true; }

const V = new THREE.Vector3(), A = new THREE.Vector3(), M = new THREE.Matrix4(), BOX = new THREE.Box3();
/** shapes of which nothing can be said, so they are always drawn */
const BROKEN = new WeakSet<THREE.BufferGeometry>();
/** Its box, worked out here: three's own writes an error to the console if a corner is no number, and the check before a new version goes out stops at any error. And here every corner is none
 *  once a shape is on the graphics card, for its lists are given back then (src/draw/uploaded.ts). The ball round it is still known: the box round that is a little large, and right. False: it has none */
export function bounds(g: THREE.BufferGeometry): boolean {
  if (BROKEN.has(g)) return false; const at = g.attributes.position, box = new THREE.Box3(), ball = g.boundingSphere; let fine = !!at?.array.length && at.count > 0;
  if (at) for (let i = 0; i < at.count && fine; i++) { V.set(at.getX(i), at.getY(i), at.getZ(i)); fine = Number.isFinite(V.x + V.y + V.z); box.expandByPoint(V); }
  if (!fine && ball && ball.radius > 0 && Number.isFinite(ball.radius + ball.center.x + ball.center.y + ball.center.z)) { ball.getBoundingBox(box); fine = true; }
  if (fine) g.boundingBox = box; else BROKEN.add(g); return fine;
}
const same = (a: Float64Array, e: readonly number[]): boolean => { for (let i = 0; i < 16; i++) if (Math.abs(a[i]! - e[i]!) > 1e-4) return false; return true; };
const keep = (a: Float64Array, e: readonly number[]): void => { for (let i = 0; i < 16; i++) a[i] = e[i]!; };
const put = (to: Float64Array, { min, max }: THREE.Box3): boolean => { to[0] = min.x; to[1] = min.y; to[2] = min.z; to[3] = max.x; to[4] = max.y; to[5] = max.z; return to.every(Number.isFinite) && min.x <= max.x; };
