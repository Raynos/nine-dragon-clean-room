// A flat with what he found standing in it. The things are made up for this page: nobody has written the real ones yet.
import * as THREE from 'three/webgpu';
import { FLATS, Home, type Find, type Flat, type Place } from '../../src/life/flat';
import { apart } from '../../src/life/shelf';
import { Stage } from '../../src/life/stage';
import { Keeper } from '../../src/zone/keeper';
import homesPart from '../../src/zone/parts/homes';
import { City, Visit } from '../../src/zone/visit';
import { TEST_FINDS } from '../../tests/life/finds';

const $ = (id: string): HTMLElement => document.getElementById(id)!, shelf = await apart('flat'), visit = new Visit(new City(shelf), shelf), keeper = new Keeper(visit), him = visit.earner.person, home = new Home(visit.file.mine.get(homesPart), visit.won, FLATS, TEST_FINDS);
if (visit.file.isNew) him.coins = 9000;
const stage = new Stage($('gl') as HTMLCanvasElement, 0x1b1e22, 200), { scene, camera } = stage, room = new THREE.Group(), RAD = Math.PI / 180;
scene.add(room); scene.fog = null;
Object.assign(stage.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });

const paint = (hue: string | number): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color: hue, roughness: 0.75 });
const WALL = paint(0xb9b2a2), FLOOR = paint(0x7a6450), WOOD = paint(0x5b4634);
function put(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, turn = 0): THREE.Mesh { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = turn * RAD; o.castShadow = o.receiveShadow = true; room.add(o); return o; }
function shape(f: Find): THREE.BufferGeometry {
  const [w, h, d] = f.size;
  if (f.shape === 'ball') return new THREE.SphereGeometry(0.5, 32, 20).scale(w, h, d);
  if (f.shape === 'rod') return new THREE.CylinderGeometry(0.5, 0.5, 1, 32).scale(w, h, d);
  if (f.shape === 'cone') return new THREE.CylinderGeometry(0.22, 0.5, 1, 32).scale(w, h, d);
  return new THREE.BoxGeometry(w, h, d);
}
/** boards under every row of shelf places */
function boards(places: readonly Place[]): void {
  for (const p of places) if (p.on === 'shelf') { put(new THREE.BoxGeometry(p.room[0] + 0.22, 0.04, p.room[2]), WOOD, p.at[0], p.at[1] - 0.02, p.at[2], p.turn); if (Math.abs(p.turn) !== 90 ) put(new THREE.BoxGeometry(0.06, p.at[1], 0.06), WOOD, p.at[0], p.at[1] / 2, p.at[2]); }
}
let full = '', now: Flat = FLATS.find((f) => home.owns(f.id)) ?? FLATS[0];
function build(): void {
  room.clear();
  const [w, d, h] = now.size;
  put(new THREE.BoxGeometry(w, 0.1, d), FLOOR, 0, -0.05, 0); put(new THREE.BoxGeometry(w + 0.2, h, 0.1), WALL, 0, h / 2, -d / 2 - 0.05);
  // (the two walls the camera looks over are left low)
  put(new THREE.BoxGeometry(0.1, h, d), WALL, -w / 2 - 0.05, h / 2, 0); put(new THREE.BoxGeometry(0.1, h, d), WALL, w / 2 + 0.05, h / 2, 0); put(new THREE.BoxGeometry(w + 0.2, 0.12, 0.1), WALL, 0, 0.06, d / 2 + 0.05);
  if (home.owns(now.id)) {
    boards(now.places);
    for (const { find: f, place: p } of home.in(now.id)) put(shape(f), paint(f.hue), p.at[0], p.at[1] + (p.on === 'wall' ? 0 : f.size[1] / 2), p.at[2], p.turn);
  }
  const back = Math.max(w * 0.95, d * 0.95);
  camera.position.set(w * 0.08, h * 0.95 + back * 0.22, d / 2 + back * 0.75); camera.lookAt(0, h * 0.36, -d * 0.12); stage.shine({ x: 0, y: 0, z: 0 }); stage.sun.position.set(-3, 14, 12);
  const has = home.in(now.id).map((x) => x.find.name), left = Object.keys(TEST_FINDS).filter((id) => !visit.won.finds.includes(id));
  $('says').textContent = `${now.name}. ${home.owns(now.id) ? (has.length ? `Here: ${has.join(', ')}.` : 'It is empty.') : `${now.says}. ${now.price} coins.`}`;
  $('more').textContent = `${him.coins} coins. ${visit.won.finds.length} things found, ${home.chest.length} in the chest. ${full}`; full = '';
  const act = (text: string, f: () => void, off = false): HTMLButtonElement => { const b = document.createElement('button'); b.textContent = text; b.disabled = off; b.onclick = () => { f(); home.enter(now.id); keeper.now(); build(); }; return b; };
  $('acts').replaceChildren(...FLATS.filter((f) => f !== now).map((f) => act(`Go to: ${f.name}`, () => { now = f; })), ...(home.owns(now.id) ? [act('Find something', () => { visit.won.finds.push(left[0]); }, !left.length)] : [act(`Buy it for ${now.price}`, () => { home.buy(now.id, visit.earner); }, him.coins < now.price)]), act('Win 20000 coins', () => { him.coins += 20000; }),
    ...(home.owns(now.id) ? home.elsewhere(now.id).map((x) => act(`Bring here: ${x.find.name}, from ${x.at ? x.at.name.toLowerCase() : 'the chest'}`, () => { full = home.bring(x.id, now.id) ? '' : `There is no place left here for ${x.find.name.toLowerCase()}.`; })) : []));
}
home.enter(now.id); build();
void stage.run(() => {});
