// A floor as large as the square's is a lid: whoever is above it sees something below only through one of its openings or past its edge, and the other way round. What can't be seen that way
// is not drawn. From the square, two thirds of the Night Market under it were drawn for nothing (24 December 2026).
//
//   const lid = new Lid(card.lid);  lid.look(camera);        // each picture
//   if (lid.hides(low, high)) …                              // a box that lies wholly on the other side, and shows through no opening
//
// It errs only on the safe side: every opening counts as larger than it is, and so does the lens. An opening outside the lens shows nothing, so the answer changes as he turns, in the very picture in which
// it does. What throws a shadow still has to throw it: that picture is not the lens's (Dress.shades).
import type * as THREE from 'three/webgpu';

/** a rectangle on the ground: x from, x to, z from, z to */
export type Flat = readonly [x0: number, x1: number, z0: number, z1: number];
/** `y`: its upper side (m); `thick`: how far down it reaches. All of it is solid and can't be seen through, but for the openings */
export interface Cover { y: number; thick: number; floor: Flat; openings: readonly Flat[] }
type P = readonly [x: number, y: number, z: number];

/** m that every opening counts as larger, on each side; the lens as so much wider; and how far the open ground beyond the edges reaches */
const MORE = .2, WIDER = 1.12, BEYOND = 600, /** nearer than this to the floor's own height nothing is hidden (m) */ LEAST = .25;
const dot = (a: P, b: P): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** what is left of a flat shape on the inner side of a plane through the eye; the shape's corners are measured from the eye */
function clipped(shape: P[], n: P): P[] {
  const out: P[] = []; for (let i = 0; i < shape.length; i++) { const a = shape[i]!, b = shape[(i + 1) % shape.length]!, da = dot(a, n), db = dot(b, n); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } } return out;
}

export class Lid {
  private readonly open: readonly Flat[]; private readonly eye = [0, 0, 0]; /** 1: the eye is over it, -1: under it, 0: in its height, and nothing is hidden */ private side = 0; /** for each opening in the lens: planes through the eye, and what shows through it is on the inner side of all of them */ private through: P[][] = [];
  constructor(private readonly of: Cover) {
    const [x0, x1, z0, z1] = of.floor, B = BEYOND;
    this.open = [...of.openings, [x0 - B, x0, z0 - B, z1 + B] as const, [x1, x1 + B, z0 - B, z1 + B] as const, [x0, x1, z0 - B, z0] as const, [x0, x1, z1, z1 + B] as const].map(([a, b, c, d]) => [a - MORE, b + MORE, c - MORE, d + MORE] as const);
  }
  look(lens: Pick<THREE.PerspectiveCamera, 'position' | 'quaternion' | 'fov' | 'aspect'>): void {
    const { x, y, z } = lens.position, { y: top, thick } = this.of; this.eye[0] = x; this.eye[1] = y; this.eye[2] = z; this.side = y > top + LEAST ? 1 : y < top - thick - LEAST ? -1 : 0; this.through = []; if (!this.side) return;
    const q = lens.quaternion, turned = (a: number, b: number, c: number): P => { const u: P = [q.x, q.y, q.z], t = cross(u, [a, b, c]).map((v) => v * 2) as unknown as P, w = cross(u, t); return [a + q.w * t[0] + w[0], b + q.w * t[1] + w[1], c + q.w * t[2] + w[2]]; };
    const up = Math.tan(lens.fov * Math.PI / 360) * WIDER, wide = up * lens.aspect, sides = [turned(1, 0, -wide), turned(-1, 0, -wide), turned(0, 1, -up), turned(0, -1, -up)];
    // (the side the eye is on: the opening begins there, and its other rim only takes away)
    const h = (this.side > 0 ? top : top - thick) - y;
    for (const [x0, x1, z0, z1] of this.open) {
      let shape: P[] = [[x0 - x, h, z0 - z], [x1 - x, h, z0 - z], [x1 - x, h, z1 - z], [x0 - x, h, z1 - z]]; for (const n of sides) if (shape.length) shape = clipped(shape, n); if (shape.length < 3) continue;
      const m: P = [0, 1, 2].map((k) => shape.reduce((s, p) => s + p[k]!, 0) / shape.length) as unknown as P;
      this.through.push(shape.map((a, i) => { const n = cross(a, shape[(i + 1) % shape.length]!); return dot(n, m) < 0 ? [-n[0], -n[1], -n[2]] as const : n; }));
    }
  }
  /** Does nothing of this box show? */
  hides(low: readonly number[], high: readonly number[]): boolean {
    const { side, eye, of } = this; if (!side || (side > 0 ? high[1]! > of.y - of.thick : low[1]! < of.y)) return false;
    for (const planes of this.through) if (planes.every((n) => n.reduce((s, v, k) => s + v * ((v > 0 ? high[k]! : low[k]!) - eye[k]!), 0) >= 0)) return false;
    return true;
  }
}

/** Phones only: a computer draws all of it as ever, and has none */
export const lidsFor = (cards: readonly { id: string; lid?: Cover }[], phone: boolean): { id: string; lid: Lid }[] => (phone ? cards.flatMap(({ id, lid }) => (lid ? [{ id, lid: new Lid(lid) }] : [])) : []);
