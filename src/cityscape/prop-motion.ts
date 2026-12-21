// Rotation-only Foundry loops. One shared vertex/index buffer, one atlas,
// no per-frame vertex upload. The fixed base owns the rotating draw ranges.
import * as T from 'three/webgpu';

type Joint = {
  parent: number;
  pivot: number[];
  period: number;
  keys: number[];
  start: number;
};

export function readMotion(bytes: Uint8Array, count: number): Joint[] {
  const tracks: Joint[] = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(tracks) || !tracks.length || tracks.length>16) throw Error('Invalid prop motion');
  let start = 0;
  for (const [i,t] of tracks.entries()) {
    if (!Number.isInteger(t.start) || t.start%3 || t.start<=start || t.start>=count ||
        !Number.isInteger(t.parent) || t.parent<0 || t.parent>i ||
        !Number.isFinite(t.period) || t.period<=0 ||
        !Array.isArray(t.pivot) || t.pivot.length!==3 || !t.pivot.every(Number.isFinite) ||
        !Array.isArray(t.keys) || t.keys.length<8 || t.keys.length%4 || !t.keys.every(Number.isFinite))
      throw Error('Invalid prop joint');
    start = t.start;
  }
  return tracks;
}

export function propMotion(base: T.Mesh, tracks: Joint[]) {
  const parts = [base], source = base.geometry;
  const n = source.index!.count;
  source.setDrawRange(0,tracks[0].start);
  const rot = new T.Quaternion(), next = new T.Quaternion();
  const offset = new T.Vector3();
  const joints = tracks.map(({parent, pivot, keys, period, start}, i) => {
    const g = new T.BufferGeometry();
    for (const [name,attr] of Object.entries(source.attributes)) g.setAttribute(name,attr);
    g.setIndex(source.index);
    g.setDrawRange(start,(tracks[i+1]?.start ?? n)-start);
    g.boundingSphere = source.boundingSphere;
    const part = new T.Mesh(g, base.material);
    part.name = base.name+' • '+(i+1);
    part.layers.mask = base.layers.mask;
    parts[parent].add(part);
    parts.push(part);
    return {part, keys, period, centre: new T.Vector3().fromArray(pivot)};
  });
  return {
    update(seconds: number) {
      for (const joint of joints) {
        const { keys, centre, part, period } = joint;
        const k = (seconds % period)/period*(keys.length/4-1);
        const a = Math.floor(k);
        rot.fromArray(keys,4*a).slerp(next.fromArray(keys,4*a+4),k-a).normalize();
        part.quaternion.copy(rot);
        // Each mesh stays in the model's original coordinate system.
        part.position.copy(centre).sub(offset.copy(centre).applyQuaternion(rot));
      }
    },
    dispose() {
      for (const {part} of joints) part.geometry.dispose();
    },
  };
}
