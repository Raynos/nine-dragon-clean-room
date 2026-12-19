// Draws docs/v2/stack/*.svg and *.png from the numbers of the stack plan:   node docs/v2/stack-plan.draw.mjs
// 1080 wide, so that a phone shows it whole: nothing that matters is written smaller than 24. (PNG by rsvg-convert.)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITY, LEGS, PLACES, RAIL, ROOMS, SHOTS, SPOTS, START, WAYS, WELL } from './stack-plan.data.mjs';
import { ALL, CUTS, LINKS, SIDES, SLOTS } from './stack-plan.check.mjs';

const out = join(dirname(fileURLToPath(import.meta.url)), 'stack'); mkdirSync(out, { recursive: true });
const W = 1080, INK = '#1d1a17', PAPER = '#f6f1e6', SOFT = '#8b8172', SUNNY = '#ffd24a', WATER = '#dfe6e4';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x, y, s, size = 26, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${o.fill ?? INK}" text-anchor="${o.at ?? 'start'}" font-weight="${o.bold ? 700 : 400}"${o.halo === false ? '' : ` stroke="${o.halo ?? PAPER}" stroke-width="${size / 5}" stroke-linejoin="round" paint-order="stroke"`}${o.turn ? ` transform="rotate(${o.turn} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}>${esc(s)}</text>`;
const rect = (x, y, w, h, fill, o = {}) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${o.r ?? 3}" fill="${fill}" fill-opacity="${o.a ?? 1}" stroke="${o.line ?? 'none'}" stroke-width="${o.w ?? 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const line = (pts, colour, w = 4, o = {}) => `<polyline points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${o.a ?? 1}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const disc = (x, y, r, fill, o = {}) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${o.line ?? 'none'}" stroke-width="3"/>`;
const arrow = (x, y, dx, dy, colour, s = 12) => { const n = Math.hypot(dx, dy) || 1, [a, b] = [dx / n, dy / n]; return `<polygon points="${[[x + a * s, y + b * s], [x - a * s - b * s * 0.8, y - b * s + a * s * 0.8], [x - a * s + b * s * 0.8, y - b * s - a * s * 0.8]].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${colour}"/>`; };
const save = (name, h, body) => { const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" font-family="Helvetica Neue, Helvetica, Arial, PingFang TC, sans-serif">${rect(0, 0, W, h, PAPER, { r: 0 })}${body.join('\n')}</svg>\n`; writeFileSync(join(out, `${name}.svg`), svg); execFileSync('rsvg-convert', ['-o', join(out, `${name}.png`), join(out, `${name}.svg`)]); console.log(join(out, `${name}.png`)); };
const colourOf = (v) => PLACES[v.place]?.colour ?? SOFT, byId = new Map(ALL.map((v) => [v.id, v])), order = Object.keys(PLACES).filter((p) => p !== 'roofs');
const key = (x, y, gap = 34, size = 26) => order.map((p, i) => rect(x + (i % 2) * 520, y + (i >> 1) * gap, 28, 24, PLACES[p].colour) + text(x + 40 + (i % 2) * 520, y + 21 + (i >> 1) * gap, `${PLACES[p].name} ${PLACES[p].zh}`, size)).join('');

// ================================================================ 1. the side view, rolled out round the Well
{
  const cx = (WELL.x[0] + WELL.x[1]) / 2, cz = (WELL.z[0] + WELL.z[1]) / 2, FROM = -28, top = 300, S = 13.5, hi = 26, X = (t) => 80 + ((t - FROM) / 360) * 985, Y = (y) => top + (hi - y) * S;
  const turn = (x, z) => { let t = (Math.atan2(-(z - cz), -(x - cx)) * 180) / Math.PI; while (t < FROM) t += 360; while (t >= FROM + 360) t -= 360; return t; };
  const span = (r) => { const t = [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]].map(([x, z]) => turn(x, z)), mid = turn((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), near = t.map((a) => (a - mid > 180 ? a - 360 : mid - a > 180 ? a + 360 : a)); return [Math.max(FROM, Math.min(...near)), Math.min(FROM + 360, Math.max(...near))]; };
  const b = [text(40, 62, 'The slice from the side, rolled out', 44, { bold: 1 }), text(40, 102, 'You stand in the Well and turn once round. The way winds down.', 28, { fill: SOFT }), key(40, 126)];
  ['West', 'North', 'East', 'South'].forEach((n, i) => b.push(text(X(i * 90), top - 14, n, 30, { at: 'middle', bold: 1 })));
  for (let y = 20; y >= -60; y -= 10) b.push(line([[70, Y(y)], [W - 15, Y(y)]], '#d9d1c0', 2), text(64, Y(y) + 9, y > 0 ? `+${y}` : y, 24, { at: 'end', fill: SOFT }));
  const far = (v) => Math.hypot(v.mid[0] - cx, v.mid[2] - cz);
  for (const v of [...ROOMS].filter((r) => r.id !== 'P1' && r.y < 20).sort((p, q) => far(q) - far(p))) { const [a, c] = span(v.rect); b.push(rect(X(a), Y(v.y + Math.min(v.h, 10)), X(c) - X(a), Math.min(v.h, 10) * S, colourOf(v), { a: 0.16, line: colourOf(v), w: v.kind === 'hall' ? 4 : 2, dash: v.kind === 'hall' ? '' : '8 6' })); }
  const keep = (t, mid) => Math.max(FROM, Math.min(FROM + 360, t - mid > 180 ? t - 360 : mid - t > 180 ? t + 360 : t)), middle = (v) => turn((v.a[0] + v.b[0]) / 2, (v.a[2] + v.b[2]) / 2);
  for (const v of [...LEGS].sort((p, q) => far(q) - far(p))) if (v.id !== 'V5') {
    const mid = middle(v), ta = keep(turn(v.a[0], v.a[2]), mid), tb = keep(turn(v.b[0], v.b[2]), mid), y0 = v.height(0), y1 = v.height(v.long), tall = Math.min(v.h, 5.5), look = `fill="${colourOf(v)}" fill-opacity="0.8" stroke="${INK}" stroke-width="2"`;
    if (Math.abs(ta - tb) < 9) { const [a, c] = span(v.rect), lo = Math.min(y0, y1), hiY = Math.max(y0, y1) + tall; b.push(`<rect x="${X(a)}" y="${Y(hiY)}" width="${X(c) - X(a)}" height="${(hiY - lo) * S}" ${look}/>`); continue; }
    const pts = [], up = []; for (let i = 0; i <= 10; i++) { const k = i / 10, t = keep(turn(v.a[0] + (v.b[0] - v.a[0]) * k, v.a[2] + (v.b[2] - v.a[2]) * k), mid), y = v.height(k * v.long); pts.push([X(t), Y(y)]); up.unshift([X(t), Y(y + tall)]); } b.push(`<polygon points="${[...pts, ...up].map((p) => p.join(',')).join(' ')}" ${look}/>`);
  }
  b.push(rect(X(FROM), Y(-62 + 5), 985, 5 * S, PLACES.vein.colour, { a: 0.8, line: INK }), text(X(150), Y(-60.6), 'V5 Gauge Yard, the floor of the Well', 28, { at: 'middle', halo: PLACES.vein.colour, bold: 1 }));
  const rail = []; for (const [x, y, z] of RAIL.line) rail.push([x, y, z]);
  { let run = [], last = null; for (let i = 0; i + 1 < rail.length; i++) for (let k = 0; k < 1; k += 0.05) { const p = rail[i].map((n, j) => n + (rail[i + 1][j] - n) * k), t = turn(p[0], p[2]); if (last !== null && Math.abs(t - last) > 180) { b.push(line(run, INK, 5, { dash: '14 9' })); run = []; } run.push([X(t), Y(p[1])]); last = t; } b.push(line(run, INK, 5, { dash: '14 9' })); b.push(text(X(95), Y(12.2), 'the train', 26, { at: 'middle' })); }
  for (const v of LEGS) if (v.id !== 'V5') { const t = middle(v), [ox, oy] = { K1: [-34, 2], K2: [44, 2], K3: [0, 0], W2: [10, 0], T2: [12, 0], T3: [8, 1.6] }[v.id] ?? [0, 0]; b.push(text(X(t) + ox, Y(v.height(v.long / 2) + 1.2 + oy), v.id, 27, { at: 'middle', bold: 1 })); }
  b.push(line([[X(60), Y(-56)], [X(60), Y(-4)]], '#ffffff', 14, { a: 0.9 }), line([[X(60), Y(-56)], [X(60), Y(-4)]], '#6fb7c9', 8), arrow(X(60), Y(-4), 0, -1, '#6fb7c9', 18), text(X(60) + 14, Y(-37), 'steam up', 25));
  const h = Y(-62) + 130; b.push(text(40, h - 78, 'Solid: the main way, 27 legs. Pale: halls (full line), camps and', 26), text(40, h - 46, 'dens (dashed). Numbers at the left: metres over the Square.', 26)); save('1-side', h, b);
}

// ---- plans: from above, x to the right (bearing 65), z down (bearing 155)
function plan(name, title, sub, box, scale, show, o = {}) {
  const top = o.top ?? 160, [x0, x1, z0, z1] = box, X = (x) => 40 + (x - x0) * scale, Z = (z) => top + (z - z0) * scale, h = Math.round(Z(z1) + (o.below ?? 120)), b = [text(40, 62, title, 44, { bold: 1 }), text(40, 102, sub, 27, { fill: SOFT })];
  const R = (r, fill, q) => rect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale, fill, q);
  show({ b, X, Z, R, scale });
  // the compass and a measure
  const nx = X(x1) - 64, nz = top - 62;
  const to = (bearing) => { const d = ((bearing - 65) * Math.PI) / 180; return [Math.cos(d), Math.sin(d)]; }, [ax, az] = to(0), [sx, sz] = to(225);
  b.push(disc(nx, nz, 44, PAPER, { line: SOFT }), line([[nx - ax * 28, nz - az * 28], [nx + ax * 24, nz + az * 24]], INK, 4), arrow(nx + ax * 30, nz + az * 30, ax, az, INK, 11), text(nx + ax * 60, nz + az * 60 + 9, 'N', 26, { at: 'middle', bold: 1 }), disc(nx + sx * 58, nz + sz * 58, 10, SUNNY, { line: '#b8860b' }));
  b.push(line([[40, h - 26], [40 + 20 * scale, h - 26]], INK, 6), text(50 + 20 * scale, h - 17, '20 m', 25));
  save(name, h, b);
}
const centre = (r) => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2], level = (y) => (y > 0 ? `+${+y.toFixed(1)}` : `${+y.toFixed(1)}`);
const railOn = ({ b, X, Z }, names = true) => { b.push(line(RAIL.line.map(([x, , z]) => [X(x), Z(z)]), PAPER, 12, { a: 0.8 }), line(RAIL.line.map(([x, , z]) => [X(x), Z(z)]), INK, 5, { dash: '14 9' })); if (names) for (const [, x, z] of RAIL.stops) b.push(disc(X(x), Z(z), 10, PAPER, { line: INK })); };

// ================================================================ 2. the main way from above
plan('2-top', 'The main way from above', '27 legs; the deep ones lie under the high ones. Dashed: the train.', [-98, 92, -86, 86], 5.3, (p) => {
  const { b, X, Z, R } = p; b.push(key(40, 1090 + 30)); b.push(R({ x0: WELL.x[0], x1: WELL.x[1], z0: WELL.z[0], z1: WELL.z[1] }, WATER, { line: INK, w: 3 }));
  for (const v of [...ROOMS].filter((r) => r.y < 20).sort((q, r) => q.y - r.y)) b.push(R(v.rect, colourOf(v), { a: 0.1, line: colourOf(v), w: v.kind === 'hall' ? 4 : 2, dash: v.kind === 'hall' ? '' : '7 6' }));
  railOn(p);
  for (const v of [...LEGS].sort((q, r) => q.mid[1] - r.mid[1])) { b.push(R(v.rect, colourOf(v), { a: v.id === 'V5' ? 0.2 : 0.72, line: INK })); }
  const seen = []; for (const v of LEGS) { let [cx, cz] = centre(v.rect), n = 0; const nudge = { V5: [5, 3], W1: [0, 3], T1: [0, -3], V1: [-1, 5], V2: [-1, 1], K4: [0, -2], K3: [0, -4], S4: [2, 0] }[v.id]; if (nudge) { cx += nudge[0]; cz += nudge[1]; } while (seen.some(([a, c]) => Math.hypot(a - cx, c - cz) < 8) && n++ < 6) { cx += (v.along === 'x' ? 6 : 0); cz += (v.along === 'x' ? 0 : 6); } seen.push([cx, cz]); const along = v.along === 'x' ? [v.sign, 0] : [0, v.sign]; b.push(arrow(X(cx) + along[0] * 34, Z(cz) + along[1] * 30, along[0], along[1], INK, 9), text(X(cx), Z(cz) + 9, v.id, 26, { at: 'middle', bold: 1 })); }
  b.push(text(X(-2), Z(-8), 'the Well', 28, { at: 'middle' }));
}, { below: 230 });

// ================================================================ 3. each place from above, floor by floor, with its camps and the spots of its paintings
const BOX = { square: [-68, 68], station: [10, 90], market: [-96, -10], steps: [-68, 60], ward: [-38, 78], vein: [-68, 56] };
const FLOORS = { square: [['The roofs', 10, 70], ['The street', -4, 10], ['Under the street', -20, -4]], station: [['The trains', 9, 40], ['Street and yard', -4, 9], ['The shed', -20, -4]], market: [['The loft', 10, 60], ['Gate Hall and landing', 1, 10], ['The food deck', -6, 1], ['The car decks', -20, -6]],
  steps: [['The head and the bridges', -6, 30], ['The landing and the court', -14, -6], ['The foot', -40, -14]], ward: [['The Water Gate', -27, 0], ['The row, the court, the laundry', -40, -27]], vein: [['Pipe Gate and the red main', -42, -30], ['The valve floor', -50, -42], ['The bottom of the Well', -70, -50]] };
order.forEach((place, i) => {
  const [x0, x1] = BOX[place], scale = 1000 / (x1 - x0), P = PLACES[place], X = (x) => 40 + (x - x0) * scale, b = [text(40, 62, `${P.name} ${P.zh}`, 44, { bold: 1 }), text(40, 102, 'Floor by floor. Metres over the Square. Yellow: where the sun falls.', 27, { fill: SOFT })];
  let top = 200; const yOf = (v) => (v.kind === 'way' && v.b ? (v.a[1] + v.b[1]) / 2 : v.mid[1]);
  for (const [name, lo, hi] of FLOORS[place]) {
    const on = (v) => yOf(v) >= lo && yOf(v) < hi && !/^[pq]\d/.test(v.id) && v.id !== 'P1', mine = ALL.filter((v) => (v.place === place || (v.place === 'roofs' && lo >= 10)) && on(v) && v.rect.x1 > x0 && v.rect.x0 < x1), others = ALL.filter((v) => v.place !== place && v.place !== 'roofs' && on(v));
    const z0 = Math.min(...mine.map((v) => v.rect.z0)) - 4, z1 = Math.max(...mine.map((v) => v.rect.z1)) + 4, Z = (z) => top + (z - z0) * scale, tall = (z1 - z0) * scale, id = `c${top | 0}`;
    const Q = (r, fill, q) => rect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale, fill, q);
    b.push(text(40, top - 16, name, 32, { bold: 1 }), `<clipPath id="${id}"><rect x="30" y="${top}" width="1020" height="${tall}"/></clipPath><g clip-path="url(#${id})">`, rect(30, top, 1020, tall, '#efe8d8', { r: 0 }), Q({ x0: WELL.x[0], x1: WELL.x[1], z0: WELL.z[0], z1: WELL.z[1] }, WATER, { line: INK, w: 2 }));
    for (const v of others) b.push(Q(v.rect, '#b9b0a0', { a: 0.45, line: '#8b8172', w: 1 }));
    for (const v of mine.filter((m) => m.kind === 'way')) b.push(Q(v.rect, v.place === 'roofs' ? PLACES.roofs.colour : P.colour, { a: 0.38, line: P.colour, w: 1 }));
    for (const v of mine.filter((m) => m.kind !== 'way')) b.push(Q(v.rect, P.colour, { a: v.kind === 'leg' ? 0.7 : v.kind === 'hall' ? 0.36 : 0.24, line: v.kind === 'leg' ? INK : P.colour, w: v.kind === 'hall' ? 6 : 3, dash: v.kind === 'camp' || v.kind === 'elite' ? '10 7' : '' }));
    for (const c of CUTS.filter((k) => mine.includes(k.v))) b.push(Q({ x0: c.cx - c.lx / 2, x1: c.cx + c.lx / 2, z0: c.cz - c.lz / 2, z1: c.cz + c.lz / 2 }, SUNNY, { a: 0.95 }));
    const rail = []; for (let k = 0; k + 1 < RAIL.line.length; k++) { const [p, q] = [RAIL.line[k], RAIL.line[k + 1]]; if (Math.max(p[1], q[1]) >= lo && Math.min(p[1], q[1]) < hi) b.push(line([[X(p[0]), Z(p[2])], [X(q[0]), Z(q[2])]], INK, 5, { dash: '14 9' })); } void rail;
    for (const v of mine.filter((w) => w.kind === 'way' && w.b && w.b[1] !== w.a[1])) { const [cx, cz] = centre(v.rect), d = [v.b[0] - v.a[0], v.b[2] - v.a[2]], down = v.b[1] < v.a[1] ? 1 : -1; b.push(arrow(X(cx), Z(cz), d[0] * down, d[1] * down, INK, 10)); }
    // a name with its line under it: as near the middle as it goes without lying on another, or on a spot
    const placed = [], clash = (x, y, w, h) => placed.reduce((n, o) => n + Math.max(0, Math.min(x + w, o[0] + o[2]) - Math.max(x - w, o[0] - o[2])) * Math.max(0, Math.min(y + h, o[1] + o[3]) - Math.max(y - h, o[1] - o[3])), 0);
    const put = (x, z, lines) => { const w = Math.max(...lines.map(([t, n]) => t.length * n * 0.255)) + 4, h = lines.reduce((n, l) => n + l[1] * 0.56, 0), tries = []; for (let dy = -90; dy <= 90; dy += 9) for (let dx = -80; dx <= 80; dx += 20) { const px = Math.max(36 + w, Math.min(1044 - w, X(x) + dx)), py = Math.max(top + h + 4, Math.min(top + tall - h - 4, Z(z) + dy)); tries.push([clash(px, py, w, h) * 4 + Math.hypot(dx * 0.8, dy), px, py]); } tries.sort((m, n) => m[0] - n[0]); const [, px, py] = tries[0]; placed.push([px, py, w, h]); let y = py - h; for (const [t, n, q] of lines) { y += n * 1.12; b.push(text(px, y - n * 0.2, t, n, { at: 'middle', ...q })); } };
    for (const [paint, at, p, q] of SHOTS) { const v = byId.get(at); if (!v || !mine.includes(v)) continue; const n = paint.split('/')[1].slice(0, 2), d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d), px = X(p[0]), pz = Z(p[2]); b.push(arrow(px + (d[0] / l) * 24, pz + (d[1] / l) * 24, d[0], d[1], '#2a2a7a', 9), disc(px, pz, 17, '#2a2a7a', { line: PAPER }), text(px, pz + 8, n, 24, { at: 'middle', fill: '#fff', halo: false, bold: 1 })); placed.push([px, pz, 19, 19]); }
    for (const [, , , x, y, z] of SPOTS.filter((k) => k[0] === place && k[4] >= lo && k[4] < hi)) placed.push([X(x), Z(z), 11, 11]);
    for (const v of mine.filter((m) => m.kind === 'leg')) { const [cx, cz] = centre(v.rect), al = v.along === 'x' ? [v.sign, 0] : [0, v.sign], e = v.long / 2 - 2, climb = v.height(v.long) !== v.height(0); b.push(arrow(X(cx + al[0] * e), Z(cz + al[1] * e), al[0], al[1], INK, 13)); placed.push([X(cx + al[0] * e), Z(cz + al[1] * e), 12, 12]); put(cx, cz, [[`${v.id} ${v.name}`, 27, { bold: 1 }], [`${level(v.height(0))}${climb ? ` to ${level(v.height(v.long))}` : ''}, ${v.long.toFixed(0)} x ${v.w} m`, 24]]); }
    for (const v of mine.filter((m) => ['hall', 'camp', 'elite', 'yard'].includes(m.kind))) { const [cx, cz] = centre(v.rect); put(cx, cz, [[v.name, 25, { bold: v.kind === 'hall' }], [`${v.kind === "elite" ? "den" : v.kind} ${level(v.y)}`, 24, { fill: '#4a4238' }]]); }
    for (const v of others.filter((m) => m.kind === 'leg')) { const [cx, cz] = centre(v.rect); if (cx > x0 && cx < x1 && cz > z0 + 2 && cz < z1 - 2) put(cx, cz, [[v.id, 25, { fill: '#6b6255' }]]); }
    for (const [, what, , x, y, z] of SPOTS.filter((k) => k[0] === place && k[4] >= lo && k[4] < hi)) b.push(disc(X(x), Z(z), 9, { board: '#1f6fd0', shop: '#1a8a4c', rare: '#b0249a' }[what], { line: PAPER }));
    if (WELL.z[1] > z0 + 6 && WELL.z[0] < z1 - 6 && x0 < -2) put(1, Math.max(z0 + 5, Math.min(z1 - 5, 0)), [['the Well', 26, { fill: '#5c7177' }]]);
    b.push('</g>', rect(30, top, 1020, tall, 'none', { r: 0, line: SOFT, w: 2 })); top += tall + 66;
  }
  const to = (bearing) => { const d = ((bearing - 65) * Math.PI) / 180; return [Math.cos(d), Math.sin(d)]; }, [ax, az] = to(0), [sx, sz] = to(225), nx = 985, nz = 76;
  b.push(disc(nx, nz, 40, PAPER, { line: SOFT }), line([[nx - ax * 24, nz - az * 24], [nx + ax * 20, nz + az * 20]], INK, 4), arrow(nx + ax * 26, nz + az * 26, ax, az, INK, 11), text(nx + ax * 56, nz + az * 56 + 9, 'N', 25, { at: 'middle', bold: 1 }), disc(nx + sx * 52, nz + sz * 52, 9, SUNNY, { line: '#b8860b' }));
  const y = top - 20; [['board', '#1f6fd0', 56], ['shop', '#1a8a4c', 176], ['rare', '#b0249a', 286], ['sun', SUNNY, 386]].forEach(([n, c, x]) => b.push(disc(x, y - 9, 10, c), text(x + 18, y, n, 25))); b.push(disc(490, y - 9, 15, '#2a2a7a'), text(514, y, 'where a painting stands', 25), text(40, y + 36, 'Arrows on stairs point down. Grey: the other places.', 25), text(40, y + 68, 'Dashed line: the train.', 25), line([[780, y + 59], [780 + 20 * scale, y + 59]], INK, 6), text(770, y + 68, '20 m', 25, { at: 'end' }));
  save(`${i + 3}-${place}`, Math.round(y + 94), b);
});

// ================================================================ 9. the whole city, above and below 250 m
const SIDE = { above: '#e0a021', start: '#e23b2e', below: '#4d63c9' };
{
  const top = 170, S = 1.9, X = (x) => 80 + (x + 250) * 1.12, Y = (y) => top + (500 - y) * S, b = [text(40, 62, 'The city from the side: 31 places', 44, { bold: 1 }), text(40, 102, 'As many above 250 m as below. All of them, one behind the other.', 28, { fill: SOFT })];
  for (let y = 0; y <= 500; y += 50) b.push(line([[70, Y(y)], [X(250), Y(y)]], y === START ? INK : '#d9d1c0', y === START ? 5 : 2), text(62, Y(y) + 9, y, 25, { at: 'end', fill: y === START ? INK : SOFT, bold: y === START }));
  b.push(rect(X(WELL.x[0]), Y(500), (WELL.x[1] - WELL.x[0]) * 1.12, 500 * S, '#9fc7cf', { a: 0.5 }));
  for (const c of [...CITY].sort((p, q) => p.box[4] - q.box[4])) b.push(rect(X(c.box[0]), Y(c.box[3]), (c.box[1] - c.box[0]) * 1.12, (c.box[3] - c.box[2]) * S, SIDE[c.side], { a: 0.42, line: INK }));
  const bx = 690, most = Math.max(...SIDES.map((s) => s.ground)), bar = (i, what, fmt) => { const y = top + 60 + i * 245; b.push(text(bx, y - 14, what, 30, { bold: 1 })); SIDES.forEach((s, k) => { const v = s[what === 'height' ? 'high' : what], m = Math.max(...SIDES.map((q) => q[what === 'height' ? 'high' : what])); b.push(rect(bx, y + k * 58, Math.max(6, (v / m) * 300), 46, SIDE[s.side]), text(bx + 12, y + 33 + k * 58, `${s.side} ${fmt(v)}`, 27, { bold: 1 })); }); }; void most;
  bar(0, 'places', (v) => v); bar(1, 'ground', (v) => `${(v / 1000).toFixed(0)},000 m2`); bar(2, 'camps', (v) => v); bar(3, 'height', (v) => `${v.toFixed(0)} m`);
  b.push(text(40, Y(0) + 62, 'Blue strip: the Throat, the Well of the slice, open from the fort', 26), text(40, Y(0) + 96, 'to the Spire. Height: that of all the places added up.', 26)); save('9-city-balance', Y(0) + 130, b);
}
// ================================================================ 10. the same in three rows, with the names
{
  const rows = [['North row', (z) => z < -53], ['Middle row', (z) => z >= -53 && z < 28], ['South row', (z) => z >= 28]], S = 2.05, each = 500 * S + 120, b = [text(40, 62, 'The city in three rows', 44, { bold: 1 }), text(40, 102, 'Cut from west (left) to east; names, floors and levels.', 28, { fill: SOFT })];
  rows.forEach(([name, is], i) => { const top = 190 + i * each, X = (x) => 80 + (x + 250) * 1.96, Y = (y) => top + (500 - y) * S; b.push(text(40, top - 20, name, 34, { bold: 1 }));
    for (let y = 0; y <= 500; y += 50) b.push(line([[70, Y(y)], [W - 20, Y(y)]], y === START ? INK : '#d9d1c0', y === START ? 5 : 2), text(62, Y(y) + 9, y, 24, { at: 'end', fill: SOFT }));
    if (i === 1) b.push(rect(X(WELL.x[0]), Y(500), (WELL.x[1] - WELL.x[0]) * 1.96, 500 * S, '#9fc7cf', { a: 0.5 }));
    const here = CITY.filter((c) => is((c.box[4] + c.box[5]) / 2)), m = (c) => [X((c.box[0] + c.box[1]) / 2), Y((c.box[2] + c.box[3]) / 2)];
    for (const c of here) b.push(rect(X(c.box[0]), Y(c.box[3]), (c.box[1] - c.box[0]) * 1.96, (c.box[3] - c.box[2]) * S, SIDE[c.side], { a: 0.5, line: INK }));
    for (const l of LINKS) { const A = CITY.find((c) => c.id === l.a), B = CITY.find((c) => c.id === l.b); if (here.includes(A) && here.includes(B) && l.from) b.push(line([[X(l.from[0]), Y(l.from[1])], [X(l.to[0]), Y(l.to[1])]], INK, 6)); }
    for (const s of SLOTS) { const c = here.find((k) => k.id === s.place); if (c && s.m2 > 60) b.push(line([[X(s.x[0]), Y(s.y)], [X(s.x[1]), Y(s.y)]], SUNNY, 9)); }
    const AWAY = { square: [960, 272], market: [160, 278], vein: [160, 214], ward: [965, 232], station: [300, 280], steps: [250, 236] };
    const spots = []; for (const c of here) { if (AWAY[c.id]) { const [lx, ly] = AWAY[c.id], left = lx < 540; b.push(line([[lx + (left ? 100 : -90), Y(ly) - 6], [X(left ? c.box[0] : c.box[1]), Y((c.box[2] + c.box[3]) / 2)]], INK, 2), text(lx, Y(ly) - 2, c.name, 25, { at: 'middle', bold: 1 }), text(lx, Y(ly) + 24, `level ${c.levels.join('-')}`, 24, { at: 'middle' })); continue; } const [x, y] = m(c); let yy = y; while (spots.some(([a, d]) => Math.abs(a - x) < 190 && Math.abs(d - yy) < 54)) yy += 54; spots.push([x, yy]); b.push(text(x, yy - 2, c.name, 25, { at: 'middle', bold: 1 }), text(x, yy + 24, `level ${c.levels[0]}${c.levels[1] !== c.levels[0] ? `-${c.levels[1]}` : ''}`, 24, { at: 'middle' })); } });
  const h = 190 + 3 * each; b.push(text(40, h - 30, 'Yellow: slots for the sun of the slice. Black bars: links in the row.', 26)); save('10-city-rows', h, b);
}
