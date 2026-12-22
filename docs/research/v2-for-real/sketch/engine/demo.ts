// Throwaway: blow the feet off a tower that carries a street and a bridge, and see what one shared structural graph drops.
// The physics world, the hero and the rescue are the game's own classes.
import * as THREE from 'three/webgpu';
import RAPIER from '@dimforge/rapier3d-compat';
import { Mover, type Controls } from './repo/src/actors/mover';
import { G_DEBRIS, G_PLATFORM, G_WORLD, groups, Physics } from './repo/src/core/physics';
import { Place } from './repo/src/core/place';
import { Rescue } from './repo/src/core/rescue';
import { furnish, type Inside } from './rooms';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { compile, solve, touched, type Building, type Plan, type Span } from './graph';

const q = new URLSearchParams(location.search), phone = q.get('tier') === 'phone', num = (k: string, or: number) => Number(q.get(k) ?? or);
/** the two budgets. `awake`: bodies moving at once; past it, what falls comes down in bigger lumps, never not at all */
const BUDGET = { awake: num('awake', phone ? 60 : 260), spawn: num('spawn', phone ? 6 : 24), crush: num('crush', phone ? 2 : 8), keep: num('keep', phone ? 220 : 1400), lump: num('lump', phone ? 3 : 2), shards: num('shards', phone ? 0 : 1) };
const GRAVITY = 0.6; // of the world's 30 m/s²

// ---- the plan
const N = num('city', 0), buildings: Building[] = [
  { id: 'row', foot: [-15, -10, 15, 10], on: 'ground', storeys: 8, mat: 'concrete', doors: [{ street: 'high street' }] },
  { id: 'head', foot: [-15, -10, 0, 10], on: 'roof:row', storeys: 8, mat: 'concrete' },
  { id: 'neighbour', foot: [35, -10, 55, 10], on: 'ground', storeys: 14, mat: 'concrete' },
];
if (!q.has('nofloat')) buildings.push({ id: 'cloud', foot: [-50, -5, -35, 10], on: 'air:24', storeys: 4, mat: 'brick' });
const spans: Span[] = [{ id: 'bridge', from: 'row@roof', to: 'neighbour@7', axis: 'x', at: 2.5, wide: 5, mat: 'steel' }];
for (let n = 0; n < N; n++) { const i = n % 12, k = Math.floor(n / 12); buildings.push({ id: `h${n}`, foot: [-170 + i * 30, -50 - k * 30, -150 + i * 30, -30 - k * 30], on: 'ground', storeys: 8 + (n * 7) % 16, mat: 'concrete' }); }
const plan: Plan = { ground: () => 0, buildings, spans, lifts: [], streets: [{ id: 'high street', line: [[0, 0], [15, 0]], wide: 20, on: 'roof:row' }] };
const t0 = performance.now(), { graph: g, faults } = compile(plan, true), compileMs = performance.now() - t0, P = g.pieces, nP = P.length;

// ---- what is drawn: a whole house is one box; a house that was hit is its pre-cut parts
const isGl = q.has('gl'), renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: isGl, trackTimestamp: q.has('gpu') });
await renderer.init();
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 2 : 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9bccb); scene.fog = new THREE.Fog(0xa9bccb, 90, 420);
const cam = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 74 : 52, innerWidth / innerHeight, .1, 900);
const view = (q.get('cam') ?? '20,34,92,4,22,0').split(',').map(Number); cam.position.set(view[0], view[1], view[2]); cam.lookAt(view[3], view[4], view[5]);
const sun = new THREE.DirectionalLight(0xfff0d8, 3.4); sun.position.set(60, 110, 70); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 300 }); sun.shadow.normalBias = .1;
scene.add(sun, new THREE.HemisphereLight(0xcfe2f2, 0x6a5f52, 1.5));
function facade(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#d9d2c5'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#8b8377'; x.fillRect(0, 0, 256, 14); x.fillRect(0, 0, 7, 256); x.fillRect(249, 0, 7, 256);
  for (const u of [34, 142]) { x.fillStyle = '#5a5650'; x.fillRect(u - 5, 62, 90, 122); x.fillStyle = '#26343e'; x.fillRect(u, 67, 80, 112); x.fillStyle = '#ffd27a'; x.fillRect(u + (u > 100 ? 4 : 44), 72, 32, 48); x.fillStyle = '#6f6a63'; x.fillRect(u - 8, 184, 96, 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const wallMat = new THREE.MeshStandardNodeMaterial({ map: facade(), roughness: .9 }), slabMat = new THREE.MeshStandardNodeMaterial({ color: 0x9c968c, roughness: .95 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x77736c, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
const TINT = [0xffffff, 0xe9c7a4, 0xb9d4d0, 0xe8b9a6, 0xd9dcae].map((h) => new THREE.Color(h)), owners = [...g.owners.keys()], tintOf = (o: string) => TINT[owners.indexOf(o) % TINT.length];
/** one house as one box, its storeys and bays in the texture's repeat */
const whole = new Map<string, THREE.Mesh>();
for (const [o, ids] of g.owners) {
  const b = new THREE.Box3(); for (const i of ids) { const p = P[i]; b.expandByPoint(new THREE.Vector3(p.x - p.hx, p.y - p.hy, p.z - p.hz)); b.expandByPoint(new THREE.Vector3(p.x + p.hx, p.y + p.hy, p.z + p.hz)); }
  const s = b.getSize(new THREE.Vector3()), geo = new THREE.BoxGeometry(s.x, s.y, s.z), uv = geo.attributes.uv; const bay = P[ids[0]].kind === 'bay';
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const n = f * 4 + v, top = f === 2 || f === 3; uv.setXY(n, top || !bay ? .02 : uv.getX(n) * (f < 2 ? s.z : s.x) / 5, top || !bay ? .5 : uv.getY(n) * s.y / 3.5); }
  const m = wallMat.clone(); m.color = tintOf(o).clone(); const mesh = new THREE.Mesh(geo, bay ? m : slabMat); mesh.position.copy(b.getCenter(new THREE.Vector3())); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); whole.set(o, mesh);
}
// parts: a floor plate, a column, and a wall for each side that looks out
interface Part { pitch?: number; in?: boolean; piece: number; slot: number; wall: boolean; x: number; y: number; z: number; hx: number; hy: number; hz: number; body: Body | null; gone: boolean }
const partsOf: Part[][] = []; let slabs = 0, walls = 0; const MAXP = num('parts', 9000);
const slabMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), slabMat, MAXP), wallGeo = new THREE.BoxGeometry(1, 1, 1), wallMesh = new THREE.InstancedMesh(wallGeo, wallMat, MAXP);
for (const m of [slabMesh, wallMesh]) { m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (q.has('dyn')) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3).fill(1), 3); scene.add(m); }
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const free: { slab: number[]; wall: number[] } = { slab: [], wall: [] };
function cut(i: number): Part[] {
  if (partsOf[i]) return partsOf[i];
  const p = P[i], out: Part[] = [], put = (wall: boolean, x: number, y: number, z: number, hx: number, hy: number, hz: number): void => {
    const slot = (wall ? free.wall : free.slab).pop() ?? (wall ? walls++ : slabs++); if (slot >= MAXP) return;
    const mesh = wall ? wallMesh : slabMesh; mesh.count = Math.max(mesh.count, slot + 1); mesh.setColorAt(slot, wall ? tintOf(p.owner) : WHITE); out.push({ piece: i, slot, wall, x, y, z, hx, hy, hz, body: null, gone: false });
  };
  if (p.kind === 'bay' && q.has('inside')) { // its rooms, made as it opens: the plate and what stands on it, the column, the outer walls
    put(false, 0, -.15, 0, .3, p.hy - .16, .3); let l = made.get(p.owner + p.s); if (!l) made.set(p.owner + p.s, l = furnish(g, p.owner, insideOf(p.owner), p.s).parts);
    for (const a of l) { if (a.piece !== i || a.kind === 'door') continue; const x = a.x - p.x, y = a.y - p.y, z = a.z - p.z, outer = a.kind === 'wall' && ((p.side[0] < 0 && x > p.hx - .3) || (p.side[2] < 0 && x < -p.hx + .3) || (p.side[1] < 0 && z > p.hz - .3) || (p.side[3] < 0 && z < -p.hz + .3)); put(outer, x, y, z, a.hx, a.hy, a.hz); const o = out[out.length - 1]; o.pitch = a.pitch; if (!outer && a.kind !== 'plate') { o.in = true; slabMesh.setColorAt(o.slot, a.kind === 'thing' ? THING[(a.x * 7 | 0) & 3] : INNER); } }
    out.sort((a, b) => Number(!!a.in) - Number(!!b.in) || b.hx * b.hz - a.hx * a.hz);
  } else if (p.kind !== 'bay') put(false, 0, 0, 0, p.hx, p.hy, p.hz);
  else {
    put(false, 0, p.hy - .15, 0, p.hx - .02, .15, p.hz - .02); put(false, 0, -.15, 0, .3, p.hy - .16, .3);
    if (p.side[0] < 0) put(true, p.hx - .12, -.15, 0, .11, p.hy - .17, p.hz - .03); if (p.side[2] < 0) put(true, -p.hx + .12, -.15, 0, .11, p.hy - .17, p.hz - .03);
    if (p.side[1] < 0) put(true, 0, -.15, p.hz - .12, p.hx - .25, p.hy - .17, .11); if (p.side[3] < 0) put(true, 0, -.15, -p.hz + .12, p.hx - .25, p.hy - .17, .11);
  }
  partsOf[i] = out; return out;
}
const WHITE = new THREE.Color(0xffffff), INNER = new THREE.Color(0xbfd8c8), THING = [0xb5533c, 0x3f6f8f, 0xc79a3e, 0x6b4a34].map((h) => new THREE.Color(h)), made = new Map<string, ReturnType<typeof furnish>['parts']>();
function insideOf(o: string): Inside { let nx = 0, nz = 0; for (const n of g.owners.get(o)!) { nx = Math.max(nx, P[n].i); nz = Math.max(nz, P[n].k); } return { stair: [nx, 2], hall: 1, use: [{ from: 0, to: 1, is: 'shop' }], street: [{ storey: 0, bay: [0, 1], side: 2 }] }; }
const draw = (a: Part, at: THREE.Matrix4): void => { (a.wall ? wallMesh : slabMesh).setMatrixAt(a.slot, m5.copy(at).multiply(m4.compose(v3.set(a.x, a.y, a.z), a.pitch ? q4.setFromAxisAngle(XAX, a.pitch) : q4.identity(), s3.set(a.hx * 2, a.hy * 2, a.hz * 2)))); dirty = true; };
const XAX = new THREE.Vector3(1, 0, 0); let dirty = false;

// ---- physics: the game's own world
const phys = await Physics.create(), world = phys.world, place = new Place(phys, { solids: [{ x: 0, y: -1, z: 0, hx: 450, hy: 1, hz: 450, tone: 'floor' }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } });
const events = new RAPIER.EventQueue(true), dead = new Uint8Array(nP), falling = new Uint8Array(nP), pieceAt = new Map<number, number>(), bodyAt = new Map<number, Body>();
const wholeBody = new Map<string, RAPIER.RigidBody>(), hurt = new Map<string, { body: RAPIER.RigidBody; cols: Map<number, RAPIER.Collider> }>();
const boxOf = (o: string) => { const m = whole.get(o)!, b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); return { x: c.x, y: c.y, z: c.z, hx: s.x / 2, hy: s.y / 2, hz: s.z / 2 }; };
for (const o of owners) wholeBody.set(o, phys.addStatic([boxOf(o)]));
phys.refreshQueries();
let state = solve(g, dead);

interface Body { b: RAPIER.RigidBody; parts: Part[]; pieces: number[]; t: number; mass: number; level: 0 | 1 | 2; frozen: boolean; born: number }
const bodies = new Set<Body>(); let clock = 0, tickN = 0;
const awake = (): number => { let n = 0; for (const b of bodies) if (!b.frozen) n++; return n; };
const DYN = groups(G_PLATFORM | G_DEBRIS, 0xffff), STILL = groups(G_WORLD, 0xffff);

/** first blow: the house stops being one box and becomes its pieces, all still standing */
function open(o: string): void {
  if (hurt.has(o)) return;
  whole.get(o)!.visible = false; world.removeRigidBody(wholeBody.get(o)!); wholeBody.delete(o);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), cols = new Map<number, RAPIER.Collider>();
  for (const i of g.owners.get(o)!) { const p = P[i], c = world.createCollider(RAPIER.ColliderDesc.cuboid(p.hx - .02, p.hy - .01, p.hz - .02).setTranslation(p.x, p.y, p.z).setCollisionGroups(STILL), body); cols.set(i, c); pieceAt.set(c.handle, i); for (const a of cut(i)) draw(a, m5b.makeTranslation(p.x, p.y, p.z)); }
  hurt.set(o, { body, cols });
}
const m5b = new THREE.Matrix4();
function unpin(i: number): void { const h = hurt.get(P[i].owner), c = h?.cols.get(i); if (c) { pieceAt.delete(c.handle); world.removeCollider(c, false); h!.cols.delete(i); } }
function spawn(parts: Part[], pieces: number[], level: 0 | 1 | 2, from?: Body, kick?: THREE.Vector3): Body {
  // about the middle of what it is made of
  const c = new THREE.Vector3(), one = parts[0], p0 = P[one.piece];
  if (level < 2) { for (const i of pieces) c.add(v3.set(P[i].x, P[i].y, P[i].z)); c.divideScalar(pieces.length); } else c.set(p0.x + one.x, p0.y + one.y, p0.z + one.z);
  const d = RAPIER.RigidBodyDesc.dynamic().setGravityScale(GRAVITY).setLinearDamping(.05).setAngularDamping(.25).setCanSleep(true), pos = c.clone(), rot = new THREE.Quaternion();
  if (from) { const t = from.b.translation(), r = from.b.rotation(); rot.set(r.x, r.y, r.z, r.w); pos.sub(from0(from)).applyQuaternion(rot).add(v3.set(t.x, t.y, t.z)); }
  d.setTranslation(pos.x, pos.y, pos.z).setRotation(rot); const b = world.createRigidBody(d); let mass = 0;
  if (from) { const v = from.b.linvel(), w = from.b.angvel(); b.setLinvel(v, true); b.setAngvel(w, true); }
  if (kick) b.setLinvel(kick, true);
  const me: Body = { b, parts, pieces, t: 0, mass: 0, level, frozen: false, born: clock }; origin.set(me, c);
  const collide = (x: number, y: number, z: number, hx: number, hy: number, hz: number, t: number): void => { const col = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setMass(t).setFriction(.8).setRestitution(.02).setCollisionGroups(DYN).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(t * 60), b); bodyAt.set(col.handle, me); mass += t; };
  if (level < 2) for (const i of pieces) { const p = P[i]; collide(p.x - c.x, p.y - c.y, p.z - c.z, p.hx - .06, p.hy - .05, p.hz - .06, p.t); } else { const v = one.hx * one.hy * one.hz * 8; collide(0, 0, 0, Math.max(.08, one.hx - .03), Math.max(.08, one.hy - .03), Math.max(.08, one.hz - .03), v * 2.3); }
  me.mass = mass; for (const a of parts) a.body = me; bodies.add(me); return me;
}
const origin = new WeakMap<Body, THREE.Vector3>(), from0 = (b: Body): THREE.Vector3 => origin.get(b)!;
function drop(b: Body): void { for (let i = 0; i < b.b.numColliders(); i++) bodyAt.delete(b.b.collider(i).handle); world.removeRigidBody(b.b); bodies.delete(b); }

/** what no longer stands, waiting its turn to be let go; and what has been hit too hard */
interface Job { lumps: number[][]; on: boolean; cost: number; born: number } const active = new Set<string>(); let hang = 0; let waiting: Job[] = []; const toll = new Set<string>(); const HOUSES = num('houses', phone ? 1 : 3); const crushed = new Map<number, number>(), aimed = new Set<string>(); const T = { solve: 0, spawn: 0, step: 0, matrices: 0, render: 0 }; let resolved = 0, lost = 0;
function resolve(names: Iterable<string>): void {
  const t = performance.now(), only = touched(g, names); // (every owner in reach of it)
  for (let again = 0; again < num('chain', 3); again++) { state = solve(g, dead, state, only); if (!state.over.length) break; for (const i of state.over) if (!dead[i]) { dead[i] = 1; lost++; blownApart.push(i); } }
  const fell: number[] = []; for (const l of only) for (const i of g.layers[l]) if (!state.stands[i] && !dead[i] && !falling[i]) { falling[i] = 1; fell.push(i); }
  T.solve += performance.now() - t; resolved++;
  if (!fell.length) return;
  // lumps: neighbours that fall together stay together. More is moving than the budget likes: bigger lumps
  // what stands over something already falling may not wait its turn: it comes at once, in lumps as big as the room there is
  const busy = awake(), over = new Set(fell.map((i) => P[i].owner)); for (const i of fell) for (const b of P[i].below) over.add(P[b].owner); const now = !q.has('queue') || [...over].some((o) => active.has(o));
  let n = BUDGET.lump; while (now && n < 6 && fell.length / n ** 3 * 3 > BUDGET.awake - busy) n++;
  const by = new Map<string, number[]>();
  for (const i of fell) { const p = P[i], key = `${p.owner}|${Math.floor(p.i / n)},${Math.floor(p.k / n)},${Math.floor(p.s / n)}`, l = by.get(key); if (l) l.push(i); else by.set(key, [i]); }
  waiting.push({ lumps: [...by.values()].sort((a, b) => P[a[0]].y - P[b[0]].y), on: now || by.size <= 8, born: clock, cost: fell.length * num('per', phone ? .8 : 1.8) });
}
const blownApart: number[] = [], owed = new Set<Body>(); // (hit hard enough to break, and waiting for room)
function letGo(): void {
  const t = performance.now(); let n = BUDGET.spawn;
  while (blownApart.length && n > 0) { const i = blownApart.pop()!, p = P[i]; if (aimed.has(p.owner) && !waiting.length) active.add(p.owner); open(p.owner); unpin(i); falling[i] = 1; n--; shatter(cut(i), undefined, p); }
  // a house that must fall falls whole: the next holds on until there is room for all of it
  const now = awake(); let room = BUDGET.awake - now; for (const j of waiting) if (j.on) room -= j.cost; for (const j of waiting) if (!j.on) { if (j.cost < room || (now < BUDGET.awake * .2 && !waiting.some((q) => q.on))) { j.on = true; room -= j.cost; } else break; }
  for (const j of waiting) while (j.on && j.lumps.length && n-- > 0) { const l = j.lumps.shift()!.filter((i) => !dead[i]); if (!l.length) continue; for (const i of l) active.add(P[i].owner); hang = Math.max(hang, clock - j.born); for (const o of new Set(l.map((i) => P[i].owner))) open(o); for (const i of l) unpin(i); spawn(l.flatMap(cut), l, l.length > 1 ? 0 : 1); }
  waiting = waiting.filter((j) => j.lumps.length);
  T.spawn += performance.now() - t;
}
/** down to plates, columns and walls; past the budget the small ones are dust */
function shatter(parts: Part[], from?: Body, p?: { x: number; y: number; z: number }): void {
  const own = parts.filter((a) => a.in && !a.gone); parts = parts.filter((a) => !a.in);
  const full = !BUDGET.shards || awake() > BUDGET.awake || bodies.size > BUDGET.keep; if (full) for (const a of own) { a.gone = true; slabMesh.setMatrixAt(a.slot, HIDE); dirty = true; }
  for (const a of parts) {
    if (!BUDGET.shards || awake() > BUDGET.awake || bodies.size > BUDGET.keep) { if (a.wall || a.hx < .5 || awake() > BUDGET.awake) { a.gone = true; (a.wall ? wallMesh : slabMesh).setMatrixAt(a.slot, HIDE); dirty = true; continue; } }
    const b = spawn(!full && a.hy < .16 && own.length ? [a, ...own.splice(0)] : [a], [a.piece], 2, from); if (p && blastAt) { const v = new THREE.Vector3(P[a.piece].x + a.x - blastAt.x, P[a.piece].y + a.y - blastAt.y, P[a.piece].z + a.z - blastAt.z); b.b.setLinvel(v.normalize().multiplyScalar(9).add(v3.set(0, 3, 0)), true); }
  }
}
let blastAt: THREE.Vector3 | null = null;
function blast(x: number, y: number, z: number, r: number): number {
  blastAt = new THREE.Vector3(x, y, z); const names = new Set<string>(); let n = 0;
  for (let i = 0; i < nP; i++) { const p = P[i]; if (dead[i] || falling[i]) continue; const d = Math.hypot(Math.max(0, Math.abs(p.x - x) - p.hx), Math.max(0, Math.abs(p.y - y) - p.hy), Math.max(0, Math.abs(p.z - z) - p.hz)); if (d < r) { dead[i] = 1; n++; blownApart.push(i); names.add(p.owner); aimed.add(p.owner); toll.add(p.owner); } }
  for (const b of bodies) { const t = b.b.translation(), d = Math.hypot(t.x - x, t.y - y, t.z - z); if (d < r * 1.6) { if (b.frozen) thaw(b); b.b.setLinvel({ x: (t.x - x) / d * 10, y: 6, z: (t.z - z) / d * 10 }, true); } }
  resolve(names); return n;
}
function thaw(b: Body): void { b.frozen = false; b.t = 0; b.b.setBodyType(RAPIER.RigidBodyType.Dynamic, true); for (let i = 0; i < b.b.numColliders(); i++) b.b.collider(i).setCollisionGroups(DYN); }
function freeze(b: Body): void { b.frozen = true; b.b.setBodyType(RAPIER.RigidBodyType.Fixed, false); for (let i = 0; i < b.b.numColliders(); i++) b.b.collider(i).setCollisionGroups(STILL); }

function hits(): void {
  const names = new Set<string>(), split: Body[] = [];
  events.drainContactForceEvents((e) => {
    const f = e.totalForceMagnitude(), a = e.collider1(), b = e.collider2();
    for (const [x, y] of [[a, b], [b, a]]) { const on = pieceAt.get(x), by = bodyAt.get(y); if (on !== undefined && by && !dead[on]) { const most = g.cap[on] * 30; if (f > most) crushed.set(on, Math.max(crushed.get(on) ?? 0, f / most)); } if (on === undefined && x !== undefined) { const h = ownerAt.get(x); if (h && by && f > by.mass * 80) names.add(h); } if (by && by.level < 2 && !by.frozen && f > by.mass * num('split', 160) && !split.includes(by)) split.push(by); }
  });
  for (const o of names) if (!hurt.has(o)) open(o); // (a house that is hit becomes its pieces; the next blow can break one)
  let n = BUDGET.crush; const worst = [...crushed].sort((a, b) => b[1] - a[1]), again = new Set<string>();
  for (const [i] of worst) { if (n-- <= 0) break; crushed.delete(i); if (dead[i] || falling[i]) continue; const o = P[i].owner; if (!toll.has(o)) { if (toll.size >= HOUSES + aimed.size) continue; toll.add(o); } dead[i] = 1; lost++; blastAt = null; blownApart.push(i); again.add(P[i].owner); }
  if (again.size) resolve(again);
  for (const b of split) owed.add(b); let m = BUDGET.crush; for (const b of owed) { m--; if (!bodies.has(b)) { owed.delete(b); m++; continue; } if (m < 0 || awake() > BUDGET.awake * 1.4) break; owed.delete(b); if (b.frozen) thaw(b); const old = b; for (const i of old.pieces) { const mine = old.parts.filter((a) => a.piece === i && !a.gone); if (!mine.length) continue; if (old.level === 0) spawn(mine, [i], 1, old); else shatter(mine, old); } drop(old); }
}
const ownerAt = new Map<number, string>(); for (const [o, b] of wholeBody) for (let i = 0; i < b.numColliders(); i++) ownerAt.set(b.collider(i).handle, o);

// ---- the hero, a crowd
const idle: Controls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const at0 = (q.get('hero') ?? '7,28.05,4').split(',').map(Number), HOME = { x: at0[0], y: at0[1], z: at0[2] };
const hero = new Mover(place, HOME), rescue = new Rescue(hero, () => ({ x: 0, y: .05, z: 60 })), saved: string[] = [];
const man = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 1.1, 6, 12), new THREE.MeshStandardNodeMaterial({ color: 0xe0271a, emissive: 0x7a0d05 })); man.castShadow = true; scene.add(man);
const crowd = Array.from({ length: 24 }, (_, i) => ({ x: i < 16 ? 1.5 + (i % 4) * 3.4 : 17 + (i - 16) * 2.2, y: 28.87, z: i < 16 ? -8 + Math.floor(i / 4) * 4.6 : 2 + (i % 2), on: -1, b: null as RAPIER.RigidBody | null }));
const folk = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.3, 1.1, 4, 8), new THREE.MeshStandardNodeMaterial({ color: 0x2c4d8c }), crowd.length); folk.castShadow = true; folk.frustumCulled = false; scene.add(folk);
for (const c of crowd) { let best = Infinity; P.forEach((p, i) => { if (Math.abs(p.x - c.x) <= p.hx + .01 && Math.abs(p.z - c.z) <= p.hz + .01 && p.y < c.y) { const d = c.y - p.y; if (d < best) { best = d; c.on = i; } } }); }
function people(): void {
  crowd.forEach((c, i) => {
    if (!c.b && c.on >= 0 && (dead[c.on] || falling[c.on])) { c.b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setGravityScale(GRAVITY).setAngvel({ x: .6 * Math.sin(i), y: 0, z: .6 * Math.cos(i) })); world.createCollider(RAPIER.ColliderDesc.capsule(.55, .3).setMass(.075).setCollisionGroups(groups(G_DEBRIS, G_WORLD | G_PLATFORM)), c.b); }
    if (c.b) { const t = c.b.translation(), r = c.b.rotation(); m4.compose(v3.set(t.x, t.y, t.z), q4.set(r.x, r.y, r.z, r.w), ONE); } else m4.makeTranslation(c.x, c.y, c.z);
    folk.setMatrixAt(i, m4);
  });
  folk.instanceMatrix.needsUpdate = true;
}

// ---- one tick
let peakAwake = 0;
function tick(): void {
  clock += 1 / 60; tickN++;
  letGo(); hero.tick(idle, { yaw: 0, pitch: 0 }); const cured = rescue.tick(); if (cured) saved.push(cured);
  const t = performance.now(); world.step(events); T.step += performance.now() - t; hits();
  let n = 0; for (const b of bodies) { if (b.frozen) continue; n++; b.t += 1 / 60; const v = b.b.linvel(), slow = Math.hypot(v.x, v.y, v.z) < .6; if (owed.has(b)) continue; if (b.b.isSleeping() || (b.t > 6 && slow) || b.t > 25) { sync(b); freeze(b); n--; } }
  peakAwake = Math.max(peakAwake, n);
  if (bodies.size > BUDGET.keep) for (const b of bodies) { if (b.frozen && b.level === 2) { for (const a of b.parts) { a.gone = true; (a.wall ? wallMesh : slabMesh).setMatrixAt(a.slot, HIDE); } drop(b); dirty = true; if (bodies.size <= BUDGET.keep) break; } }
}
function sync(b: Body): void { const t = b.b.translation(), r = b.b.rotation(), o = from0(b); mb.compose(v6.set(t.x, t.y, t.z), q6.set(r.x, r.y, r.z, r.w), ONE); for (const a of b.parts) { if (a.gone) continue; const p = P[a.piece]; if (b.level === 2) md.copy(mb).multiply(mc.makeTranslation(-b.parts[0].x, -b.parts[0].y, -b.parts[0].z)); else md.copy(mb).multiply(mc.makeTranslation(p.x - o.x, p.y - o.y, p.z - o.z)); draw(a, mdd.copy(md)); } }
const mb = new THREE.Matrix4(), mc = new THREE.Matrix4(), md = new THREE.Matrix4(), mdd = new THREE.Matrix4(), v6 = new THREE.Vector3(), q6 = new THREE.Quaternion();
function reset(): number {
  const t = performance.now(); for (const b of [...bodies]) drop(b); for (const { body } of hurt.values()) world.removeRigidBody(body); pieceAt.clear(); bodyAt.clear(); waiting = []; blownApart.length = 0; crushed.clear(); owed.clear(); toll.clear(); aimed.clear(); active.clear(); hang = 0; dead.fill(0); falling.fill(0);
  for (const o of hurt.keys()) { whole.get(o)!.visible = true; const b = phys.addStatic([boxOf(o)]); wholeBody.set(o, b); ownerAt.set(b.collider(0).handle, o); for (const i of g.owners.get(o)!) { for (const a of partsOf[i] ?? []) { (a.wall ? wallMesh : slabMesh).setMatrixAt(a.slot, HIDE); (a.wall ? free.wall : free.slab).push(a.slot); } delete partsOf[i]; } }
  hurt.clear(); for (const c of crowd) if (c.b) { world.removeRigidBody(c.b); c.b = null; } hero.teleport(HOME); rescue.placed(); state = solve(g, dead); dirty = true; phys.refreshQueries(); lost = 0; peakAwake = 0;
  return performance.now() - t;
}

// ---- frames
const log: { t: number; dt: number; js: number; solve: number; spawn: number; step: number; matrices: number; render: number; awake: number; draws: number; tris: number }[] = [];
let last = performance.now(), acc = 0, manual = q.has('manual'), running = false; const hud = document.getElementById('s')!;
function paint(): void {
  let t = performance.now(); for (const b of bodies) if (!b.frozen) sync(b); people(); man.position.set(hero.pos.x, hero.pos.y + .87, hero.pos.z);
  if (dirty) { for (const m of [slabMesh, wallMesh]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } dirty = false; } T.matrices += performance.now() - t;
  t = performance.now(); renderer.render(scene, cam); T.render += performance.now() - t;
}
function frame(now: number): void {
  requestAnimationFrame(frame); if (manual) return;
  const dt = now - last; last = now; if (phone && (skip = !skip)) return; // (30 a second, as the phone tier is held to)
  for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = 0; const t = performance.now();
  if (running) { acc = Math.min(acc + (phone ? 1 / 30 : dt / 1000), phone ? 2 / 60 : 3 / 60); while (acc >= 1 / 60 - 1e-6) { tick(); acc -= 1 / 60; } }
  paint(); const js = performance.now() - t;
  if (running) log.push({ t: clock, dt, js, ...T, awake: awake(), draws: renderer.info.render.drawCalls, tris: renderer.info.render.triangles });
  if (!(tickN % 10)) hud.textContent = `${isGl ? 'WebGL2' : 'WebGPU'} ${phone ? 'phone' : 'laptop'} budget\npieces ${nP}  compile ${compileMs.toFixed(0)} ms\nmoving ${awake()}  bodies ${bodies.size}  waiting ${waiting.length}\nframe work ${js.toFixed(1)} ms (physics ${T.step.toFixed(1)})\nrefused by the build: ${faults.map((f) => f.what).join(', ') || 'nothing'}`;
}
let skip = false; requestAnimationFrame(frame);
paint();
const extra = { draws: 0, tris: 0, colliders: 0 };
function street(n: number, tris: number): void { // what a street in the game asks for: n draws, half of them casting shadows
  const seg = Math.max(1, Math.round(Math.sqrt(tris / 12))), geo = new THREE.BoxGeometry(1.4, 1.4, 1.4, seg, seg, seg), mats = Array.from({ length: 12 }, (_, i) => { const m = wallMat.clone(); m.color = TINT[i % 5].clone(); return m; });
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mats[i % 12]); m.position.set(-14 + (i % 20) * 1.5, 29 + Math.floor(i / 60) * 1.6, 11 + (Math.floor(i / 20) % 3) * 1.6); m.castShadow = i % 2 === 0; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); extra.draws++; extra.tris += geo.index!.count / 3; }
}
function levels(n: number, tris: number): void { // look-only cells: one merged mesh each, no shadows
  const seg = Math.max(1, Math.round(Math.sqrt(tris / 12))), geo = new THREE.BoxGeometry(18, 40, 18, seg, seg, seg); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, slabMat); m.position.set(-150 + (i % 12) * 28, 20 + Math.floor(i / 12) * 45, -200 - (i % 5) * 20); m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); extra.draws++; extra.tris += geo.index!.count / 3; }
}
function rooms(o: string, from: number, to: number, thing: number): number { // storeys that can be walked now: a shell and its things, two draws each, and colliders
  const t = performance.now(), seg = Math.max(1, Math.round(Math.sqrt(thing / 12))), unit = new THREE.BoxGeometry(1, 1, 1), tg = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg);
  for (let s = from; s < to; s++) { const { parts } = furnish(g, o, insideOf(o), s), shell = parts.filter((p) => p.kind !== 'thing' && p.kind !== 'door'), things = parts.filter((p) => p.kind === 'thing');
    const geo = mergeGeometries(shell.map((p) => { const b = unit.clone(); b.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(XAX, p.pitch ?? 0), new THREE.Vector3(p.hx * 2, p.hy * 2, p.hz * 2))); return b; }))!, m = new THREE.Mesh(geo, slabMat); m.receiveShadow = true; scene.add(m);
    const im = new THREE.InstancedMesh(tg, wallMat, things.length); things.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().makeScale(p.hx * 2, p.hy * 2, p.hz * 2).setPosition(p.x, p.y, p.z))); scene.add(im); extra.draws += 2; extra.tris += shell.length * 12 + things.length * tg.index!.count / 3; extra.colliders += shell.length + things.length;
    phys.addStatic([...shell, ...things].map((p) => ({ x: p.x, y: p.y, z: p.z, hx: p.hx, hy: p.hy, hz: p.hz }))); }
  return performance.now() - t;
}
Object.assign(window, { demo: { street, levels, rooms, extra,
  start() { running = true; const un: string[] = []; for (const o of owners) if (g.owners.get(o)!.some((i) => !state.stands[i])) un.push(o); for (const l of [un]) if (l.length) resolve(l); return { faults, unsupported: un }; },
  blast, reset, log, level(o: string) { let n = 0; aimed.add(o); toll.add(o); for (const i of g.owners.get(o) ?? []) if (P[i].s < 3 && P[i].k > 1) { dead[i] = 1; blownApart.push(i); n++; } resolve([o]); return n; }, step(n: number) { manual = true; running = true; for (let i = 0; i < n; i++) tick(); paint(); }, look(...v: number[]) { cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); paint(); },
  info: () => ({ pieces: nP, bodies: bodies.size, awake: awake(), peakAwake, waiting: waiting.length, toll: [...toll], hang: +hang.toFixed(2), lost, resolved, clock, hero: { ...hero.pos }, heroState: hero.st, saved, colliders: world.colliders.len(), standing: Object.fromEntries(owners.slice(0, 6).map((o) => [o, g.owners.get(o)!.filter((i) => !dead[i] && !falling[i]).length + '/' + g.owners.get(o)!.length])), gpu: !!(renderer.backend as any).isWebGPUBackend, fell: crowd.filter((c) => c.b).length, heap: (performance as any).memory?.usedJSHeapSize }),
} });
document.title = 'ready';
