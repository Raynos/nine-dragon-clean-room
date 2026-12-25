import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { TURNS, walksSeen } from '../../src/draw/walks';

const thing = (x: number, ...kids: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); g.position.x = x; if (kids.length) g.add(...kids); return g; };
const at = (o: THREE.Object3D): number => o.matrixWorld.elements[12];

it('works out what is seen for every picture, and what is hidden in turns', () => {
  const scene = new THREE.Scene(), leaf = thing(1), seen = thing(10, leaf), dark = thing(1), hidden = thing(100, dark), all = thing(0, seen, hidden); scene.add(all); hidden.visible = false; walksSeen(scene);
  scene.updateMatrixWorld(); expect([at(leaf), at(dark)]).toEqual([11, 101]); // (new: at once, though hidden)
  leaf.position.x = 2; dark.position.x = 2; scene.updateMatrixWorld(); expect(at(leaf)).toBe(12);
  for (let i = 0; i < TURNS; i++) scene.updateMatrixWorld(); expect(at(dark)).toBe(102);
});
it('has a hidden thing right in the picture in which it is shown, with all that moved over it', () => {
  const scene = new THREE.Scene(), dark = thing(1), still = thing(5, dark), hidden = thing(100, still), all = thing(0, hidden); scene.add(all); hidden.visible = false; for (const o of [hidden, still, dark]) { o.updateMatrix(); o.matrixAutoUpdate = false; } walksSeen(scene);
  scene.updateMatrixWorld(); expect(at(dark)).toBe(106);
  for (let turn = 0; turn < TURNS * 2; turn++) { all.position.x += 1000; hidden.visible = false; scene.updateMatrixWorld(); all.position.x += 7; scene.updateMatrixWorld(); hidden.visible = true; scene.updateMatrixWorld(); expect(at(dark)).toBe(all.position.x + 106); }
});
it('leaves a skin and a lens their own work', () => {
  const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), post = thing(3, lens); scene.add(post); walksSeen(scene); scene.updateMatrixWorld(); expect(at(lens)).toBe(3); expect(lens.matrixWorldInverse.elements[12]).toBe(-3);
});
it('tells of each thing on the way: the seen ones in every picture, a new hidden one at once', () => {
  const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), held = thing(1), seen = thing(1, lens), dark = thing(1), hidden = thing(1, dark); lens.add(held); hidden.visible = false; scene.add(seen, hidden); let met: THREE.Object3D[] = []; walksSeen(scene, (o) => met.push(o));
  scene.updateMatrixWorld(); expect(met).toHaveLength(6); expect(new Set(met)).toEqual(new Set([scene, seen, lens, held, hidden, dark]));
  met = []; const late = thing(1); seen.add(late); scene.updateMatrixWorld(); expect(met).toContain(late); expect(met.slice(0, 5)).toEqual([scene, seen, lens, held, late]);
});
it('has right whatever is turned, hung elsewhere for a while, or turned and turned back between two pictures', () => {
  const scene = new THREE.Scene(), leaf = thing(1), door = thing(10, leaf), other = thing(500), wall = thing(0, door), all = thing(0, wall, other); scene.add(all); walksSeen(scene); const goes = (): void => scene.updateMatrixWorld(); goes(); goes();
  door.rotation.y = Math.PI; goes(); expect(at(leaf)).toBeCloseTo(9); door.scale.setScalar(2); goes(); expect(at(leaf)).toBeCloseTo(8);
  // under another parent; and gone for a while, during which that parent moved
  other.add(door); goes(); expect(at(door)).toBe(510); other.remove(door); other.position.x = 600; goes(); other.add(door); goes(); expect([at(door), at(leaf)]).toEqual([610, 608]);
  // somebody turns it, works out where it is, and turns it back: it has to come back too
  door.position.x = 90; door.updateMatrixWorld(true); door.position.x = 10; goes(); expect([at(door), at(leaf)]).toEqual([610, 608]);
  door.rotation.y = 0; door.updateMatrixWorld(true); door.rotation.y = Math.PI; goes(); expect(at(leaf)).toBeCloseTo(608);
});
it('takes whatever has its matrix written by hand for moved: a set of walls that comes later into a district that stands, a bone, a door', () => {
  const scene = new THREE.Scene(), district = thing(211), skin = thing(5), head = thing(1); scene.add(district, skin); walksSeen(scene); for (let i = 0; i < 3; i++) scene.updateMatrixWorld();
  const walls = thing(0), set = thing(0); for (const o of [walls, set]) o.matrixAutoUpdate = false; walls.add(set); district.add(walls); scene.updateMatrixWorld(); expect([at(walls), at(set)]).toEqual([211, 211]);
  const late = thing(0); late.matrixAutoUpdate = false; walls.add(late); scene.updateMatrixWorld(); expect(at(late)).toBe(211);
  head.matrixAutoUpdate = false; skin.add(head); scene.updateMatrixWorld(); head.matrix.setPosition(3, 0, 0); scene.updateMatrixWorld(); expect(at(head)).toBe(8);
});
it('puts a thumb back whose arm was turned and turned back between two pictures, when only the grip was asked for', () => {
  const scene = new THREE.Scene(), grip = thing(1), thumb = thing(2), arm = thing(0, grip, thumb); scene.add(arm); walksSeen(scene); scene.updateMatrixWorld(); scene.updateMatrixWorld();
  arm.rotation.z = 1; arm.updateMatrixWorld(true); arm.rotation.z = 0; grip.updateWorldMatrix(true, false); expect(at(thumb)).not.toBeCloseTo(2); scene.updateMatrixWorld(); expect([at(grip), at(thumb)]).toEqual([1, 2]);
});
it('puts back what was stretched along one axis, whether its own matrix or only its place in the world was worked out meanwhile', () => {
  for (const axis of ['x', 'y', 'z'] as const) for (const asks of [(o: THREE.Object3D) => { o.updateMatrixWorld(true); }, (o: THREE.Object3D) => { o.updateMatrix(); }]) {
    const scene = new THREE.Scene(), leaf = thing(1), arm = thing(0, leaf); leaf.position.set(1, 1, 1); scene.add(arm); walksSeen(scene); scene.updateMatrixWorld(); scene.updateMatrixWorld();
    arm.scale[axis] = 2; asks(arm); arm.scale[axis] = 1; scene.updateMatrixWorld(); expect(arm.matrixWorld.elements).toEqual(new THREE.Matrix4().elements); expect(leaf.matrixWorld.elements.slice(12, 15)).toEqual([1, 1, 1]);
    leaf.scale[axis] = 2; asks(leaf); leaf.scale[axis] = 1; scene.updateMatrixWorld(); expect(leaf.matrixWorld.elements).toEqual(new THREE.Matrix4().setPosition(1, 1, 1).elements);
  }
});
it('has a limb right that hung elsewhere for a moment and was asked for there', () => {
  const scene = new THREE.Scene(), ring = thing(1), hand = thing(3, ring), arm = thing(10, hand), other = thing(500); scene.add(arm, other); walksSeen(scene); scene.updateMatrixWorld(); scene.updateMatrixWorld();
  other.add(hand); hand.updateWorldMatrix(true, true); arm.add(hand); scene.updateMatrixWorld(); expect([at(hand), at(ring)]).toEqual([13, 14]);
  other.add(hand); scene.updateMatrixWorld(); expect([at(hand), at(ring)]).toEqual([503, 504]);
});
/** Every visible thing whose drawn place isn't the one worked out from nothing, down from the scene */
function wrong(scene: THREE.Scene): string[] {
  const out: string[] = [], down = (o: THREE.Object3D, over: THREE.Matrix4): void => {
    if (!o.visible) return; const own = o.matrixAutoUpdate ? new THREE.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix, at = new THREE.Matrix4().multiplyMatrices(over, own);
    if (o.matrixWorld.elements.some((v, i) => Math.abs(v - at.elements[i]!) > 1e-6 * Math.max(1, Math.abs(v)))) out.push(o.name); for (const c of o.children) down(c, at);
  }; down(scene, new THREE.Matrix4()); return out;
}
it('draws everything where it stands, whatever comes, goes, moves, hides, hangs elsewhere or has its matrix written by hand', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let n = seed * 7919; const dice = (many: number): number => { n = (Math.imul(n, 1103515245) + 12345) >>> 0; return (n >>> 12) % many; }, scene = new THREE.Scene(), all: THREE.Object3D[] = [], homes = (): THREE.Object3D => (all.length && dice(4) ? all[dice(all.length)]! : scene);
    const under = (o: THREE.Object3D, maybe: THREE.Object3D): boolean => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === maybe) return true; return false; }, hung = (o: THREE.Object3D, to: THREE.Object3D): void => { if (!under(to, o)) to.add(o); };
    walksSeen(scene); for (let picture = 0; picture < 220; picture++) {
      for (let k = dice(4); k > 0; k--) {
        const o = all[dice(Math.max(1, all.length))], what = dice(10);
        if (!o || (what === 0 && all.length < 60)) { const q = dice(6) ? new THREE.Group() : new THREE.PerspectiveCamera(); q.name = `${seed}.${all.length}`; q.matrixAutoUpdate = dice(3) > 0; q.position.set(dice(50), dice(50), dice(50)); if (!q.matrixAutoUpdate) q.matrix.setPosition(dice(90), 0, 0); homes().add(q); all.push(q); continue; }
        if (what === 1) o.position.x += 1 + dice(9); else if (what === 2) o.rotation.y += 0.3; else if (what === 3) o.scale.setScalar(1 + dice(3)); else if (what === 4) o.visible = !o.visible; else if (what === 5) hung(o, homes()); else if (what === 6) o.parent?.remove(o); else if (what === 7) { if (!o.matrixAutoUpdate) o.matrix.setPosition(dice(90), dice(9), 0); }
        else if (what === 9) { /* a limb is turned with all that hangs on it, turned back, and only one of them is asked for */ const l = all.filter((q) => under(q, o)), was = o.rotation.z; o.rotation.z = was + 1; o.updateMatrixWorld(true); o.rotation.z = was; if (l.length) l[dice(l.length)]!.updateWorldMatrix(true, false); }
        else { /* somebody asks where it would be, and puts it back */ const { x } = o.position; o.position.x = x + 40; o.updateMatrixWorld(true); o.position.x = x; if (!o.matrixAutoUpdate) o.updateMatrixWorld(true); }
      }
      scene.updateMatrixWorld(); expect(wrong(scene), `seed ${seed}, picture ${picture}`).toEqual([]);
    }
  }
});
