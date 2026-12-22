import type { Shape } from '../../src/look/parts/shape';
/** how much of a mesh, 0 to 1, faces away from where its own points say it does */
export const inside = (s: Shape): number => {
  const g = s.build(), p = g.getAttribute('position'), n = g.getAttribute('normal'), at = g.getIndex()!; let bad = 0, all = 0;
  for (let i = 0; i < at.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => at.getX(i + k)), v = (q: number): number[] => [p.getX(q), p.getY(q), p.getZ(q)], [A, B, C] = [v(a), v(b), v(c)], u = B.map((q, k) => q - A[k]), w = C.map((q, k) => q - A[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], area = Math.hypot(...f); all += area;
    if (f[0] * (n.getX(a) + n.getX(b) + n.getX(c)) + f[1] * (n.getY(a) + n.getY(b) + n.getY(c)) + f[2] * (n.getZ(a) + n.getZ(b) + n.getZ(c)) < 0) bad += area; }
  return bad / all;
};
