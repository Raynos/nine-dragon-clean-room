import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import { fall, G, heatAt, type FireSky } from './festival-sky';

type Blocked = (direction: Vector3, length: number) => boolean;

/** A photograph of the two swallows. Project the luminous tips, not
 * the box around each shell. A ray to each heart checks the roofline. */
export function bothInView(sky: FireSky, camera: PerspectiveCamera, blocked: Blocked): boolean {
  const point = new Vector3(), centre = new Vector3();
  for (const index of [2,5]) {
    const shell = sky.shells[index]!;
    if (!shell.patterned || shell.age < .16 || !shell.live) return false;
    let count = 0, low = 1, high = -1;
    centre.set(0,0,0);
    for (const a of shell.stars) {
      const t = shell.age - a.start;
      if (heatAt(a,t) < a.power * .32) continue;
      const d = fall(t,a.drag), w = t - d;
      point.set(shell.x + a.vx*d + .81*w, shell.y + a.vy*d - G/a.drag*w, shell.z + a.vz*d);
      centre.add(point);
      point.project(camera);
      if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || Math.abs(point.z) > 1) return false;
      low = Math.min(low,point.y);
      high = Math.max(high,point.y);
      count++;
    }
    if (count < shell.stars.length * .76 || high - low < .105) return false;
    centre.divideScalar(count).sub(camera.position);
    const distance = centre.length();
    if (!distance || blocked(centre.divideScalar(distance),distance)) return false;
  }
  return true;
}
