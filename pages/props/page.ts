// Props from the art catalogue, one by one in the city's own light at night.
import * as THREE from 'three/webgpu';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { p } from '../../src/look/things/make';
import { LOOKS, piece, sizeOf } from '../../src/look/things/all';
import { Green } from '../../src/look/green/green';
import { PROPS, openProps, type PropName, type PutProp } from '../../src/look/catalogue/catalogue';
import { LAID } from '../../src/look/catalogue/market-props';
import { openStage } from '../parts/stage';

const ask = new URLSearchParams(location.search), $ = (q: string): HTMLElement => document.querySelector<HTMLElement>(q)!;
if (ask.has('still')) document.body.classList.add('still');
const studio = new Shape();
studio.quad([-9, 0, 6], [9, 0, 6], [9, 0, -1.6], [-9, 0, -1.6], p('concrete-plain', [.8, .82, .86], { grime: .3 }));
studio.quad([-9, 0, -1.6], [9, 0, -1.6], [9, 5, -1.6], [-9, 5, -1.6], p('concrete-cast', [.8, .82, .86], { grime: .3 }));
for (const [at, colour, power] of [[[-1.9, 2.5, 2.2], [1, .8, .6], 60], [[2.3, 1.7, 1.6], [.45, .7, 1], 26], [[-1.7, 1.2, -1.1], [1, .35, .3], 9]] as const) studio.lamp({ at: at as V3, colour: colour as V3, power, reach: 10, kind: 'lamp' });
async function open(): Promise<void> {
  const own: Record<string, Shape> = {}, floor: [V3, V3][] = [[[-40, -1, -40], [40, -.02, 40]]];
  const stage = await openStage(document.querySelector<HTMLCanvasElement>('#gl')!, { shapes: { studio, ...own }, solids: [...floor, [[-40, 0, -2.4], [40, 5, -1.6]]], spots: {}, hour: 20 }, ask);
  let shown: THREE.Object3D | null = null;
  const fit = (o: THREE.Object3D, hang: number): THREE.Vector3 => {
    o.position.set(0, 0, 0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true), size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    o.position.set(-c.x, hang - b.min.y, hang ? -1.6 - b.min.z : -c.z); o.updateMatrixWorld(true);
    const r = Math.max(size.x * .62, size.y, size.z * .7) * 1.55 + .12, z = hang ? -1.6 + size.z / 2 : 0, y = hang + size.y / 2;
    stage.aim({ eye: [r * .52, hang ? y - r * .12 : y + r * .38, z + r * .92], at: [0, y, z], fov: 42 }); return size;
  };
  const put = (o: THREE.Object3D): void => { if (shown) stage.scene.remove(shown); shown = o; o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); stage.scene.add(o); };
  const prop = async (name: PropName, hang = 0, o: PutProp = {}): Promise<number[]> => { const props = await openProps(), g = new Green(), n = props.put(g, name, o), m = new THREE.Group(); m.add(props.mesh(g)); put(m); fit(m, hang); await stage.settle(12); return [...PROPS[name].size, n]; };
  /** several in a row, as large as on a screen of 1,080 lines from `metres` away: to compare the form for far off with the nearer one */
  const row = async (names: PropName[], near: 0 | 1 | 2, turn: number, metres = 25): Promise<number> => { const props = await openProps(), g = new Green(); let n = 0; names.forEach((name, i) => g.at([(i - (names.length - 1) / 2) * 2.5, PROPS[name].wall ? 1 : 0, 0], turn, () => { n += props.put(g, name, { near }); })); const m = new THREE.Group(); m.add(props.mesh(g)); put(m); stage.aim({ eye: [0, 2.2, metres], at: [0, 1, 0], fov: 2 * Math.atan(Math.tan(25 * Math.PI / 180) * innerHeight / 1080) * 180 / Math.PI }); await stage.settle(12); return n; };
  /** the goods on one of the market's tables, on a plain board */
  const laid = async (stall: number): Promise<number> => { const props = await openProps(), g = new Green(), q = LAID.find((l) => l.stall === stall)!, m = new THREE.Group(), board = new THREE.Mesh(new THREE.BoxGeometry(2.4, .74, .95), new THREE.MeshStandardNodeMaterial({ color: 0x2a1c12, roughness: .7 })); let n = 0; for (const { name, at, turn, small: _, ...o } of q.goods) g.at(at, turn, () => { n += props.put(g, name, o); }); board.position.set(0, .37, .475); m.add(board, props.mesh(g)); put(m); stage.aim({ eye: [.5, 1.65, 2.5], at: [0, .72, .45], fov: 50 }); await stage.settle(12); return n; };
  Object.assign(window, { __props: { prop, row, laid,
    raw: async (url: string, hang = 0) => { const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'); const g = await new GLTFLoader().loadAsync(url); put(g.scene); const s = fit(g.scene, hang); await stage.settle(12); return s.toArray(); },
    own: async (name: string, hang = 0) => { const l = LOOKS.find((q) => q.name === name)!; const mat = (stage.scene.getObjectByProperty('isBatchedMesh', true) as THREE.Mesh).material as THREE.Material, s = piece(l, 3), g = new THREE.Group(); g.add(new THREE.Mesh(s.build(), mat)); put(g); const z = fit(g, hang); await stage.settle(12); return [...z.toArray(), s.triangles, ...sizeOf(l)]; },
  } });
  $('#say').textContent = 'Props'; document.body.dataset.ready = 'yes';
}
/** ?hall: them in mission 1's market, as it is played. `__props.show(false)` takes them out again, for a picture and a time without */
async function inHall(): Promise<void> {
  const [{ openStand }, { marketProps }] = await Promise.all([import('../../src/look/stand/open'), import('../../src/look/catalogue/market-props')]); if (!ask.has('place')) ask.set('place', 'market');
  await openStand(document.querySelector<HTMLCanvasElement>('#gl')!, ask, async (stand) => { const q = await marketProps(); stand.scene.add(q.mesh); Object.assign(window, { __props: { show: (on: boolean) => { q.mesh.visible = on; stand.moving(true); }, triangles: q.triangles } }); }); $('#say').textContent = '';
}
(ask.has('hall') ? inHall() : open()).catch((e: Error) => { $('#say').textContent = `This page could not start: ${e.message}`; console.error(e); });
