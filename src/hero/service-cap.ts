// The sergeant's cap keeps the company's gold band. The stiff front of
// the crown sits above a softer, lower back. All of it rides the head in
// the same geometry as his uniform.
import { Quaternion, Vector3 } from 'three/webgpu';
import type { RGB, Wardrobe } from './garments';
import { MAT, Skin } from './geo';

export function serviceCap({ B, gear: g, out }: Wardrobe): void {
  const cap = out.cap;
  if (!cap?.peak) return;
  const { hk, headY } = B.rig.m, head = B.rig.id.head;
  const p = new Vector3(), sk = new Skin().one(head);
  const brass = out.buttons ?? cap.band, n = B.q < .4 ? 16 : 24;
  const tint = (c: RGB, light: number) => [c[0] * light, c[1] * light, c[2] * light, 1];
  // Height, width, depth, slope of the top and cloth at the edge.
  const black = tint(cap.col, 1.55), shade = tint(cap.col, .7);
  const band = tint(cap.band, 1.2), gold = tint(brass, 1.8);
  const cut = [
    [.100, .078, .097, 0, shade], [.098, .087, .106, 0, black],
    [.107, .088, .107, 0, shade], [.109, .089, .108, 0, band],
    [.126, .089, .108, 0, band], [.128, .088, .107, 0, shade],
    [.139, .088, .106, 0, black], [.155, .102, .117, .009, shade],
    [.160, .106, .120, .011, black], [.163, .106, .120, .011, tint(cap.band, .61)],
    [.166, .105, .119, .012, black], [.186, .100, .114, .013, black],
    [.196, .092, .106, .012, black], [.200, .066, .078, .009, black],
  ] as const;
  const crown = g.mark();
  const base = g.grid(n, cut.length - 1, (i, j) => {
    const [y, rx, rz, tilt, c] = cut[i]!, a = (j / n) * Math.PI * 2;
    const fold = tilt * .195 * (Math.cos(5 * a + .32) + .45 * Math.cos(7 * a));
    p.set(hk * (rx + fold) * Math.sin(a), headY + hk * (y + tilt * Math.cos(a) + fold),
      hk * ((rz + fold) * Math.cos(a) - .006));
    return g.vert(p, sk, .56 * hk * (j / n - .5), y * hk, MAT.cloth, c);
  });
  const top = g.vert(p.set(0, headY + .201 * hk, -.006 * hk), sk, 0, .2 * hk, MAT.cloth, black);
  const row = base + (cut.length - 1) * (n + 1);
  for (let i = 0; i < n; i++) g.tri(top, row + i, row + i + 1);
  g.smooth(crown);

  // One continuous return around the polished peak. The very narrow
  // welt is worn on its outside, with the underside kept dark.
  const leather = tint(cap.peak, 1.26), visor = g.mark();
  const lip = [[0, .001, shade], [.62, .001, leather], [.75, .0014, band],
    [.86, .0014, band], [.91, .0011, leather], [.99, .0014, leather],
    [1, .0002, leather], [.99, -.0017, shade], [.54, -.0017, shade], [0, -.0016, shade]] as const;
  const across = n - 4;
  g.grid(across, lip.length - 1, (i, j) => {
    const a = 2.6 * (j / across - .5), [k, h, c] = lip[i]!;
    const reach = .062 * Math.cos(a * 1.15) ** .7, width = reach * k;
    p.set(hk * Math.sin(a) * (.0855 + width), headY + hk * (.104 + h - .021 * k * k - .011 * Math.sin(a) ** 2 * k),
      hk * (Math.cos(a) * (.104 + width) - .006));
    return g.vert(p, sk, hk * a * .11, hk * width, MAT.leather, c);
  }, true);
  g.smooth(visor);

  // A brass rosette with nine flutes and a recessed ring. Its back
  // slips under the cloth, its face stands a few millimetres proud.
  const dark = tint(brass, .12), cast = tint(brass, .83);
  const up = new Vector3(0, 1, 0), front = new Quaternion().setFromUnitVectors(up, new Vector3(0, 0, 1));
  const die = [
    [.097, .016, dark], [.108, .020, cast], [.110, .019, gold],
    [.110, .013, cast], [.109, .012, dark], [.109, .008, dark], [.113, .007, gold],
  ] as const;
  const badge = g.mark();
  g.tube(die.map(([z, r]) => ({ c: new Vector3(0, headY + .137 * hk, z * hk), q: front,
    rx: r * hk, rz: 1.1 * r * hk, v: z })), 18, {
    mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head),
    disp: (_r, i, a) => i === 1 || i === 2 ? hk * .0025 * Math.cos(9 * a) : 0,
    col: (_r, i, _a, o) => { const c = die[i]![2]; o[0] = c[0]!; o[1] = c[1]!; o[2] = c[2]!; },
  });
  g.smooth(badge);
  for (const side of [-1, 1]) {
    const pin = g.mark(), q = new Quaternion().setFromUnitVectors(up, new Vector3(side, 0, 0));
    g.tube([[.080, .006], [.088, .007], [.090, .005]].map(([x, r]) => ({
      c: new Vector3(side * x * hk, headY + .117 * hk, .017 * hk), q, rx: r * hk, rz: r * hk, v: x,
    })), 8, { mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head),
      col: (_r, _i, _a, o) => { o[0] = brass[0]; o[1] = brass[1]; o[2] = brass[2]; } });
    g.smooth(pin);
  }
}
