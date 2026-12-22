// A small map: the floors round him from above, his own level light, what lies under it darker, what is over his head left out.
// It is drawn twice a second from the same boxes he walks on, so it is never out of date and needs no picture of its own.
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import type { Land } from '../../src/page/ground';

/** metres from the middle to its edge; floors this far over and under his feet are in it; the side of a square of the list; and of one of bare ground */
const WIDE = 48, OVER = 1.2, UNDER = 26, SIDE = 32, GRID = 4;
/** how light a floor so far (m) under his feet is */
const light = (under: number): string => { const g = Math.round(214 - 160 * Math.sqrt(Math.min(1, Math.max(0, (under - 0.6) / UNDER)))); return `rgb(${g}, ${g}, ${g - 6})`; };

export class FloorMap {
  private readonly at = new Map<string, Solid[]>();
  private readonly ink: CanvasRenderingContext2D;
  private wait = 0;
  constructor(private readonly canvas: HTMLCanvasElement, solids: readonly Solid[], private readonly land?: Land) {
    this.ink = canvas.getContext('2d')!;
    for (const s of solids) {
      // (only what lies flat and is wide enough to stand on)
      if (s.tone !== 'floor' || s.near || Math.min(s.hx, s.hz) < 0.4 || (s.rot && Math.hypot(s.rot.x, s.rot.z) > 0.02)) continue;
      const r = Math.hypot(s.hx, s.hz);
      for (let i = Math.floor((s.x - r) / SIDE); i <= Math.floor((s.x + r) / SIDE); i++) for (let k = Math.floor((s.z - r) / SIDE); k <= Math.floor((s.z + r) / SIDE); k++) { const id = `${i} ${k}`, list = this.at.get(id); if (list) list.push(s); else this.at.set(id, [s]); }
    }
    for (const list of this.at.values()) list.sort((a, b) => a.y - b.y);
  }
  draw(dt: number, feet: Vec, yaw: number): void {
    if ((this.wait -= dt) > 0) return; this.wait = 0.5;
    const { ink, canvas: { width: w } } = this, k = w / 2 / WIDE, near = new Set<Solid>();
    for (let i = Math.floor((feet.x - WIDE) / SIDE); i <= Math.floor((feet.x + WIDE) / SIDE); i++) for (let j = Math.floor((feet.z - WIDE) / SIDE); j <= Math.floor((feet.z + WIDE) / SIDE); j++) for (const s of this.at.get(`${i} ${j}`) ?? []) { const d = s.y + s.hy - feet.y; if (d < OVER && d > -UNDER) near.add(s); }
    ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, w, w);
    if (this.land) for (let x = Math.floor((feet.x - WIDE) / GRID) * GRID; x < feet.x + WIDE; x += GRID) for (let z = Math.floor((feet.z - WIDE) / GRID) * GRID; z < feet.z + WIDE; z += GRID) {
      if (Math.abs(x + GRID / 2) > 250 || Math.abs(z + GRID / 2) > 250) continue; const d = feet.y - this.land.height(x + GRID / 2, z + GRID / 2); if (d < -OVER || d > UNDER) continue;
      ink.fillStyle = light(d); ink.fillRect(w / 2 + (x - feet.x) * k, w / 2 + (z - feet.z) * k, GRID * k + 1, GRID * k + 1);
    }
    for (const s of [...near].sort((a, b) => a.y + a.hy - b.y - b.hy)) {
      const a = s.rot ? 2 * Math.atan2(s.rot.y, s.rot.w) : 0;
      ink.setTransform(k * Math.cos(a), -k * Math.sin(a), k * Math.sin(a), k * Math.cos(a), w / 2 + (s.x - feet.x) * k, w / 2 + (s.z - feet.z) * k);
      ink.fillStyle = light(feet.y - s.y - s.hy); ink.fillRect(-s.hx, -s.hz, s.hx * 2, s.hz * 2);
    }
    // he, and where he looks: north is up
    ink.setTransform(1, 0, 0, 1, w / 2, w / 2); ink.rotate(-yaw); ink.fillStyle = '#e2412f'; ink.strokeStyle = '#14181d'; ink.lineWidth = 2;
    ink.beginPath(); ink.moveTo(0, -20); ink.lineTo(13, 15); ink.lineTo(0, 8); ink.lineTo(-13, 15); ink.closePath(); ink.fill(); ink.stroke();
  }
}
