// A cat's body as numbers: standing and sitting, with where its fur is pale or striped, its eyes, and how its legs go. For the cats of the western stair (districts/temple-stair-low/cats-look.ts) and those that go about in the city (moving/forms.ts).
import * as THREE from 'three/webgpu';

type P = readonly [x: number, y: number, z: number];
/** pale (belly, paws, muzzle), where its stripes are, eyes */ type Tone = readonly [pale: number, stripes: number, eye: number];
/** when this leg swings (rad), how much, and how far it goes down with the head to a bowl */ type Moves = readonly [phase: number, swings: number, head: number];
const FUR: Tone = [0, 1, 0], HEAD: Tone = [0, .6, 0], PALE: Tone = [1, 0, 0], EYE: Tone = [0, 0, 1], NONE: Moves = [0, 0, 0], NODS: Moves = [0, 0, 1];
export class Body {
  /** `less`: of its rounds, for one seen from afar */ constructor(private readonly less = 1) {}
  readonly p: number[] = []; readonly n: number[] = []; readonly tone: number[] = []; readonly moves: number[] = []; readonly index: number[] = [];
  private put(at: THREE.Vector3, out: THREE.Vector3, tone: Tone, moves: Moves): void { this.p.push(at.x, at.y, at.z); this.n.push(out.x, out.y, out.z); this.tone.push(...tone); this.moves.push(...moves); }
  ball([x, y, z]: P, [a, b, c]: P, lean: number, tone: Tone, moves: Moves = NONE, wide = 10, tall = 7): void {
    wide = Math.max(4, Math.round(wide * this.less)); tall = Math.max(3, Math.round(tall * this.less)); const first = this.p.length / 3, v = new THREE.Vector3(), o = new THREE.Vector3(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -lean);
    for (let j = 0; j <= tall; j++) for (let i = 0; i <= wide; i++) { const u = j / tall * Math.PI, w = i / wide * Math.PI * 2; o.set(Math.sin(u) * Math.cos(w), Math.cos(u), Math.sin(u) * Math.sin(w)); v.set(o.x * a, o.y * b, o.z * c).applyQuaternion(q); o.set(o.x / a, o.y / b, o.z / c).normalize().applyQuaternion(q); v.x += x; v.y += y; v.z += z; this.put(v, o, tone, moves); }
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) { const k = first + j * (wide + 1) + i; this.index.push(k, k + 1, k + wide + 1, k + 1, k + wide + 2, k + wide + 1); }
  }
  /** a tube through those points, each with its own thickness; `moves` by how far along it is */
  tube(points: readonly P[], thick: readonly number[], tone: (k: number) => Tone, moves: (k: number) => Moves, round = 6): void {
    round = Math.max(3, Math.round(round * this.less)); const first = this.p.length / 3, all = points.map((q) => new THREE.Vector3(...q)), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), o = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
    all.forEach((c, j) => { t.subVectors(all[Math.min(all.length - 1, j + 1)]!, all[Math.max(0, j - 1)]!).normalize(); a.crossVectors(X, t); if (a.lengthSq() < .01) a.set(0, 1, 0); a.normalize(); b.crossVectors(t, a); const k = j / (all.length - 1); for (let i = 0; i <= round; i++) { const w = i / round * Math.PI * 2; o.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); this.put(v.copy(c).addScaledVector(o, thick[j]!), o, tone(k), moves(k)); } });
    for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < round; i++) { const k = first + j * (round + 1) + i; this.index.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); }
  }
}
/** a cat in one piece, looking along +z, the ground at 0. The two poses have the same points in the same order */
export function body(sits: boolean, less = 1): Body {
  const s = new Body(less), pick = <T>(stand: T, sit: T): T => (sits ? sit : stand), head: P = pick([0, .315, .215], [0, .352, .062]), h = (x: number, y: number, z: number): P => [head[0] + x, head[1] + y, head[2] + z];
  s.ball(pick<P>([0, .222, -.02], [0, .175, -.045]), [.064, .072, .165], pick(.03, 1), FUR, NONE, 12, 8); s.ball(pick<P>([0, .228, .1], [0, .235, .025]), [.056, .07, .076], pick(0, .5), FUR, NONE); s.ball(pick<P>([0, .222, -.13], [0, .088, -.085]), pick<P>([.062, .074, .078], [.088, .085, .1]), 0, FUR);
  s.ball(pick<P>([0, .165, 0], [0, .17, .045]), [.045, .035, .11], pick(0, 1.25), PALE, NONE, 8, 5); s.ball(pick<P>([0, .275, .165], [0, .292, .045]), [.042, .055, .055], pick(.7, 1.3), FUR, [0, 0, .5], 8, 6);
  s.ball(head, [.057, .051, .053], 0, HEAD, NODS, 12, 8); s.ball(h(0, -.017, .042), [.027, .021, .025], 0, PALE, NODS, 8, 6);
  for (const a of [-1, 1]) {
    s.tube([h(a * .03, .032, .002), h(a * .036, .06, -.002), h(a * .041, .088, -.004)], [.024, .015, .002], () => HEAD, () => NODS, 5); s.ball(h(a * .022, .008, .046), [.0095, .0095, .006], 0, EYE, NODS, 6, 5);
    // the legs: a front one swings with the hind one of the other side
    const f = a > 0 ? 0 : Math.PI, down = (phase: number) => (k: number): Moves => [phase, k, 0], paw = (k: number): Tone => (k > .8 ? PALE : FUR);
    s.tube(pick<P[]>([[a * .036, .22, .115], [a * .038, .12, .11], [a * .037, .022, .118], [a * .037, .012, .14]], [[a * .034, .21, .045], [a * .036, .12, .065], [a * .034, .022, .075], [a * .034, .012, .098]]), [.032, .021, .017, .015], paw, down(f));
    s.tube(pick<P[]>([[a * .042, .215, -.13], [a * .046, .13, -.115], [a * .043, .075, -.165], [a * .042, .02, -.15], [a * .042, .012, -.125]], [[a * .06, .12, -.08], [a * .088, .075, -.02], [a * .082, .035, -.06], [a * .078, .018, -.01], [a * .076, .013, .03]]), [.044, .034, .019, .017, .015], paw, down(f + Math.PI));
  }
  s.tube(pick<P[]>([[0, .25, -.19], [0, .3, -.235], [0, .39, -.25], [0, .48, -.24], [0, .54, -.21], [0, .56, -.17]], [[0, .05, -.16], [.075, .03, -.17], [.125, .024, -.09], [.125, .022, 0], [.09, .022, .075], [.03, .022, .11]]), [.019, .018, .017, .016, .014, .008], () => FUR, (k) => [k * 1.4, 0, 0]);
  return s;
}
