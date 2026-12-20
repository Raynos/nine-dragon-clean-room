/** Drawings of the plan, so a person can check it: one map a stratum, two sections. */
import { centroid, inPoly, samplePath, wellAt } from './geom';
import type { CityPlan, District, Link, Prism, Stratum, Vec3 } from './types';

const INK = '#1d2230', PAPER = '#f4f1ea', MASS = '#d9d4c8';

const f = (n: number): string => n.toFixed(1);

/** Each District's own hue; `light` is its lightness in per cent. */
const colour = (plan: CityPlan, id: string, light = 45): string =>
  `hsl(${(plan.districts.findIndex((d) => d.id === id) * 137.5) % 360}, 55%, ${f(Math.max(25, Math.min(88, light)))}%)`;

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const LINK_INK: Record<Link['kind'], string> = {
  stairs: '#c2410c', ramp: '#c2410c', ladder: '#7c3aed', hooks: '#0f9f7a', updraft: '#0284c7',
  lift: '#be185d', bridge: '#c2410c', 'cable-car': '#be185d', train: '#be185d', drop: '#64748b',
};

const KEY: readonly [string, string][] = [
  ['stairs, ramp, bridge', LINK_INK.stairs], ['ladder', LINK_INK.ladder], ['hooks', LINK_INK.hooks],
  ['updraft', LINK_INK.updraft], ['rides and machines', LINK_INK.lift], ['drop', LINK_INK.drop],
];

function page(w: number, h: number, title: string, sub: string, body: string): string {
  const key = KEY.map(([name, ink], i) =>
    `<rect x="${24 + i * 170}" y="${h - 26}" width="22" height="5" fill="${ink}"/><text x="${52 + i * 170}" y="${h - 19}" font-size="13">${name}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Helvetica, Arial, sans-serif" fill="${INK}">
<rect width="${w}" height="${h}" fill="${PAPER}"/>
<text x="24" y="34" font-size="22" font-weight="700">${esc(title)}</text>
<text x="24" y="54" font-size="13">${esc(sub)}</text>
${body}
${key}
</svg>\n`;
}

const label = (x: number, y: number, text: string, size = 10, extra = ''): string =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="middle" stroke="${PAPER}" stroke-width="3" paint-order="stroke" ${extra}>${esc(text)}</text>`;

/** Plan of one stratum: every street that passes through it, with heights. */
export function stratumSvg(plan: CityPlan, s: Stratum): string {
  const K = 2.2, OX = 30, OY = 70, SIZE = 500 * K;
  const X = (x: number): number => OX + (x + 250) * K, Z = (z: number): number => OY + (z + 250) * K;
  const pts = (poly: Prism['poly']): string => poly.map((p) => `${f(X(p[0]))},${f(Z(p[1]))}`).join(' ');
  const line = (path: readonly Vec3[]): string => path.map((p) => `${f(X(p[0]))},${f(Z(p[2]))}`).join(' ');
  const inside = (y: number): boolean => y >= s.y0 && y <= s.y1;
  const out: string[] = [`<rect x="${OX}" y="${OY}" width="${SIZE}" height="${SIZE}" fill="${MASS}" stroke="${INK}"/>`];
  for (let v = -200; v <= 200; v += 50) {
    out.push(`<path d="M${X(v)} ${OY}v${SIZE}M${OX} ${Z(v)}h${SIZE}" stroke="${INK}" stroke-opacity=".08"/>`,
      `<text x="${X(v)}" y="${OY - 4}" font-size="9" text-anchor="middle">${v}</text><text x="${OX - 4}" y="${Z(v) + 3}" font-size="9" text-anchor="end">${v}</text>`);
  }
  const mine = (d: District): boolean => d.volumes.some((v) => v.y1 > s.y0 && v.y0 < s.y1);
  for (const d of plan.districts.filter(mine)) {
    for (const v of d.volumes) {
      if (v.y1 <= s.y0 || v.y0 >= s.y1) continue;
      out.push(`<polygon points="${pts(v.poly)}" fill="${colour(plan, d.id)}" fill-opacity="${d.stratum === s.id ? 0.16 : 0.07}" stroke="${colour(plan, d.id)}" stroke-opacity=".6" stroke-dasharray="${d.stratum === s.id ? '' : '4 4'}"/>`);
    }
  }
  for (const w of plan.wells) {
    const low = wellAt(w, Math.max(s.y0, w.sections[0].y)), high = wellAt(w, Math.min(s.y1, w.sections[w.sections.length - 1].y));
    if (!low || !high || w.sections[0].y >= s.y1 || w.sections[w.sections.length - 1].y <= s.y0) continue;
    out.push(`<polygon points="${pts(low)}" fill="#0b1220" fill-opacity=".82"/><polygon points="${pts(high)}" fill="none" stroke="#0b1220" stroke-width="1.5" stroke-dasharray="3 3"/>`);
  }
  const streets = plan.districts.flatMap((d) => [
    ...d.places.filter((p) => inside(p.y)).map((p) => ({ y: p.y, svg: `<polygon points="${pts(p.poly)}" fill="${colour(plan, d.id)}" fill-opacity=".45" stroke="${INK}"/>` })),
    ...d.streets.flatMap((t) => t.path.slice(1).map((q, i) => ({ a: t.path[i], q, t }))
      .filter(({ a, q }) => Math.max(a[1], q[1]) >= s.y0 && Math.min(a[1], q[1]) <= s.y1)
      .map(({ a, q }) => ({
        y: (a[1] + q[1]) / 2,
        svg: `<polyline points="${line([a, q])}" fill="none" stroke="${INK}" stroke-width="${f(t.width * K + 2)}" stroke-linecap="round"/><polyline points="${line([a, q])}" fill="none" stroke="${colour(plan, d.id, 38 + ((a[1] + q[1]) / 2 - s.y0) / (s.y1 - s.y0) * 46)}" stroke-width="${f(t.width * K)}" stroke-linecap="round"/>`,
      }))),
  ]).sort((a, b) => a.y - b.y);
  out.push(...streets.map((t) => t.svg));
  for (const l of plan.links) {
    if (!l.path.some((p) => inside(p[1]))) continue;
    const foreign = l.id.startsWith('monorail') && s.id !== 'roads';
    if (foreign) continue;
    out.push(`<polyline points="${line(l.path)}" fill="none" stroke="${LINK_INK[l.kind]}" stroke-width="2.2" stroke-dasharray="${l.kind === 'stairs' || l.kind === 'ramp' || l.kind === 'bridge' ? '' : '5 3'}"/>`);
    for (const e of [l.a, l.b]) if (inside(e.at[1])) out.push(`<circle cx="${f(X(e.at[0]))}" cy="${f(Z(e.at[2]))}" r="3.4" fill="${LINK_INK[l.kind]}" stroke="${PAPER}"/>`);
  }
  for (const d of plan.districts) {
    for (const t of d.streets) t.path.forEach((p, i) => {
      if (inside(p[1]) && i % 2 === 0 && t.id !== 'west-market/spiral') out.push(label(X(p[0]), Z(p[2]) + 3, String(Math.round(p[1])), 8));
    });
  }
  for (const r of plan.rides) for (const k of r.stations) {
    if (inside(k.at[1])) out.push(`<rect x="${f(X(k.at[0]) - 5)}" y="${f(Z(k.at[2]) - 5)}" width="10" height="10" fill="#be185d" stroke="${PAPER}"/>`);
  }
  for (const d of plan.districts.filter((k) => k.stratum === s.id)) {
    const [x, , z] = d.landmark.beacon;
    out.push(`<path d="M${f(X(x))} ${f(Z(z) - 8)}l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#f5b301" stroke="${INK}"/>`);
    const c = centroid(d.volumes[0].poly);
    const top = Math.min(...d.volumes[0].poly.map((p) => p[1]));
    out.push(label(X(c[0]), Math.max(OY + 34, Z(top) - 8), `${d.n} ${d.name}`, 14, 'font-weight="700"'));
  }
  for (const w of plan.wells) {
    const poly = wellAt(w, Math.max(s.y0, w.sections[0].y));
    if (!poly || w.sections[0].y >= s.y1) continue;
    const c = centroid(poly);
    out.push(`<text x="${f(X(c[0]))}" y="${f(Z(c[1]) + 4)}" font-size="10" text-anchor="middle" fill="#fff" font-weight="700">${esc(w.name)}</text>`);
  }
  for (const g of plan.gates) if (inside(g.at[1])) out.push(label(Math.max(OX + 30, Math.min(OX + SIZE - 30, X(g.at[0]))), Math.max(OY + 14, Math.min(OY + SIZE - 8, Z(g.at[2]) - 14)), `${g.id} gate`, 12, 'font-weight="700"'));
  return page(OX + SIZE + 30, OY + SIZE + 50, `${s.name}, ${s.y0} to ${s.y1} m`,
    'North is up (-z), east is right (+x). Numbers are street heights in metres; paler streets are higher. Black is a Well at its lowest here, dashed at its highest.', out.join('\n'));
}

/** Upright cut through the city. `axis` 'x' looks north at z = `at`; 'z' looks west at x = `at`. */
export function sectionSvg(plan: CityPlan, axis: 'x' | 'z', cut: number, depth = 30): string {
  const K = 2.2, OX = 40, OY = 70, SIZE = 500 * K;
  const U = (u: number): number => OX + (u + 250) * K, Y = (y: number): number => OY + (500 - y) * K;
  const k = axis === 'x' ? 0 : 2, o = axis === 'x' ? 2 : 0;
  const xz = (u: number): [number, number] => (axis === 'x' ? [u, cut] : [cut, u]);
  const near = (p: Vec3): boolean => Math.abs(p[o] - cut) <= depth;
  const out: string[] = [`<rect x="${OX}" y="${OY}" width="${SIZE}" height="${SIZE}" fill="#dfe8ee" stroke="${INK}"/>`];
  const sky = (u: number): number => {
    const [x, z] = xz(u);
    return plan.skyline[Math.min(9, Math.floor((z + 250) / 50))][Math.min(9, Math.floor((x + 250) / 50))];
  };
  for (let u = -250; u < 250; u += 50) out.push(`<rect x="${U(u)}" y="${Y(sky(u + 1))}" width="${50 * K}" height="${sky(u + 1) * K}" fill="${MASS}"/>`);
  const runs = (poly: Prism['poly']): [number, number][] => {
    const found: [number, number][] = [];
    for (let u = -250; u <= 250; u++) {
      if (!inPoly(poly, ...xz(u + 0.01))) continue;
      const last = found[found.length - 1];
      if (last && last[1] === u - 1) last[1] = u; else found.push([u, u]);
    }
    return found;
  };
  for (const d of plan.districts) for (const v of d.volumes) for (const [a, b] of runs(v.poly)) {
    out.push(`<rect x="${f(U(a))}" y="${f(Y(v.y1))}" width="${f((b - a + 1) * K)}" height="${f((v.y1 - v.y0) * K)}" fill="${colour(plan, d.id)}" fill-opacity=".3" stroke="${colour(plan, d.id)}"/>`);
  }
  for (const w of plan.wells) {
    const left: string[] = [], right: string[] = [];
    for (let y = w.sections[0].y; y <= w.sections[w.sections.length - 1].y; y += 2) {
      const r = runs(wellAt(w, y)!);
      if (!r.length) continue;
      left.push(`${f(U(r[0][0]))},${f(Y(y))}`);
      right.unshift(`${f(U(r[r.length - 1][1]))},${f(Y(y))}`);
    }
    if (left.length) out.push(`<polygon points="${[...left, ...right].join(' ')}" fill="#0b1220" fill-opacity=".8"/>`);
  }
  // The air over each street that the cut runs through: canyons stand tall.
  for (const t of plan.districts.flatMap((d) => d.streets)) for (const p of samplePath(t.path, 3)) if (Math.abs(p[o] - cut) <= t.gap / 2) {
    out.push(`<rect x="${f(U(p[k]) - 4)}" y="${f(Y(Math.min(500, p[1] + t.open)))}" width="8" height="${f(Math.min(t.open, 500 - p[1]) * K)}" fill="#0b1220" fill-opacity=".35"/>`);
  }
  for (const s of plan.strata) out.push(`<path d="M${OX} ${Y(s.y0)}h${SIZE}" stroke="${INK}" stroke-opacity=".25" stroke-dasharray="2 5"/><text x="${OX - 6}" y="${Y(s.y0) + 4}" font-size="10" text-anchor="end">${s.y0}</text>`,
    `<text x="${OX + 6}" y="${Y(s.y1) + 14}" font-size="10" fill-opacity=".6">${s.name}</text>`);
  const strokes = (path: readonly Vec3[], ink: string, width: number, dash = ''): void => {
    const pts = samplePath(path, 3);
    for (let i = 0; i + 1 < pts.length; i++) if (near(pts[i]) && near(pts[i + 1])) {
      out.push(`<path d="M${f(U(pts[i][k]))} ${f(Y(pts[i][1]))}L${f(U(pts[i + 1][k]))} ${f(Y(pts[i + 1][1]))}" stroke="${ink}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
    }
  };
  for (const c of plan.viewCuts) {
    const mid: Vec3 = [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2, (c.a[2] + c.b[2]) / 2];
    strokes([mid, c.target], '#e0a100', 1, '3 3');
  }
  for (const l of plan.links) strokes(l.path, LINK_INK[l.kind], 1.6);
  for (const d of plan.districts) {
    for (const t of d.streets) strokes(t.path, INK, 3.4);
    for (const p of d.places) if (p.poly.some(([x, z]) => near([x, p.y, z]))) {
      const us = p.poly.map((q) => q[axis === 'x' ? 0 : 1]);
      out.push(`<path d="M${f(U(Math.min(...us)))} ${f(Y(p.y))}H${f(U(Math.max(...us)))}" stroke="${colour(plan, d.id)}" stroke-width="6"/>`);
    }
    for (const b of d.landmark.body) if (b.poly.some(([x, z]) => near([x, b.y0, z]))) {
      const us = b.poly.map((q) => q[axis === 'x' ? 0 : 1]);
      out.push(`<rect x="${f(U(Math.min(...us)))}" y="${f(Y(b.y1))}" width="${f((Math.max(...us) - Math.min(...us)) * K)}" height="${f((b.y1 - b.y0) * K)}" fill="#f5b301" fill-opacity=".75" stroke="${INK}"/>`);
    }
  }
  out.push(`<circle cx="${f(U(plan.spireTip[k]))}" cy="${f(Y(plan.spireTip[1]))}" r="5" fill="#f5b301" stroke="${INK}"/>`);
  for (const d of plan.districts) for (const v of d.volumes) {
    const r = runs(v.poly)[0];
    if (r && v === d.volumes.find((w) => runs(w.poly).length)) out.push(label(U((r[0] + r[1]) / 2), Y(v.y1) + 14, d.name, 11, 'font-weight="700"'));
  }
  return page(OX + SIZE + 30, OY + SIZE + 50,
    axis === 'x' ? `Section west to east at z = ${cut}, looking north` : `Section north to south at x = ${cut}, looking west (north is left)`,
    `Coloured blocks are District volumes on the cut; streets and Links are those within ${depth} m of it. Yellow dashes are view lines to the Spire's tip.`, out.join('\n'));
}

/** Every drawing, by file name. */
export function drawings(plan: CityPlan): Record<string, string> {
  return {
    ...Object.fromEntries(plan.strata.map((s, i) => [`${7 - i}-${s.id}.svg`, stratumSvg(plan, s)])),
    'section-west-east.svg': sectionSvg(plan, 'x', -62),
    'section-north-south.svg': sectionSvg(plan, 'z', 62),
  };
}
