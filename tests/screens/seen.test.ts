// What a street does to the show (row R7): nothing hangs before his face where people stand, and a few screens show another cut.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { corner, SCREENS } from '../../pages/screens/corner';
import { cropOf, CUTS, cutsAt, cutsOf, FACE, frameOf, type Screen } from '../../src/screens/screens';

const ground = corner(), street = new THREE.Mesh(ground.shape.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster();
type Eye = { eye: readonly number[]; yaw: number; pitch: number; fov: number };
// the marked places, and the walk of the film
const PLACES: Record<string, Eye> = { ...(ground.spots as unknown as Record<string, Eye>) };
for (const k of [0.25, 0.5, 0.75, 1]) { const e = k * k * (3 - 2 * k), m = (a: number, b: number): number => a + (b - a) * e; PLACES[`walk ${k}`] = { eye: [m(3, -1.2), 1.65, m(-0.4, -7.4)], yaw: m(17, 26), pitch: m(8, 12), fov: m(66, 58) }; }

/** The screens that one sees more than half of, large enough to know a face on, and yet something hangs before his eyes or his mouth */
function covered(list: readonly Screen[]): string[] {
  const out: string[] = [];
  for (const [name, spot] of Object.entries(PLACES)) {
    const eye = new THREE.Vector3(...(spot.eye as [number, number, number])), cam = new THREE.PerspectiveCamera(spot.fov, 16 / 9, 0.1, 400); cam.position.copy(eye); cam.rotation.set(spot.pitch * Math.PI / 180, spot.yaw * Math.PI / 180, 0, 'YXZ'); cam.updateMatrixWorld(true);
    for (const s of list) {
      const f = frameOf(s), mid = new THREE.Vector3().applyMatrix4(f), far = mid.distanceTo(eye), front = new THREE.Vector3(0, 0, 1).transformDirection(f).dot(eye.clone().sub(mid).normalize()), on = mid.clone().project(cam);
      if (Math.atan(s.wide / far) * 180 / Math.PI < 4 || front < 0.25 || Math.abs(on.x) > 0.95 || Math.abs(on.y) > 0.95 || on.z > 1) continue;
      const free = (x: number, y: number): boolean => { const to = new THREE.Vector3(x * s.wide, y * s.tall, 0.06).applyMatrix4(f).sub(eye), long = to.length(); ray.set(eye, to.normalize()); ray.far = long - 0.02; return !ray.intersectObject(street, false).length; };
      const c = cropOf(s.wide, s.tall), across = (n: number): number[] => Array.from({ length: n }, (_, i) => i); let hid = 0, seen = 0;
      for (const i of across(4)) for (const j of across(4)) if (!free((FACE[0] + (FACE[2] - FACE[0]) * i / 3 - 0.5) / c[0], (FACE[1] + (FACE[3] - FACE[1]) * j / 3 - 0.5) / c[1])) hid++;
      if (hid) for (const i of across(6)) for (const j of across(6)) if (free((i + 0.5) / 6 - 0.5, (j + 0.5) / 6 - 0.5)) seen++;
      if (hid && seen > 18) out.push(`${name}: ${s.id}`);
    }
  }
  return out;
}

describe('from where people stand', () => {
  it('nothing hangs before his eyes or his mouth', () => { expect(covered(SCREENS)).toEqual([]); }, 120_000);
  it('and something did: an awning before one, a balcony before another', () => {
    const was = { corner: { at: [-4.4, 3.35, -9], wide: 1.7, tall: 0.96 }, over: { at: [3.5, 6.1, -17] } } as unknown as Record<string, Partial<Screen>>;
    const found = covered(SCREENS.filter((s) => was[s.id]).map((s) => ({ ...s, ...was[s.id] }))).join(); expect(found).toContain('corner: corner'); expect(found).toContain('corner: over');
  }, 120_000);
});

describe('another cut now and then', () => {
  const moments = Array.from({ length: 240 }, (_, i) => cutsAt(SCREENS, i * 0.5));
  it('two or three at a time, not always the same, and never all at once', () => {
    for (const m of moments) { expect(m.size).toBeGreaterThanOrEqual(2); expect(m.size).toBeLessThanOrEqual(3); }
    expect(new Set(moments.flatMap((m) => [...m.keys()])).size).toBeGreaterThan(8);
    const key = (m: Map<number, unknown>): number[] => [...m.keys()]; moments.slice(1).forEach((m, i) => { expect(key(m).filter((k) => !moments[i]!.has(k)).length).toBeLessThanOrEqual(1); });
  });
  it('never cuts his face, and the great wall always shows the whole', () => {
    const wall = SCREENS.findIndex((s) => s.id === 'wall'); for (const m of moments) expect(m.has(wall)).toBe(false);
    const cut = (s: Screen, k: readonly number[]): boolean => { const c = cropOf(s.wide, s.tall); return [0, 1].some((i) => k[i]! - c[i]! * k[2]! / 2 > FACE[i]! || k[i]! + c[i]! * k[2]! / 2 < FACE[i + 2]!); };
    for (const s of SCREENS) for (const k of cutsOf(s)) expect(cut(s, k), s.id).toBe(false);
    // the tall sign would lose half of him, so it has none
    const tall = SCREENS.find((s) => s.id === 'over')!; expect(cut(tall, CUTS[0]!)).toBe(true); expect(cutsOf(tall)).toEqual([]);
  });
});
