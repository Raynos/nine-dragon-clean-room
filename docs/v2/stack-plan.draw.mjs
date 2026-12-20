// Draws docs/v2/stack/*.svg and *.png from the numbers of the stack plan:   node docs/v2/stack-plan.draw.mjs
// 1080 wide, so that a phone shows it whole: nothing that matters is written smaller than 24. (PNG by rsvg-convert.)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CANYON, CITY, FRAME, HOMES, LEGS, PLACES, RAIL, ROOMS, SHOTS, SPOTS, START } from './stack-plan.data.mjs';
import { DISTRICTS, SLICE, districtOf, floorY } from './stack-plan.model.mjs';
import { ALL, CUTS, DEEPEST, LANDINGS, LINKS, SIDES, SLOTS, faults, inCity } from './stack-plan.check.mjs';

if (faults.length) throw new Error(faults.join('\n'));
const out = join(dirname(fileURLToPath(import.meta.url)), 'stack'); mkdirSync(out, { recursive: true });
const W = 1080, INK = '#1d1a17', PAPER = '#f6f1e6', SOFT = '#8b8172', SUNNY = '#ffd24a', WATER = '#dfe6e4';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x, y, s, size = 26, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${o.fill ?? INK}" text-anchor="${o.at ?? 'start'}" font-weight="${o.bold ? 700 : 400}"${o.halo === false ? '' : ` stroke="${o.halo ?? PAPER}" stroke-width="${size / 5}" stroke-linejoin="round" paint-order="stroke"`}${o.turn ? ` transform="rotate(${o.turn} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}>${esc(s)}</text>`;
const rect = (x, y, w, h, fill, o = {}) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${o.r ?? 3}" fill="${fill}" fill-opacity="${o.a ?? 1}" stroke="${o.line ?? 'none'}" stroke-width="${o.w ?? 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const line = (pts, colour, w = 4, o = {}) => `<polyline points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${o.a ?? 1}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const disc = (x, y, r, fill, o = {}) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${o.line ?? 'none'}" stroke-width="3"/>`;
const arrow = (x, y, dx, dy, colour, s = 12) => { const n = Math.hypot(dx, dy) || 1, [a, b] = [dx / n, dy / n]; return `<polygon points="${[[x + a * s, y + b * s], [x - a * s - b * s * 0.8, y - b * s + a * s * 0.8], [x - a * s + b * s * 0.8, y - b * s - a * s * 0.8]].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${colour}"/>`; };
function save(name, height, body) {
  const h = Math.ceil(height);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" font-family="Helvetica Neue, Helvetica, Arial, PingFang TC, sans-serif">
<title>${esc(name)}</title>
${rect(0, 0, W, h, PAPER, { r: 0 })}
${body.join('\n')}
</svg>\n`;
  const png = execFileSync('rsvg-convert', [], { input: svg, maxBuffer: 8 * 1024 * 1024 });
  for (const [ext, bytes] of [['svg', Buffer.from(svg)], ['png', png]]) {
    const path = join(out, `${name}.${ext}`);
    if (process.argv.includes('--check')) {
      if (!existsSync(path) || !readFileSync(path).equals(bytes)) throw new Error(`${name}.${ext} is stale`);
    } else writeFileSync(path, bytes);
  }
  console.log(`${name} · ${W} × ${h}`);
}
const colourOf = (v) => PLACES[v.place]?.colour ?? SOFT, byId = new Map(ALL.map((v) => [v.id, v])), order = DISTRICTS;
const key = (x, y, gap = 34, size = 26) => order.map((p, i) => rect(x + (i % 2) * 520, y + (i >> 1) * gap, 28, 24, PLACES[p].colour) + text(x + 40 + (i % 2) * 520, y + 21 + (i >> 1) * gap, `${PLACES[p].name} ${PLACES[p].zh}`, size)).join('');

function canyon(draw) {
  return CANYON.reaches.map(([, x0, x1, z0, z1]) => draw({ x0, x1, z0, z1 }, WATER, { r: 0 })).join('');
}

// Two linked sections. The top one follows the opening street. The lower
// section unfolds the two bends, preserving horizontal distances and heights.
{
  const body = [
    text(38, 60, 'Nine Dragon City  /  The section', 44, { bold: 1 }),
    text(40, 104, 'Heights in metres above Dragon Gate Square · sea level +250 m', 26, { fill: SOFT }),
    key(40, 132),
  ];
  const cuts = [
    { from: -112, to: 62, axis: 'x', at: -28.5, name: 'The Covered Road' },
    ...CANYON.line.slice(1).map(([x, z], i) => {
      const [a, b] = CANYON.line[i];
      return { from: x === a ? b : a, to: x === a ? z : x, axis: x === a ? 'z' : 'x', at: x === a ? a : b, name: CANYON.reaches[i][0] };
    }),
  ];
  function section(lines, ymin, ymax, top, scale) {
    const length = lines.reduce((n, l) => n + l.to - l.from, 0), Y = (y) => top + (ymax - y) * scale;
    const X = (u) => 88 + u / length * 950;
    body.push(rect(88, top, 950, (ymax - ymin) * scale, '#e4ebe8', { r: 0 }));
    for (let y = ymin; y <= ymax; y += 10) {
      body.push(line([[88,Y(y)], [1038,Y(y)]], y ? '#c1cdca' : '#979483', y ? 2 : 4), text(72,Y(y)+8, y > 0 ? '+' + y : y,24,{ at:'end', fill:SOFT }));
    }
    let along = 0;
    for (const l of lines) {
      const a = l.from, b = l.to, isX = l.axis === 'x';
      const U = (t) => X(along + t - a);
      if (along) body.push(line([[U(a), top], [U(a), Y(ymin)]], '#6f8583', 2, { dash: '10 8' }));
      body.push(text(U((a + b) / 2), top - 21, l.name, 28, { bold: 1, at: 'middle' }));
      for (const [, x0, x1, y0, y1, z0, z1] of HOMES) {
        const [p, q, lo, hi] = isX ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
        if (hi <= l.at || lo > l.at || p >= b || q <= a) continue;
        body.push(rect(U(Math.max(a,p)), Y(y1), U(Math.min(q,b)) - U(Math.max(a,p)), Y(y0)-Y(y1), '#89958e', {line:INK, r:0}));
      }
      for (const v of SLICE.floors) {
        const [x0,x1,z0,z1] = v.floor, [p,q,lo,hi] = isX ? [x0,x1,z0,z1] : [z0,z1,x0,x1];
        if (lo > l.at || hi <= l.at || p >= b || q <= a) continue;
        const start = Math.max(a,p), end = Math.min(b,q);
        const y = (u) => floorY(v, isX ? u : l.at, isX ? l.at : u);
        if (Math.min(y(start),y(end)) < ymin || Math.max(y(start),y(end)) > ymax) continue;
        const pts = [[U(start),Y(y(start))], [U(end),Y(y(end))]], colour = PLACES[v.district].colour;
        if (lines.length === 1 && v.y[0] === v.y[1]) {
          const ceiling = Math.min(ymax, y(start) + Math.min(v.h, 10));
          body.push(rect(U(start),Y(ceiling),U(end)-U(start),Y(y(start))-Y(ceiling),colour,{a:0.22, r:0}));
        }
        body.push(line(pts,INK,10), line(pts,colour,6));
      }
      along += b-a;
    }
    const label = (u, y, what, dy = -13) => body.push(text(X(u),Y(y)+dy,what,24,{bold:1,at:'middle'}));
    if (lines.length === 1) {
      label(28, 0, 'S1 · Covered Road'); label(84, 0, 'S2 · Square'); label(84, -8, 'Underdeck', 34);
      label(31, 14, 'Pigeon Roofs'); label(136, 0, 'Clock Yard'); label(116, 6, 'Temple');
      label(8 + 37,-8,'Relay',34); label(65, -8, 'Switch House', -13);
      label(134, -30, 'Taiping Ward'); label(69, -37, 'Family Ledge');
    } else {
      label(37, 26, 'Homes'); label(88, 14, 'Roof bridge'); label(142, 28, 'Homes');
      label(8, -12, 'Cars'); label(26, -20, 'Cages'); label(41, -8, 'Duct');
      label(18, -40, 'Trunks'); label(42, -30, 'Laundry');
      label(72, -14, 'Bend'); label(83, -20, 'Lantern', 32);
      label(105, -10, 'Drying'); label(91, -44, 'Valve'); label(131, -16, 'Tank');
      label(150, -12, 'Tea'); label(163, -20, 'Gate', 34); label(142, -35, 'V4 · Red Main');
      label(34, -54, 'Dry channel'); label(130, -60, 'V5 · Gauge Yard');
      const u = X(154);
      body.push(line([[u,Y(-36)],[u,Y(-57)]], '#527686',5,{dash:'8 8'}), arrow(u,Y(-57),0,1,'#527686',10),text(u+12,Y(-48),'25 m',24,{bold:1}));
    }
  }
  section(cuts.slice(0,1), -40, 20, 320, 8);
  body.push(text(40, 873, 'The crooked canyon', 38,{bold:1}), text(40,914,'Follow the centre line east, turn south and turn east again.',26,{fill:SOFT}));
  section(cuts.slice(1), -60, 40, 994, 7.8);
  const samples = LANDINGS.reduce((a,l)=>a+l.samples,0).toLocaleString('en');
  body.push(text(40,1840,`${samples} drop samples · deepest ${DEEPEST.d} m · visible return at every landing`,26,{bold:1}),
    text(40,1881,'The sections cut the floors where they cross each survey line.',26),
    text(40,1918,'Solid grey blocks are occupied bridges. Colours identify the districts.',26));
  save('1-side',1960,body);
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
plan('2-top', 'Nine Dragon City  /  The plan', '27 streets · occupied crossings · four train stops', [-120, 120, -87, 122], 4.16, (p) => {
  const { b, X, Z, R } = p; b.push(key(40, 1080), canyon(R));
  b.push(line(CANYON.line.map(([x,z])=>[X(x),Z(z)]),'#527686',6,{dash:'9 8'}));
  for (const v of ALL.filter((w)=>w.kind==='way' && w.mid[1]<30 && w.place!=='bridges')) b.push(R(v.rect,colourOf(v),{a:0.34,r:0}));
  for (const v of [...ROOMS].filter((r) => r.y < 20).sort((q, r) => q.y - r.y)) b.push(R(v.rect, colourOf(v), { a: 0.1, line: colourOf(v), w: v.kind === 'hall' ? 4 : 2, dash: v.kind === 'hall' ? '' : '7 6' }));
  railOn(p);
  for (const v of [...LEGS].sort((q, r) => q.mid[1] - r.mid[1])) { b.push(R(v.rect, colourOf(v), { a: v.id === 'V5' ? 0.2 : 0.72, line: INK })); }
  const seen = []; for (const v of LEGS) { let [cx, cz] = centre(v.rect), n = 0; const nudge = { V5: [15, 7], V3: [-16, 5], K2: [6, 0], W3: [-9, 0], W1: [0, 3], T1: [0, -3], V1: [-1, 5], V2: [-1, -4], K4: [0, -2], K3: [0, -4], S4: [2, 0] }[v.id]; if (nudge) { cx += nudge[0]; cz += nudge[1]; } while (seen.some(([a, c]) => Math.hypot(a - cx, c - cz) < 8) && n++ < 6) { cx += (v.along === 'x' ? 6 : 0); cz += (v.along === 'x' ? 0 : 6); } seen.push([cx, cz]); const along = v.along === 'x' ? [v.sign, 0] : [0, v.sign]; b.push(arrow(X(cx) + along[0] * 34, Z(cz) + along[1] * 30, along[0], along[1], INK, 9), text(X(cx), Z(cz) + 9, v.id, 26, { at: 'middle', bold: 1 })); }
  b.push(text(40,1230,'Blue dashes follow the section. Black dashes follow the 9:40.',26));
  b.push(text(40,1267,'Arrows give street directions. The pale rectangles are side rooms.',26));
}, { below: 312 });

// ================================================================ 3. each place from above, floor by floor, with its camps and the spots of its paintings
const BOX = { square: [-116, 70], station: [4, 118], market: [-112, 22], steps: [-104, 90], ward: [-84, 90], vein: [-103, 82] };
const FLOORS = { square: [['The roofs', 10, 70], ['The street', -4, 10], ['Under the street', -20, -4]], station: [['The trains', 9, 40], ['Street and yard', -4, 9], ['The shed', -20, -4]], market: [['The loft', 10, 60], ['Gate Hall and landing', 1, 10], ['The food deck', -6, 1], ['The car decks', -25, -6]],
  steps: [['The stair head and inhabited bridges', -6, 30], ['The landing and the court', -14, -6], ['The foot', -40, -14]], ward: [['The Water Gate', -27, 0], ['The row, the court, the laundry', -40, -27]], vein: [['Pipe Gate and the Red Main', -42, -16], ['The valve floor', -50, -42], ['The dry channel and Gauge Yard', -70, -50]] };
order.forEach((place, i) => {
  const [x0, x1] = BOX[place], scale = 1000 / (x1 - x0), P = PLACES[place], X = (x) => 40 + (x - x0) * scale, b = [text(40, 62, `${P.name} ${P.zh}`, 44, { bold: 1 }), text(40, 102, 'Elevation in metres relative to the Square · sunlight in gold', 27, { fill: SOFT })];
  let top = 200; const yOf = (v) => (v.kind === 'way' && v.b ? (v.a[1] + v.b[1]) / 2 : v.mid[1]);
  for (const [name, lo, hi] of FLOORS[place]) {
    const on = (v) => yOf(v) >= lo && yOf(v) < hi && !/^[pq]\d/.test(v.id) && v.id !== 'P1', mine = ALL.filter((v) => districtOf(v) === place && on(v) && v.rect.x1 > x0 && v.rect.x0 < x1), others = ALL.filter((v) => districtOf(v) !== place && on(v));
    const z0 = Math.min(...mine.map((v) => v.rect.z0)) - 4, z1 = Math.max(...mine.map((v) => v.rect.z1)) + 4, Z = (z) => top + (z - z0) * scale, tall = (z1 - z0) * scale, id = `c${top | 0}`;
    const Q = (r, fill, q) => rect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale, fill, q);
    b.push(text(40, top - 16, name, 32, { bold: 1 }), `<clipPath id="${id}"><rect x="30" y="${top}" width="1020" height="${tall}"/></clipPath><g clip-path="url(#${id})">`, rect(30, top, 1020, tall, '#efe8d8', { r: 0 }), canyon(Q));
    for (const v of others) b.push(Q(v.rect, '#b9b0a0', { a: 0.45, line: '#8b8172', w: 1 }));
    for (const v of mine.filter((m) => m.kind === 'way')) b.push(Q(v.rect, v.place === 'roofs' ? PLACES.roofs.colour : P.colour, { a: 0.38, line: P.colour, w: 1 }));
    for (const v of mine.filter((m) => m.kind !== 'way')) b.push(Q(v.rect, P.colour, { a: v.kind === 'leg' ? 0.7 : v.kind === 'hall' ? 0.36 : 0.24, line: v.kind === 'leg' ? INK : P.colour, w: v.kind === 'hall' ? 6 : 3, dash: v.kind === 'camp' || v.kind === 'elite' ? '10 7' : '' }));
    for (const c of CUTS.filter((k) => mine.includes(k.v))) b.push(Q({ x0: c.cx - c.lx / 2, x1: c.cx + c.lx / 2, z0: c.cz - c.lz / 2, z1: c.cz + c.lz / 2 }, SUNNY, { a: 0.95 }));
    for (let k = 0; k + 1 < RAIL.line.length; k++) { const [p, q] = [RAIL.line[k], RAIL.line[k + 1]]; if (Math.max(p[1], q[1]) >= lo && Math.min(p[1], q[1]) < hi) b.push(line([[X(p[0]), Z(p[2])], [X(q[0]), Z(q[2])]], INK, 5, { dash: '14 9' })); }
    for (const v of mine.filter((w) => w.kind === 'way' && w.b && w.b[1] !== w.a[1])) { const [cx, cz] = centre(v.rect), d = [v.b[0] - v.a[0], v.b[2] - v.a[2]], down = v.b[1] < v.a[1] ? 1 : -1; b.push(arrow(X(cx), Z(cz), d[0] * down, d[1] * down, INK, 10)); }
    // a name with its line under it: as near the middle as it goes without lying on another, or on a spot
    const placed = [], clash = (x, y, w, h) => placed.reduce((n, o) => n + Math.max(0, Math.min(x + w, o[0] + o[2]) - Math.max(x - w, o[0] - o[2])) * Math.max(0, Math.min(y + h, o[1] + o[3]) - Math.max(y - h, o[1] - o[3])), 0);
    const put = (x, z, lines) => { const w = Math.max(...lines.map(([t, n]) => t.length * n * 0.255)) + 4, h = lines.reduce((n, l) => n + l[1] * 0.56, 0), tries = []; for (let dy = -90; dy <= 90; dy += 9) for (let dx = -80; dx <= 80; dx += 20) { const px = Math.max(36 + w, Math.min(1044 - w, X(x) + dx)), py = Math.max(top + h + 4, Math.min(top + tall - h - 4, Z(z) + dy)); tries.push([clash(px, py, w, h) * 4 + Math.hypot(dx * 0.8, dy), px, py]); } tries.sort((m, n) => m[0] - n[0]); const [, px, py] = tries[0]; placed.push([px, py, w, h]); let y = py - h; for (const [t, n, q] of lines) { y += n * 1.12; b.push(text(px, y - n * 0.2, t, n, { at: 'middle', ...q })); } };
    for (const [paint, at, p, q] of SHOTS) {
      const v = byId.get(at);
      if (!(at === 'rail' ? place === 'station' && lo === 9 : v && mine.includes(v))) continue;
      const k = paint.split('/')[1].slice(0, 2), n = at === 's13' ? 'T6' : k;
      const d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d), x = X(p[0]), z = Z(p[2]);
      let px = x, pz = z;
      if (placed.some(([a,b]) => Math.hypot(a-x,b-z) < 42)) {
        for (let i = 0; i < 8; i++) {
          px = x + 48 * Math.cos(Math.PI / 4 * i);
          pz = z + 48 * Math.sin(Math.PI / 4 * i);
          if (px > 55 && px < 1025 && pz > top + 22 && pz < top + tall - 22 &&
            !placed.some(([a,b]) => Math.hypot(a-px,b-pz) < 42)) break;
        }
        b.push(line([[x,z], [px,pz]], '#2a2a7a', 2), disc(x,z,4,'#2a2a7a'));
      }
      b.push(arrow(px + (d[0] / l) * 24, pz + (d[1] / l) * 24, d[0], d[1], '#2a2a7a', 9),
        disc(px, pz, 17, '#2a2a7a', { line: PAPER }), text(px, pz + 8, n, 24, { at: 'middle', fill: '#fff', halo: false, bold: 1 }));
      placed.push([px,pz,21,21]);
    }
    for (const [, , , x, y, z] of SPOTS.filter((k) => k[0] === place && ['shop', 'rare', 'board'].includes(k[1]) && k[4] >= lo && k[4] < hi)) placed.push([X(x), Z(z), 11, 11]);
    for (const v of mine.filter((m) => m.kind === 'leg')) { const [cx, cz] = centre(v.rect), al = v.along === 'x' ? [v.sign, 0] : [0, v.sign], e = v.long / 2 - 2, climb = v.height(v.long) !== v.height(0); b.push(arrow(X(cx + al[0] * e), Z(cz + al[1] * e), al[0], al[1], INK, 13)); placed.push([X(cx + al[0] * e), Z(cz + al[1] * e), 12, 12]); put(cx, cz, [[`${v.id} ${v.name}`, 27, { bold: 1 }], [`${level(v.height(0))}${climb ? ` to ${level(v.height(v.long))}` : ''}, ${v.long.toFixed(0)} x ${v.w} m`, 24]]); }
    for (const v of mine.filter((m) => ['hall', 'camp', 'elite', 'yard'].includes(m.kind))) { const [cx, cz] = centre(v.rect); put(cx, cz, [[v.name, 25, { bold: v.kind === 'hall' }], [`${v.kind === "elite" ? "den" : v.kind} ${level(v.y)}`, 24, { fill: '#4a4238' }]]); }
    for (const v of others.filter((m) => m.kind === 'leg')) { const [cx, cz] = centre(v.rect); if (cx > x0 && cx < x1 && cz > z0 + 2 && cz < z1 - 2) put(cx, cz, [[v.id, 25, { fill: '#6b6255' }]]); }
    for (const [, what, , x, y, z] of SPOTS.filter((k) => k[0] === place && ['shop', 'rare', 'board'].includes(k[1]) && k[4] >= lo && k[4] < hi)) b.push(disc(X(x), Z(z), 9, { board: '#1f6fd0', shop: '#1a8a4c', rare: '#b0249a' }[what], { line: PAPER }));
    b.push('</g>', rect(30, top, 1020, tall, 'none', { r: 0, line: SOFT, w: 2 })); top += tall + 66;
  }
  const to = (bearing) => { const d = ((bearing - 65) * Math.PI) / 180; return [Math.cos(d), Math.sin(d)]; }, [ax, az] = to(0), [sx, sz] = to(225), nx = 985, nz = 76;
  b.push(disc(nx, nz, 40, PAPER, { line: SOFT }), line([[nx - ax * 24, nz - az * 24], [nx + ax * 20, nz + az * 20]], INK, 4), arrow(nx + ax * 26, nz + az * 26, ax, az, INK, 11), text(nx + ax * 56, nz + az * 56 + 9, 'N', 25, { at: 'middle', bold: 1 }), disc(nx + sx * 52, nz + sz * 52, 9, SUNNY, { line: '#b8860b' }));
  if (place === 'market') {
    b.push(text(40, top, 'Level 3 · Siu’s Roof', 32, { bold: 1 }));
    const px = (x) => 40 + (x - 61) * 14, pz = (z) => top + 24 + (z + 79) * 14;
    for (const f of SLICE.floors.filter((v) => /^[pqP]\d/.test(v.id))) {
      const [x0,x1,z0,z1] = f.floor;
      b.push(rect(px(x0),pz(z0),px(x1)-px(x0),pz(z1)-pz(z0), f.id === 'P1' ? P.colour : PLACES.roofs.colour, {a:0.4, line:INK}));
    }
    b.push(text(px(78), pz(-66), 'Siu’s Roof', 26, { bold:1, at:'middle' }), text(px(78), pz(-63), '+80 m', 24,{at:'middle'}));
    ['Return to the Kite Pocket after the Market.', 'Climb eight flights or take the kite hoist.', 'The netted scaffold rises 68 m from the', 'roof walk to this corner of Kite Village.', 'The upper network remains closed.'].forEach((s,i) => b.push(text(470,top+116+i*42,s,26)));
    top += 470;
  }
  const y = top - 20; [['board', '#1f6fd0', 56], ['shop', '#1a8a4c', 176], ['rare', '#b0249a', 286], ['sun', SUNNY, 386]].forEach(([n, c, x]) => b.push(disc(x, y - 9, 10, c), text(x + 18, y, n, 25))); b.push(disc(490, y - 9, 15, '#2a2a7a'), text(514, y, 'where a painting stands', 25), text(40, y + 36, 'Stair arrows point down. Other districts are grey.', 25), text(40, y + 68, 'The dashed line follows the train.', 25), line([[780, y + 59], [780 + 20 * scale, y + 59]], INK, 6), text(770, y + 68, '20 m', 25, { at: 'end' }));
  save(`${i + 3}-${place}`, Math.round(y + 94), b);
});

// ================================================================ 9. the whole city, above and below 250 m
const cityBoxes = CITY.map((c) => ({ ...c, box: inCity(c.box) }));
const SIDE = { above: '#e0a021', start: '#e23b2e', below: '#4d63c9' };
{
  const top = 170, S = 1.9, X = (x) => 80 + (x + 250) * 1.12, Y = (y) => top + (500 - y) * S, b = [text(40, 62, 'The city in section · 31 places', 44, { bold: 1 }), text(40, 102, 'Three at road level, fourteen below and fourteen above.', 28, { fill: SOFT })];
  for (let y = 0; y <= 500; y += 50) b.push(line([[70, Y(y)], [X(250), Y(y)]], y === START ? INK : '#d9d1c0', y === START ? 5 : 2), text(62, Y(y) + 9, y, 25, { at: 'end', fill: y === START ? INK : SOFT, bold: y === START }));
  for (const c of [...cityBoxes].sort((p, q) => p.box[4] - q.box[4])) b.push(rect(X(c.box[0]), Y(c.box[3]), (c.box[1] - c.box[0]) * 1.12, (c.box[3] - c.box[2]) * S, SIDE[c.side], { a: 0.42, line: INK }));
  const bx = 690, bar = (i, what, fmt) => { const y = top + 60 + i * 245; b.push(text(bx, y - 14, what, 30, { bold: 1 })); SIDES.forEach((s, k) => { const v = s[what === 'height' ? 'high' : what], m = Math.max(...SIDES.map((q) => q[what === 'height' ? 'high' : what])); b.push(rect(bx, y + k * 58, Math.max(6, (v / m) * 300), 46, SIDE[s.side]), text(bx + 12, y + 33 + k * 58, `${s.side} ${fmt(v)}`, 27, { bold: 1 })); }); };
  bar(0, 'places', (v) => v); bar(1, 'ground', (v) => `${(v / 1000).toFixed(0)},000 m²`); bar(2, 'camps', (v) => v); bar(3, 'height', (v) => `${v.toFixed(0)} m`);
  b.push(text(40, Y(0) + 62, 'Stacked boxes show each district’s reserved envelope. Heights', 26), text(40, Y(0) + 96, 'are added across districts. Overlapping footprints are expected.', 26)); save('9-city-balance', Y(0) + 130, b);
}
// ================================================================ 10. the same in three rows, with the names
{
  const rows = [['North · district centres before z 0', (z) => z < 0], ['Middle · z 0 to 80', (z) => z >= 0 && z < 80], ['South · from z 80', (z) => z >= 80]], S = 2.05, each = 500 * S + 120, b = [text(40, 62, 'The city in three rows', 44, { bold: 1 }), text(40, 102, 'West at left · elevation above the Undercity in metres', 28, { fill: SOFT })];
  rows.forEach(([name, is], i) => { const top = 190 + i * each, X = (x) => 80 + (x + 250) * 1.96, Y = (y) => top + (500 - y) * S; b.push(text(40, top - 20, name, 34, { bold: 1 }));
    for (let y = 0; y <= 500; y += 50) b.push(line([[70, Y(y)], [W - 20, Y(y)]], y === START ? INK : '#d9d1c0', y === START ? 5 : 2), text(62, Y(y) + 9, y, 24, { at: 'end', fill: SOFT }));
    const here = cityBoxes.filter((c) => is((c.box[4] + c.box[5]) / 2)), m = (c) => [X((c.box[0] + c.box[1]) / 2), Y((c.box[2] + c.box[3]) / 2)];
    for (const c of here) b.push(rect(X(c.box[0]), Y(c.box[3]), (c.box[1] - c.box[0]) * 1.96, (c.box[3] - c.box[2]) * S, SIDE[c.side], { a: 0.5, line: INK }));
    for (const l of LINKS) { const A = cityBoxes.find((c) => c.id === l.a), B = cityBoxes.find((c) => c.id === l.b); if (here.includes(A) && here.includes(B) && l.from) b.push(line([[X(l.from[0]+FRAME.offset[0]), Y(l.from[1])], [X(l.to[0]+FRAME.offset[0]), Y(l.to[1])]], INK, 6)); }
    for (const s of SLOTS) { const c = here.find((k) => k.id === s.place); if (c && s.m2 > 60) b.push(line([[X(s.x[0]+FRAME.offset[0]), Y(s.y)], [X(s.x[1]+FRAME.offset[0]), Y(s.y)]], SUNNY, 9)); }
    const AWAY = { square: [310, 305], market: [150, 267], vein: [165, 208], ward: [820, 219], station: [825, 265], steps: [215, 242] };
    const spots = []; for (const c of here) { if (AWAY[c.id]) { const [lx, ly] = AWAY[c.id], left = lx < 540; b.push(line([[lx + (left ? 100 : -90), Y(ly) - 6], [X(left ? c.box[0] : c.box[1]), Y((c.box[2] + c.box[3]) / 2)]], INK, 2), text(lx, Y(ly) - 2, c.name, 25, { at: 'middle', bold: 1 }), text(lx, Y(ly) + 24, `level ${c.levels.join('-')}`, 24, { at: 'middle' })); continue; } const [x, y] = m(c); let yy = y; while (spots.some(([a, d]) => Math.abs(a - x) < 190 && Math.abs(d - yy) < 54)) yy += 54; spots.push([x, yy]); b.push(text(x, yy - 2, c.name, 25, { at: 'middle', bold: 1 }), text(x, yy + 24, `level ${c.levels[0]}${c.levels[1] !== c.levels[0] ? `-${c.levels[1]}` : ''}`, 24, { at: 'middle' })); } });
  const h = 190 + 3 * each; b.push(text(40, h - 30, 'Gold marks the daylight slots. Black bars join neighbours.', 26)); save('10-city-rows', h, b);
}
