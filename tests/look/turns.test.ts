// Whose shader is made when: under the cover what the first view needs, then one thing after the other, the nearest first.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { FloorShade } from '../../src/crowd/floor-shade';
import { personOf } from '../../src/look/ready';
import { Gate, ROOM, first, weighs } from '../../src/look/turns';

const box = new THREE.BoxGeometry(); box.computeBoundingSphere(); const lit = (name = '', transparent = false) => { const m = new THREE.MeshStandardNodeMaterial({ transparent }); m.name = name; return m; };
const at = (x: number, m: THREE.Material, scene: THREE.Object3D) => { const o = new THREE.Mesh(box, m); o.position.x = x; scene.add(o); o.updateMatrixWorld(); return o; };
const rest = () => new Promise((r) => { setTimeout(r); });

it('lets through at first what is solid and lit, he himself, and what lies over the picture; not what glows, small print or other people', () => {
  const scene = new THREE.Scene(), him = new THREE.Group(); scene.add(him); const glow = new THREE.MeshBasicNodeMaterial(), hat = new THREE.Mesh(box, glow); him.add(hat);
  expect(first(at(0, lit(), scene), lit(), him, false)).toBe(true); expect(first(at(0, glow, scene), glow, him, false)).toBe(false); expect(first(hat, glow, him, true)).toBe(true); expect(first(new THREE.Mesh(box, glow), glow, him, false)).toBe(true);
  expect(first(at(0, lit('Bills'), scene), lit('Bills'), him, false)).toBe(false); expect(first(at(0, lit('', true), scene), lit('', true), him, false)).toBe(false); expect(first(at(0, lit(), scene), lit(), him, true)).toBe(false);
});
it('holds nothing back unless it was told to', () => { const g = new Gate(personOf), scene = new THREE.Scene(); expect(g.lets(at(0, lit('Bills'), scene), lit('Bills'))).toBe(true); expect(g.held).toBe(0); });
it('then makes one new thing every few pictures, the nearest first, and what is made like it comes along', async () => {
  const g = new Gate(personOf, 2), scene = new THREE.Scene(), a = new THREE.MeshBasicNodeMaterial(), b = new THREE.MeshBasicNodeMaterial(), far = at(50, a, scene), near = at(3, b, scene), twin = at(90, b, scene); g.mode = 'slow'; const came: string[] = [];
  for (let n = 0; n < 6; n++) { const now = ([['far', far], ['near', near], ['twin', twin]] as const).filter(([, o]) => g.lets(o, o.material)).map(([k]) => k).join(' '); came.push(now); await rest(); }
  expect(came).toEqual(['', 'near twin', 'near twin', 'far near twin', 'far near twin', 'far near twin']); expect(g.held).toBe(0);
});
it('knows that part of somebody still waits', () => {
  const g = new Gate(personOf), scene = new THREE.Scene(), who = new THREE.Group(); scene.add(who); g.mode = 'first'; const hat = at(0, lit(), who); who.add(new THREE.SkinnedMesh(box, lit())); expect(g.lets(hat, hat.material)).toBe(false); expect(g.lacks(who)).toBe(true); expect(g.held).toBe(1);
});
it('while the place is being built, only what lies over the picture goes through, and the mode is as it was afterwards, also when a picture fails', () => {
  const g = new Gate(personOf), scene = new THREE.Scene(), wall = at(0, lit(), scene), glow = new THREE.MeshBasicNodeMaterial(), over = new THREE.Mesh(box, glow); g.mode = 'first'; let came: boolean[] = [];
  g.as('over', () => { came = [g.lets(over, glow), g.lets(wall, wall.material)]; }); expect(came).toEqual([true, false]); expect(g.mode).toBe('first'); expect(g.lets(wall, wall.material)).toBe(true);
  expect(() => g.as('over', () => { throw new Error('no picture'); })).toThrow('no picture'); expect(g.mode).toBe('first');
});
it('grounds the street people in the first picture, even 250 m above the origin of their shared quad', () => {
  const g = new Gate(personOf), scene = new THREE.Scene(), folk = lit('crowd, far'), shade = new FloorShade();
  scene.add(shade.mesh); shade.begin(scene); shade.add('seller', 20, 250, 4, 1.7, 3); shade.end();
  g.mode = 'first'; const [a, b] = [at(20, folk, scene), at(30, folk, scene)];
  expect([g.lets(a, folk), g.lets(b, folk), g.lets(shade.mesh, shade.material)]).toEqual([true, true, true]);
  const wash = lit('washing'); expect(g.lets(at(5, wash, scene), wash)).toBe(false);
  expect(g.lets(at(5, lit('', true), scene), lit('', true))).toBe(false);
});
it('has the travel signs, Dragon Gate trees, hanging clothes and paper carp in the first picture', () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), square = new THREE.Group();
  square.name = 'dragon-gate'; scene.add(square); gate.mode = 'first';
  const carp = new THREE.MeshBasicNodeMaterial({ transparent: true });
  carp.name = 'Dragon Gate, paper carp';
  const stop = lit('travel stop');
  expect(gate.lets(at(8, stop, scene), stop)).toBe(true);
  expect(gate.lets(at(6, carp, scene), carp)).toBe(true);
  for (const cloth of [lit('leaves'), lit('washing')]) {
    expect(gate.lets(at(12, cloth, square), cloth)).toBe(true);
  }
  expect(gate.held).toBe(0);
});
it('lets no more than so many bytes of new shapes into one picture while he walks, and one thing however large it is', async () => {
  const g = new Gate(personOf), scene = new THREE.Scene(), stone = lit('stone'), big = (n: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n / 4), 3)), stone); m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); scene.add(m); return m; };
  g.mode = 'first'; expect(g.lets(big(1200), stone)).toBe(true); await Promise.resolve(); g.mode = 'slow'; const all = [big(ROOM * 2), big(ROOM * 0.6), big(ROOM * 0.6), big(ROOM * 0.3)];
  const picture = async (): Promise<boolean[]> => { const is = all.map((o) => g.lets(o, stone)); await new Promise((r) => { setTimeout(r, 0); }); return is; };
  expect(await picture()).toEqual([true, false, false, false]); expect(await picture()).toEqual([true, true, false, true]); expect(await picture()).toEqual([true, true, true, true]);
});
it('lets an oversized wall through even if small props arrive ahead of it every frame', async () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), stone = lit('stone');
  const shape = (bytes: number): THREE.Mesh => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes / 4), 3));
    const wall = new THREE.Mesh(g, stone); scene.add(wall); return wall;
  };
  gate.mode = 'first'; expect(gate.lets(shape(1200), stone)).toBe(true);
  gate.mode = 'slow';
  const wall = shape(ROOM + 4), second = shape(1200);
  expect(gate.lets(shape(1200), stone)).toBe(true);
  expect(gate.lets(wall, stone)).toBe(false);
  await rest();
  expect(gate.lets(second, stone)).toBe(false);
  expect(gate.lets(wall, stone)).toBe(true);
  await rest();
  expect(gate.lets(second, stone)).toBe(true);
  expect(gate.held).toBe(0);
});
it('admits a second view of an uploaded buffer in the same frame', async () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), stone = lit('stone');
  const p = new THREE.BufferAttribute(new Float32Array(ROOM / 4 + 1), 3);
  const row = (a: THREE.BufferAttribute) => {
    const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', a), stone);
    scene.add(o); return o;
  };
  const left = row(p), right = row(p), next = row(p.clone());
  gate.mode = 'first'; expect(gate.lets(row(new THREE.BufferAttribute(new Float32Array(3), 3)), stone)).toBe(true);
  await rest(); gate.mode = 'slow';
  expect(weighs(left)).toBe(ROOM + 4);
  expect(gate.lets(left, stone)).toBe(true);
  expect(weighs(right)).toBe(0);
  expect(gate.lets(right, stone)).toBe(true);
  expect(gate.lets(next, stone)).toBe(false);
  await rest();
  expect(gate.lets(next, stone)).toBe(true);
});

it('recognises the same skin shader on another rig only with as many joints', () => {
  const gate = new Gate(personOf), material = lit('head');
  const body = (n: number) => {
    const o = new THREE.SkinnedMesh(box, material);
    o.bind(new THREE.Skeleton(Array.from({ length: n }, () => new THREE.Bone())));
    return o;
  };
  expect(gate.lets(body(36), material)).toBe(true);
  gate.mode = 'slow';
  expect(gate.lets(body(36), material)).toBe(true);
  expect(gate.lets(body(58), material)).toBe(false);
});

it('announces the shader turn when the new material wins and only then', async () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), material = lit();
  let notices = 0;
  gate.preparing = () => notices++;
  gate.mode = 'slow';
  const owner = at(1, material, scene);
  expect(gate.lets(owner, material)).toBe(false);
  expect(notices).toBe(0);
  await rest();
  expect(notices).toBe(1);
  expect(gate.lets(owner, material)).toBe(true);
  expect(gate.lets(at(2, material, scene), material)).toBe(true);
  await rest();
  expect(notices).toBe(1);
});

it('drawing an unseen market into a shadow does not link its surface programs', async () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), cloth = lit('awnings'), tiles = lit('Damp ground');
  const row = at(40, cloth, scene), stall = at(30, cloth, scene), ground = at(5, tiles, scene);
  expect(gate.lets(row, cloth, true)).toBe(true);
  expect(gate.lets(ground, tiles, true)).toBe(true);
  gate.mode = 'slow';
  expect(gate.lets(stall, cloth, true)).toBe(true);
  expect(gate.lets(row, cloth)).toBe(false);
  expect(gate.lets(stall, cloth)).toBe(false);
  expect(gate.lets(ground, tiles)).toBe(false);
  expect(gate.lets(stall, cloth, true)).toBe(true);
  expect(gate.held).toBe(3);
  await rest();
  expect(gate.lets(ground, tiles)).toBe(true);
  expect(gate.lets(stall, cloth)).toBe(false);
  expect(gate.lets(row, cloth)).toBe(false);
  for (let i = 0; i < 4; i++) { gate.lets(stall, cloth); await rest(); }
  expect(gate.lets(row, cloth)).toBe(true);
  expect(gate.lets(stall, cloth)).toBe(true);
  expect(gate.held).toBe(0);
});

it('promotes a pending shadow when the surface enters the lens', async () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), material = lit('Damp ground');
  const road = at(4, material, scene);
  let notices = 0;
  gate.preparing = () => notices++;
  gate.mode = 'slow';
  expect(gate.lets(road, material, true)).toBe(false);
  expect(gate.lets(road, material)).toBe(false);
  expect(gate.lets(road, material, true)).toBe(false);
  expect(gate.held).toBe(1);
  await rest();
  expect(notices).toBe(1);
  expect(gate.lets(road, material)).toBe(true);
  expect(gate.lets(road, material, true)).toBe(true);
  expect(gate.held).toBe(0);
});

it('a shadow turn alone does not defer the next sun refresh', async () => {
  const gate = new Gate(personOf), scene = new THREE.Scene(), material = lit();
  let notices = 0;
  gate.preparing = () => notices++;
  gate.mode = 'slow';
  const wall = at(5, material, scene);
  expect(gate.lets(wall, material, true)).toBe(false);
  await rest();
  expect(notices).toBe(0);
  expect(gate.lets(wall, material, true)).toBe(true);
  expect(gate.lets(wall, material)).toBe(false);
});
