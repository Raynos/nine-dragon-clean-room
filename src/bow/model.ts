import * as T from 'three/webgpu';
import type { Fit } from '../game/items';
import { BRASS, CORD, EDGE, END, free, HORN, LINEN, OAK, STEEL, WIRE, Work, type Point } from './work';

// The shoulder stock ends at +Z. The right grip is the origin, and the
// left hand goes around the forward end of the same stock at -0.26 m.
export const FORE = .26, MUZZLE = .55;
const TIP = .332, NOTCH = -.346;
const TRIM: Record<Fit, number> = { arc: 0xe08c46, guard: 0x609fbc, runner: 0xbd3424 };

function body() {
  const w = new Work();
  w.block(OAK, 0, .048, -.155, .068, .066, .695);
  w.block(END, 0, .017, -.17, .058, .027, .626);
  w.block(STEEL, 0, .08, -.23, .076, .016, .594);
  w.block(HORN, 0, .091, -.215, .026, .007, .536);
  w.block(OAK, 0, .03, .132, .062, .052, .174, -.18);
  w.block(END, 0, .026, .206, .073, .1, .027, -.12);
  w.rod(END, [0, -.087, .022], [0, .055, -.01], .023, .029);
  w.hoop(BRASS, 0, -.004, -.043, .035, .0046, Math.PI * 1.38, Math.PI * .84, Math.PI / 2);
  w.rod(STEEL, [0, .023, -.047], [0, -.014, -.041], .004);
  for (const s of [-1, 1]) {
    w.block(0x92522c, .034 * s, .043, -.188, .006, .025, .523);
    w.block(BRASS, .036 * s, .032, -.202, .004, .003, .541);
    w.block(EDGE, .018 * s, .09, -.224, .007, .009, .543);
    // A notched backsight, and two low ears protecting the front post.
    w.block(HORN, s * .026, .109, -.048, .015, .053, .02, -.07);
    w.block(BRASS, s * .026, .126, -.037, .015, .008, .002);
    w.block(EDGE, s * .022, .102, -.507, .007, .027, .011);
    for (const z of [-.488, -.324, -.196, -.05, .06, .173]) {
      w.block(z === -.324 ? WIRE : HORN, .031 * s, .05, z, .019, .075, .027);
      w.rod(BRASS, [.04 * s, .046, z], [.045 * s, .046, z], .007);
    }
    // The laminated limb has an outward sweep and a short recurved tip.
    const arc: Point[] = [[0, .068, -.489], [s * .084, .069, -.5], [s * .191, .073, -.464],
      [s * .264, .078, -.39], [s * .298, .084, -.336], [s * TIP, .088, NOTCH]];
    for (let i = 1; i < arc.length; i++) {
      const a = arc[i - 1], b = arc[i], r = .023 - i * .0022;
      w.rod(i === 5 ? BRASS : HORN, a, b, r, r - .0015, 7);
      const rim = (p: Point): Point => [p[0], p[1] + r * .87, p[2]];
      w.rod(i === 5 ? EDGE : STEEL, rim(a), rim(b), .006);
      w.rod(WIRE, [a[0], a[1], a[2] + r], [b[0], b[1], b[2] + r], .0038);
    }
    for (const [x, y, z] of arc.slice(1, -1)) w.bead(BRASS, x, y, z, .018, .021, .018);
    w.rod(STEEL, [s * .046, .056, -.326], [s * .186, .071, -.458], .009, .007);
    // Lashed copper coils and an insulated ceramic end cap.
    const x = s * .076;
    w.rod(HORN, [x, .082, -.445], [x, .082, -.27], .037);
    w.rod(LINEN, [x, .082, -.27], [x, .082, -.244], .023, .017);
    for (let i = 0; i < 12; i++) w.hoop(i % 3 ? WIRE : BRASS, x, .082, -.427 + i * .012, .037, .0053);
    w.rod(STEEL, [x, .082, -.258], [s * .025, .084, -.199], .005);
    w.hoop(EDGE, s * TIP, .088, NOTCH, .014, .004);
  }
  w.block(BRASS, 0, .101, -.521, .005, .02, .009);
  return w.finish(.39, .48);
}

function bolt() {
  const w = new Work();
  w.rod(0xc88a46, [0, .101, -.055], [0, .101, -.52], .006);
  w.rod(EDGE, [0, .101, -.514], [0, .101, -.581], .014, .001, 4);
  for (const s of [-1, 1]) w.rod(CORD, [0, .102, -.131], [.01 * s, .113, -.069], .002, .007, 3);
  return w.finish();
}

/** The courier's short padded cuff, thumb and wrapped fingers. Both grips
 * are part of the near model so the hand and wire move with the same kick. */
function hands() {
  const w = new Work();
  const skin = 0xb86e4b, palm = 0xd5956d, dark = 0x19232b, wrap = 0x673422;
  w.rod(dark, [-.296, -.274, -.142], [-.081, -.081, -.256], .079, .051, 12);
  w.rod(wrap, [-.188, -.185, -.2], [-.066, -.074, -.258], .061, .044);
  w.rod(dark, [.198, -.226, .204], [.057, -.067, .035], .067, .048);
  for (let i = 0; i < 5; i++) {
    const p = (t: number): Point => [-.16 + t * .018, -.161 + t * .016, -.214 - t * .009];
    w.rod(i === 0 || i === 4 ? BRASS : END, p(i), p(i + .3), .06 - i * .002);
  }
  w.bead(wrap, -.048, -.025, -.262, .047, .062, .059);
  w.bead(skin, -.049, .006, -.267, .035, .041, .063);
  w.rod(palm, [-.071, .013, -.23], [-.078, .046, -.257], .018, .016);
  w.rod(skin, [-.078, .046, -.257], [-.057, .058, -.29], .016, .013);
  w.bead(palm, -.056, .058, -.286, .014, .013, .017);
  w.bead(wrap, .045, -.033, .018, .045, .061, .053);
  for (let i = 0; i < 4; i++) {
    const z = -.302 + i * .024, y = -.019 - .004 * Math.abs(i - 1);
    w.rod(palm, [-.046, -.038, z], [.036, y, z], .013, .012);
    w.rod(skin, [.036, y, z], [.046, .013, z], .013, .011);
    w.bead(palm, .046, .013, z, .011, .012, .011);
    const grip = -.058 + i * .023;
    w.rod(skin, [.042, grip, -.003], [-.01, grip, i === 3 ? -.047 : -.023], .013, .011);
    w.bead(palm, .04, grip, -.006, .015, .014, .017);
  }
  return w.finish(.76, .03);
}

function inlay() {
  const w = new Work();
  for (const s of [-1, 1]) {
    w.block(0xffffff, s * .024, .093, -.145, .006, .004, .15);
    w.rod(0xffffff, [s * .105, .088, -.489], [s * .181, .091, -.464], .0095);
    w.rod(0xffffff, [s * .267, .089, -.384], [s * .291, .094, -.345], .007);
  }
  return w.finish(.45, .42);
}

function winding(s: number) {
  const w = new Work();
  for (const z of [-.007, .007]) w.hoop(0xffbc68, 0, 0, z, .034, .0055, 1.56 * Math.PI, s * .4);
  const ring = w.finish(.24, .64);
  ring.position.set(s * .076, .082, -.255);
  ring.material.emissive.setHex(0xff952e);
  return ring;
}

export class Crossbow {
  readonly group = new T.Group();
  private readonly trim = inlay();
  private readonly bow = body();
  private readonly bolt = bolt();
  private readonly coils = [winding(-1), winding(1)];
  private readonly strings = [-1, 1].map(() => {
    const w = new Work();
    w.rod(LINEN, [0, 0, 0], [0, 0, 1], .0029, .0029, 6);
    return w.finish(.78, 0);
  });
  constructor(firstPerson = false) {
    this.group.name = 'Arc crossbow';
    this.group.add(this.bow, this.trim, this.bolt, ...this.strings, ...this.coils);
    this.bow.name = 'Stock and limbs'; this.trim.name = 'Bow trim'; this.bolt.name = 'Bolt';
    for (const winding of this.coils) winding.name = 'Winding';
    if (firstPerson) {
      const grip = hands();
      grip.name = 'Hands on the Arc';
      this.group.add(grip);
      // The camera carries these few meshes. The previous orbit's depth
      // cannot tell us which part of a newly drawn weapon is in sight.
      this.group.traverse(o => { o.frustumCulled = false; });
    }
    else this.group.traverse(o => { o.castShadow = true; });
  }
  draw(tension: number, released: number, trim: Fit, loaded: boolean): void {
    this.trim.material.color.setHex(TRIM[trim]);
    this.bolt.visible = loaded && released < .35;
    const held = Math.max(0, 1 - released), pull = .225 + .065 * tension;
    for (let i = 0; i < 2; i++) {
      const coil = this.coils[i], string = this.strings[i], s = i ? 1 : -1;
      const side = TIP * s, dz = held * pull;
      string.position.set(side, .092, NOTCH);
      string.rotation.y = Math.atan2(-side, dz);
      string.scale.z = Math.hypot(side, dz);
      // At full charge the double crown leaves the sight channel open.
      coil.position.x = s * (.076 - .005 * tension);
      coil.position.y = .082 + .046 * tension;
      coil.position.z = -.255 + .042 * tension;
      coil.rotation.z = s * (1 - tension) * 2.3;
      coil.scale.setScalar(1 + .26 * tension);
      coil.material.emissiveIntensity = .015 + .9 * tension ** 2.6;
    }
  }
  stop(): void { free(this.group); }
}
