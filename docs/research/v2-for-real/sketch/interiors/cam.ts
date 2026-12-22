// The game's own third-person camera in empty rooms of known clear size. How often is the hero in the picture, and from how far?
import { Physics, type BoxCol } from './repo/src/core/physics';
import { SpringCamera } from './repo/src/actors/camera';
import { M } from './repo/src/metrics';
const q = (l: number[], p: number) => +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(2);
export async function run() {
  const rows: any[] = [], phys = await Physics.create(); let at = 0;
  const sizes: [number, number][] = [[1.05, 6], [1.5, 6], [1.9, 6], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [4, 6], [6, 6], [8, 8]];
  for (const [w, d] of sizes) for (const h of [2.5, 3.25]) {
    const ox = (at += 40), t = .1, boxes: BoxCol[] = [
      { x: ox, y: -.1, z: 0, hx: w / 2 + 1, hy: .1, hz: d / 2 + 1 }, { x: ox, y: h + .1, z: 0, hx: w / 2 + 1, hy: .1, hz: d / 2 + 1 },
      { x: ox - w / 2 - t, y: h / 2, z: 0, hx: t, hy: h / 2, hz: d / 2 + 1 }, { x: ox + w / 2 + t, y: h / 2, z: 0, hx: t, hy: h / 2, hz: d / 2 + 1 },
      { x: ox, y: h / 2, z: -d / 2 - t, hx: w / 2 + 1, hy: h / 2, hz: t }, { x: ox, y: h / 2, z: d / 2 + t, hx: w / 2 + 1, hy: h / 2, hz: t }];
    phys.addStatic(boxes); phys.step(); phys.step();
    for (const [name, aspect] of [['wide', 16 / 9], ['tall', 9 / 19.5]] as const) for (const moving of [true, false]) {
      const dist: number[] = []; let shown = 0, n = 0;
      const nx = 3, nz = 3, r = M.bodyRadius + .02;
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) for (let a = 0; a < 16; a++) {
        const cam = new SpringCamera(phys); cam.yaw = a / 16 * Math.PI * 2; cam.pitch = -.1; cam.shakes = 0;
        const feet = { x: ox + (w / 2 - r) * (i - 1), y: 0, z: (d / 2 - r) * (k - 1) };
        for (let s = 0; s < 120; s++) cam.update(1 / 60, feet, aspect, undefined, moving ? { x: .01, y: 1 } : undefined);
        n++; if (cam.heroShown) shown++; dist.push(Math.hypot(cam.eye.x - feet.x, cam.eye.z - feet.z));
      }
      rows.push({ room: `${w}x${d}x${h}`, view: name, stick: moving ? 'moving' : 'still', heroShown: +(shown / n).toFixed(2), lensBackP10: q(dist, .1), lensBackP50: q(dist, .5) });
    }
  }
  return rows.map((r) => `${r.room.padEnd(12)} ${r.view} ${r.stick.padEnd(6)} shown ${(r.heroShown * 100).toFixed(0).padStart(3)}%  lens back p10 ${r.lensBackP10}  p50 ${r.lensBackP50}`).join('\n');
}
