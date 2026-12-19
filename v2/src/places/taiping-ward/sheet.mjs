// Draws Taiping Ward's plan and two sections from plan.ts on one sheet:  node v2/src/places/taiping-ward/sheet.mjs
import { writeFileSync } from 'node:fs';
import { HEART, JOINS, ROOMS, SLOT, WAYS } from './plan.ts';

const S = 6.2, FILL = { court: '#e9a23b', row: '#8fd0de', flats: '#c98f5a', deck: '#d98aa0', gate: '#9aa7b4', gateStreet: '#c7a25c', shaft: '#5d6f8a', gallery: '#7fae7a', canyon: '#45566c', roof: '#f3d98b', terrace: '#d8b27a' };
const out = [], t = (x, y, s, size = 13, o = '') => out.push(`<text x="${x}" y="${y}" font-size="${size}" ${o}>${s}</text>`);
const HOW = { stair: '#111', ramp: '#111', bridge: '#111', hook: '#0a8a5f', glide: '#2457c5' };
function panel(title, ox, oy, h, v, flip, rooms, ways, span, ticks) {
  // h, v: which numbers run across and up; flip: up is up
  const X = (n) => ox + (n - span.h[0]) * S, Y = (n) => oy + (flip ? span.v[1] - n : n - span.v[0]) * S;
  t(ox, oy - 14, title, 17, 'font-weight="700"');
  out.push(`<rect x="${X(span.h[0])}" y="${oy}" width="${(span.h[1] - span.h[0]) * S}" height="${(span.v[1] - span.v[0]) * S}" fill="#2b2f36"/>`);
  for (const [id, name] of rooms) {
    const r = ROOMS[id], a = r[h], b = r[v], y = Math.min(Y(b[0]), Y(b[1]));
    out.push(`<rect x="${X(a[0])}" y="${y}" width="${(a[1] - a[0]) * S}" height="${(b[1] - b[0]) * S}" fill="${FILL[id]}" stroke="#111" stroke-width="1.5" fill-opacity="0.92"/>`);
    const cx = X((a[0] + a[1]) / 2), cy = y + ((b[1] - b[0]) * S) / 2;
    t(cx, cy - 3, name ?? r.name, 13, 'text-anchor="middle" font-weight="700"');
    t(cx, cy + 13, `${r.y[0]} m`, 12, 'text-anchor="middle"');
  }
  const at = { x: 0, y: 1, z: 2 };
  for (const w of WAYS.filter(ways)) out.push(`<polyline points="${w.path.map((p) => `${X(p[at[h]])},${Y(p[at[v]])}`).join(' ')}" fill="none" stroke="${HOW[w.how]}" stroke-width="${w.wide ? 4 : 2.5}" ${w.wide ? '' : 'stroke-dasharray="6 5"'} stroke-linejoin="round"/>`);
  for (let n = ticks.from; n <= ticks.to; n += ticks.every) { const y = Y(n); out.push(`<line x1="${ox - 8}" x2="${ox}" y1="${y}" y2="${y}" stroke="#555"/>`); t(ox - 12, y + 4, n, 11, 'text-anchor="end" fill="#555"'); }
  return { X, Y };
}
const plan = panel('Plan, seen from above (north is up; x across, z down)', 70, 90, 'x', 'z', false, [['roof', ''], ['canyon'], ['gallery'], ['shaft'], ['court'], ['deck', 'Laundry Deck over Dentist Row over Cut Flats'], ['gateStreet'], ['terrace'], ['gate']], (w) => true, { h: [-130, -30], v: [12, 122] }, { from: 20, to: 120, every: 10 });
for (const z of [SLOT.stair, SLOT.light]) out.push(`<rect x="${plan.X(SLOT.x[0])}" y="${plan.Y(z[0])}" width="${(SLOT.x[1] - SLOT.x[0]) * S}" height="${(z[1] - z[0]) * S}" fill="none" stroke="#2457c5" stroke-width="2"/>`);
out.push(`<rect x="${plan.X(HEART.counter.x[0])}" y="${plan.Y(HEART.counter.z[0])}" width="${8 * S}" height="${5 * S}" fill="#b3261e"/>`);
out.push(`<rect x="${plan.X(ROOMS.row.x[0])}" y="${plan.Y(ROOMS.row.z[0])}" width="${8 * S}" height="${48 * S}" fill="none" stroke="#0b6b80" stroke-width="3"/>`);
for (const [id, j] of Object.entries(JOINS)) { const x = plan.X(j.at[0]), y = plan.Y(j.at[2]); out.push(`<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#b3261e" stroke-width="4"/>`); t(Math.max(x, 190), id === 'temple-street' ? y - 22 : y + 26, `${id} ${j.at[1]} m, ${j.wide} m wide`, 12, 'text-anchor="middle" fill="#fff" font-weight="700"'); }
const v = { from: 170, to: 260, every: 10 };
panel('Section west to east through the court (looking north)', 800, 90, 'x', 'y', true, [['court'], ['flats'], ['row'], ['deck'], ['roof'], ['terrace'], ['gate']], (w) => !['gallery'].includes(w.to) && w.to !== 'dragon-vein' && w.to !== 'temple-street', { h: [-130, -30], v: [165, 265] }, v);
panel('Section north to south through the stacked zones (looking west)', 800, 660, 'z', 'y', true, [['canyon'], ['shaft'], ['gallery'], ['flats'], ['row'], ['deck']], (w) => ['flats', 'gallery'].includes(w.from) || (w.from === 'row' && w.how === 'hook'), { h: [12, 122], v: [165, 265] }, v);
let y = 830; t(70, y, 'What each room is for', 17, 'font-weight="700"');
for (const r of Object.values(ROOMS)) t(70, (y += 21), `${r.name}: ${r.x[1] - r.x[0]} x ${r.z[1] - r.z[0]} m, floor ${r.y[0]}, ${(r.y[1] - r.y[0]).toFixed(0)} m high. ${r.does}`);
t(70, (y += 34), 'Black: walked. Green: hook. Blue dashes: glide. Blue boxes: the two holes in the court’s floor. Red: Mr. Ho’s counter.');
t(70, (y += 21), 'Red rings: the joins. Dragon Vein and Temple Street get real links here for the first time.');
writeFileSync(new URL('../../../../docs/v2/taiping-ward.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="1540" height="1190" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#f3efe6"/>${out.join('\n')}</svg>\n`);
