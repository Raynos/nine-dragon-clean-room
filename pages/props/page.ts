// Props from the art catalogue, one by one in the city's own light at night.
import * as THREE from 'three/webgpu';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { p } from '../../src/look/things/make';
import { LOOKS, piece, sizeOf } from '../../src/look/things/all';
import { Green } from '../../src/look/green/green';
import { PROPS, openProps, opener, type PropFacts, type PropName, type Props, type PutProp } from '../../src/look/catalogue/catalogue';
import { LAID } from '../../src/look/catalogue/market-props';
import { openStage } from '../parts/stage';
import laneUrl from '../../src/look/catalogue/lane.bin?url';

const ask = new URLSearchParams(location.search), $ = (q: string): HTMLElement => document.querySelector<HTMLElement>(q)!;
if (ask.has('still')) document.body.classList.add('still');
const studio = new Shape();
studio.quad([-9, 0, 6], [9, 0, 6], [9, 0, -1.6], [-9, 0, -1.6], p('concrete-plain', [.8, .82, .86], { grime: .3 }));
studio.quad([-9, 0, -1.6], [9, 0, -1.6], [9, 5, -1.6], [-9, 5, -1.6], p('concrete-cast', [.8, .82, .86], { grime: .3 }));
for (const [at, colour, power] of [[[-1.9, 2.5, 2.2], [1, .8, .6], 60], [[2.3, 1.7, 1.6], [.45, .7, 1], 26], [[-1.7, 1.2, -1.1], [1, .35, .3], 9]] as const) studio.lamp({ at: at as V3, colour: colour as V3, power, reach: 10, kind: 'lamp' });
async function open(): Promise<void> {
  const own: Record<string, Shape> = {}, floor: [V3, V3][] = [[[-40, -1, -40], [40, -.02, 40]]];
  const stage = await openStage(document.querySelector<HTMLCanvasElement>('#gl')!, { shapes: { studio, ...own }, solids: [...floor, [[-40, 0, -2.4], [40, 5, -1.6]]], spots: {}, hour: Number(ask.get('hour') ?? 20) }, ask);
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
  /** every piece of luggage in all its paints, on boards as in a train, with a white card where its label hangs */
  const luggage = async (turn = 0): Promise<number> => {
    const { LUGGAGE, layLuggage } = await import('../../src/look/catalogue/luggage'), pieces: Parameters<typeof layLuggage>[0][number][] = [], m = new THREE.Group(), wood = new THREE.MeshStandardNodeMaterial({ color: 0x3a2c22, roughness: .8 }), card = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, side: THREE.DoubleSide }); let x = -2.2, y = .1;
    for (const [name, { size, paints }] of Object.entries(LUGGAGE)) for (const paint of paints) { if (x + size[0] > 2.2) { x = -2.2; y += .62; } pieces.push({ name: name as keyof typeof LUGGAGE, at: [x + size[0] / 2, y, 0], turn, paint }); x += size[0] + .07; }
    const laid = await layLuggage(pieces); m.add(laid.mesh); for (let h = .1; h <= y; h += .62) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.6, .03, .5), wood); b.position.set(0, h - .015, 0); m.add(b); }
    for (const at of laid.ties) { const c = new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), card); c.position.set(at[0], at[1] - .015, at[2] + .01); m.add(c); }
    put(m); stage.aim({ eye: [.5, 1.7, 4.4], at: [0, 1.25, 0], fov: 46 }); await stage.settle(12); return laid.triangles;
  };
  /** one of the Red Door's, from whichever of its lists */
  const red = async (name: string, hang = 0, o: PutProp = {}): Promise<number> => {
    const [all, station, roofs, kitchen] = await Promise.all([import('../../src/look/catalogue/red-door'), import('../../src/look/catalogue/station'), import('../../src/look/catalogue/roofs'), import('../../src/look/catalogue/kitchen-line')]), g = new Green(), m = new THREE.Group(), put1 = async <K extends string>(open: () => Promise<Props<K>>): Promise<number> => { const props = await open(), n = props.put(g, name as K, o); m.add(props.mesh(g)); return n; };
    const n = await (name in all.STREET ? put1(all.openStreet) : name in all.HOMES ? put1(all.openHomes) : name in station.STATION ? put1(station.openStation) : name in roofs.ROOFS ? put1(roofs.openRoofs) : name in kitchen.KITCHEN ? put1(kitchen.openKitchen) : put1(all.openTheatre)); put(m); fit(m, hang); await stage.settle(12); return n;
  };
  /** any prop of any list by the names of both, also of a list that nobody opens yet */
  const of = async (list: string, name: string, hang = 0, o: PutProp = {}): Promise<number> => {
    const at = (end: string): string => laneUrl.replace('lane.bin', `${list}.${end}`); /* (read by address: the running server does not see lists that came after its start in a glob) */
    const all = (await (await fetch(at('json'))).json() as { props: Record<string, PropFacts> }).props, small = /html/.test((await fetch(at('ktx2'), { method: 'HEAD' })).headers.get('content-type') ?? 'html') ? 'webp' : 'ktx2', props = await opener(all, at('bin'), at(small))(), g = new Green(), n = props.put(g, name, o), m = new THREE.Group(); m.add(props.mesh(g)); put(m); fit(m, hang); await stage.settle(12); return n;
  };
  /** a whole list on one floor in one picture, each thing brought to the same size, in the list's order from the left at the back; for one still a set */
  const all = async (list: string, o: PutProp = {}, wide = 5, only?: string[]): Promise<string> => {
    const at = (end: string): string => laneUrl.replace('lane.bin', `${list}.${end}`), facts = (await (await fetch(at('json'))).json() as { props: Record<string, PropFacts> }).props, props = await opener(facts, at('bin'), at('ktx2'))(), m = new THREE.Group(), names = only ?? Object.keys(facts), rows = Math.ceil(names.length / wide);
    names.forEach((name, i) => {
      const g = new Green(), size = facts[name]!.size, k = .86 / Math.max(size[0], size[1], size[2] * .8), one = new THREE.Group(); props.put(g, name, o); one.add(props.mesh(g)); one.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(one, true), c = b.getCenter(new THREE.Vector3()), row = Math.floor(i / wide); one.scale.setScalar(k); one.position.set((i % wide - (wide - 1) / 2) * 1.02 - c.x * k, -b.min.y * k, -1.05 + row * 1.12 - c.z * k); m.add(one);
    });
    put(m); const z = -1.05 + (rows - 1) * .56; stage.aim({ eye: [0, 2.6 + rows * .62, z + 3 + rows * .62], at: [0, .22, z + .12], fov: 40 }); await stage.settle(20); return names.join(',');
  };
  Object.assign(window, { __props: { prop, row, laid, luggage, red, of, all,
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
