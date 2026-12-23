// The edge of the sun's shade. three.js reads its map at five places, turned anew for every pixel, and leaves the rest to a filter over time that this game
// does not have: under every person at noon the edge was a cloud of dots. Here the same few points are read at the same places for all pixels, each weighed
// by how much of a soft square five points wide it covers (Castano, "Shadow mapping summary", 2013): an even edge, 30 cm wide by day, and no steps when a
// low sun draws it out. Cost: nine reads for five; on a phone four.
import type * as THREE from 'three/webgpu';
import { reference, renderGroup, texture } from 'three/tsl';
import { Fn, float, floor, vec2 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
interface Asked { depthTexture: THREE.DepthTexture; shadowCoord: N; shadow: THREE.LightShadow }
/** `wide`: five points of the map across, else three */
export const softShade = (wide: boolean): N => Fn(({ depthTexture, shadowCoord, shadow }: Asked) => {
  const size: N = (reference('mapSize', 'vec2', shadow as any) as N).setGroup(renderGroup), one: N = vec2(1).div(size).toVar();
  const at: N = shadowCoord.xy.mul(size).toVar(), low: N = floor(at.add(.5)).toVar(), s: N = at.x.add(.5).sub(low.x).toVar(), t: N = at.y.add(.5).sub(low.y).toVar(), from: N = low.sub(.5).mul(one).toVar();
  const reads = (u: N, v: N): N => (texture(depthTexture, from.add(vec2(u, v).mul(one))) as N).compare(shadowCoord.z);
  // how much each column (or row) of points weighs, and where between two of them the card's own filter has to read
  const of = (k: N): [much: N, where: N][] => wide
    ? [[float(4).sub(k.mul(3)), float(3).sub(k.mul(2)).div(float(4).sub(k.mul(3))).sub(2)], [float(7), float(3).add(k).div(7)], [k.mul(3).add(1), k.div(k.mul(3).add(1)).add(2)]]
    : [[float(3).sub(k.mul(2)), float(2).sub(k).div(float(3).sub(k.mul(2))).sub(1)], [k.mul(2).add(1), k.div(k.mul(2).add(1)).add(1)]];
  const across = of(s).map(([m, w]) => [m.toVar(), w.toVar()] as const), down = of(t).map(([m, w]) => [m.toVar(), w.toVar()] as const); let sum: N = float(0);
  for (const [mu, u] of across) for (const [mv, v] of down) sum = sum.add(mu.mul(mv).mul(reads(u, v)));
  return sum.div(wide ? 144 : 16);
});
