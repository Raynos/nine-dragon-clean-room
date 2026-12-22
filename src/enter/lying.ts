// How somebody lies on a bed, sleeps over a table, and makes themselves small: bends for a body of the crowd (crowd/poses.ts).
import { Quaternion, Vector3 } from 'three';
import type { Bend } from '../crowd/poses';

const X = new Vector3(1, 0, 0), q = new Quaternion(), r = new Quaternion(), side = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.35);
/** turns one bone over its own sideways axis, and all that hangs on it */
const over = (d: Parameters<Bend>[0], bone: string, by: number): void => { const i = d.rig.id[bone], p = d.rig.parent[i]; if (i === undefined) return; q.copy(d.wq[i]).premultiply(r.setFromAxisAngle(X, by)); d.q[i].copy(p < 0 ? q : r.copy(d.wq[p]).invert().multiply(q)); };
/** on the back, the feet the way they face, breathing */
export const lie: Bend = (d, t) => {
  const { id } = d.rig, low = 0.13 + 0.006 * Math.sin(t * 1.3), long = d.wp[id.hips].y;
  // (the whole of them goes over backwards, about the hips; the legs lie flat, one a little bent)
  over(d, 'hips', -Math.PI / 2); d.hips.set(0, low, -long * 0.05); d.solve();
  for (const [k, up] of [['L', 0.04], ['R', 0.16]] as const) { const x = Math.sign(d.rig.restPos[id['thigh' + k]].x) * 0.1, h = d.wp[id['thigh' + k]], l = d.rig.m.H * 0.47; d.reach('thigh' + k, 'shin' + k, 'foot' + k, new Vector3(x * (k === 'R' ? 1.7 : 1), low, h.z + l * (k === 'R' ? 0.9 : 0.99)), new Vector3(x * 4, 1, 0)); d.aim('foot' + k, 'toe' + k, x * 2, 0.75 + up, 0.5); }
  d.arm('L', [0.35, -0.05, 0.95], [-0.75, 0.35, 0.6]); d.arm('R', [0.4, -0.08, 0.95], [0.1, 0, 1]); d.solve();
  const h = id.head; d.q[h].multiply(side); d.solve();
};
/** sitting, the arms on the table and the head on the arms */
export const doze: Bend = (d, t) => {
  const b = 0.02 * Math.sin(t * 1.2); over(d, 'spine', 0.42 + b); d.solve(); over(d, 'chest', 0.35); d.solve();
  d.arm('L', [0.12, -0.45, 0.85], [-0.8, 0.12, 0.55]); d.arm('R', [0.12, -0.5, 0.85], [-0.8, 0.05, 0.6]); over(d, 'neck', 0.35); d.solve(); over(d, 'head', 0.3); d.solve();
};
