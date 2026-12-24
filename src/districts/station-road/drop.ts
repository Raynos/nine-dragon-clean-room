// The edge of a street over the drop: a kerb, and the railing out of the art catalogue, with gaps where one may jump or throw the grapple. For Station Road
// (edge.ts) and the street that goes on from it to the south (../station-road-south). Near him the railing is drawn finely (3,800 triangles for 2 m), from
// FINE on in its flat form (136): two draws, however long the street is.
import * as THREE from 'three/webgpu';
import { Green } from '../../look/green/green';
import { openStationRoad } from '../../look/catalogue/station-road';
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { turned, Y } from './plan';

/** metres */
const FINE = 26, STEP = 2, HIGH = 1.15, /** so high over the railing he is held on foot */ HOLDS = 8;
const KERB: Paint = { scan: 'paving-granite', tint: [.8, .8, .8], wet: .8, grime: .9 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.7, .7, .7], wet: .9, grime: 1 };
interface Run { at: V3; turn: number; long: number }
export interface Post { at: V3; turn: number; wide: number }
const along = ({ at, turn }: Run, x: number, z = 0): V3 => { const t = turn * Math.PI / 180; return [at[0] + Math.cos(t) * x + Math.sin(t) * z, at[1], at[2] - Math.sin(t) * x + Math.cos(t) * z]; };
export interface Drop { /** where each piece of railing stands; none in a gap */ PIECES: readonly Post[]; kerb(s: Shape): void; solids(): Solid[]; railing(): Promise<{ things: THREE.Object3D[]; draw(eye: THREE.Vector3): void }> }

/** `rails`: where the paving ends, from its left to its right end as seen from the street. `gaps`: their middles (z) and half their width. `more`: railing
 *  that stands somewhere else, and goes into the same two draws */
export function drop(rails: readonly (readonly [number, number, number, number])[], gaps: readonly (readonly [number, number])[] = [], more: readonly Post[] = [], /** the paving's height */ up = Y): Drop {
  const RUNS: readonly Run[] = rails.map(([a, b, c, d]) => ({ at: [a, up, b], turn: Math.atan2(-(d - b), c - a) * 180 / Math.PI, long: Math.hypot(c - a, d - b) }));
  const PIECES: readonly Post[] = RUNS.flatMap((q) => { const n = Math.max(1, Math.round(q.long / STEP)), wide = q.long / n; return Array.from({ length: n }, (_, i) => ({ at: along(q, wide * (i + .5), -.12), turn: q.turn, wide })); }).filter(({ at }) => !gaps.some(([z, half]) => Math.abs(at[2] - z) < half));
  const ALL: readonly Post[] = [...PIECES.map((q): Post => ({ ...q, at: [q.at[0], q.at[1] + .1, q.at[2]] })), ...more];
  /** the kerb, all along, also in the gaps: there it is the edge he jumps from */
  function kerb(s: Shape): void {
    for (const q of RUNS) s.at(q.at, q.turn, () => { s.box([-.02, -.45, -.26], [q.long + .02, .1, .04], KERB, { bevel: .015 }); s.box([-.02, -.9, -.2], [q.long + .02, -.45, -.02], UNDER, {});
      // a ledge outside it, over the strip of plain ground the city has there
      s.box([-.02, -.45, -.78], [q.long + .02, .035, -.24], UNDER, { bevel: .015 }); });
  }
  const bars = (): Solid[] => ALL.map(({ at, turn, wide }) => ({ x: at[0], y: at[1] + HIGH / 2 - .05, z: at[2], hx: wide / 2, hy: HIGH / 2 + .05, hz: .06, rot: turned(turn), tone: 'wall' }));
  /** over the railing at the drop, not in its gaps, an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`): a leap at a run took him over */
  const guards = (): Solid[] => PIECES.map(({ at, turn, wide }) => ({ x: at[0], y: at[1] + HIGH + HOLDS / 2, z: at[2], hx: wide / 2 + /* (so they overlap where two straight runs meet at an angle) */ .25, hy: HOLDS / 2 + .05, hz: .06, rot: turned(turn), tone: 'wall', edge: -1 }));
  /** the ledge outside it, as `kerb` draws it: whoever lands there stands on it */
  const ledges = (): Solid[] => RUNS.map((q) => { const [x, , z] = along(q, q.long / 2, -.51); return { x, y: up - .2075, z, hx: q.long / 2 + .02, hy: .2425, hz: .27, rot: turned(q.turn), tone: 'floor' }; });
  const solids = (): Solid[] => [...bars(), ...guards(), ...ledges()];

  /** the railing itself, and what lays it out anew as he walks */
  async function railing(): Promise<{ things: THREE.Object3D[]; draw(eye: THREE.Vector3): void }> {
    if (!RUNS.length) return { things: [], draw() { /* (a part without a drop: ../last-roof) */ } };
    const props = await openStationRoad(), mats = ALL.map(({ at, turn, wide }) => new THREE.Matrix4().compose(new THREE.Vector3(at[0], at[1], at[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn * Math.PI / 180), new THREE.Vector3(wide / STEP, 1, 1)));
    const make = (near: 2 | 0): THREE.InstancedMesh => { const g = new Green(); props.put(g, 'railing', { near }); const m = new THREE.InstancedMesh(g.build(), props.material(), ALL.length); m.name = `the railing at the drop, ${near ? 'near' : 'far'}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }, fine = make(2), flat = make(0);
    const was = new THREE.Vector3(Infinity, 0, 0);
    const draw = (eye: THREE.Vector3): void => {
      if (was.distanceTo(eye) < 2) return; was.copy(eye); let a = 0, b = 0;
      ALL.forEach(({ at }, i) => { if (Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z) < FINE) fine.setMatrixAt(a++, mats[i]!); else flat.setMatrixAt(b++, mats[i]!); });
      fine.count = a; flat.count = b; fine.visible = a > 0; flat.visible = b > 0; fine.instanceMatrix.needsUpdate = flat.instanceMatrix.needsUpdate = true;
    };
    draw(new THREE.Vector3(RUNS[0]!.at[0], up, RUNS[0]!.at[2])); return { things: [fine, flat], draw };
  }
  return { PIECES, kerb, solids, railing };
}
