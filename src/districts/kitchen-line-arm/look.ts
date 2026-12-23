// What the long tables look like: rows of cooks across the terrace, back to back, with round tables between them and lanterns
// over them on posts. What is drawn and what is solid is in shapes.ts.
import { openProps } from '../../look/catalogue/catalogue';
import { openKitchen } from '../../look/catalogue/kitchen-line';
import { openStreet } from '../../look/catalogue/red-door';
import { openStation } from '../../look/catalogue/station';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { cut, shapesOf, TILE } from '../../zone/city/shapes';
import { Shine } from '../kitchen-line/shine';
import { Stood } from '../kitchen-line/stood';
import { beside, card, TERRACE } from './card';
import { PLAN } from './plan';
import { CARTS, out, SEATS, STANDS, stoolsOf, TABLES } from './where';
import { zone } from './zone';

const DEG = 180 / Math.PI;
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), all = [...streetThings(PLAN, prints)], stood = new Stood();
  if (typeof document !== 'undefined') {
    const [kitchen, market, street, station] = await Promise.all([openKitchen(), openProps(), openStreet(), openStation()]), row = (along: number): string => `row ${Math.min(4, Math.max(0, Math.floor((along - 9) / 10)))}`;
    for (const s of STANDS) { s.cooks.forEach((name, i) => { const n = s.cooks.length, rail = name === 'wok-rail'; stood.put(row(s.along), kitchen, name, out(s, (i - (n - 1) / 2) * (s.wide / n), rail ? 0.1 : 0.5, rail ? 1.5 : 0.76), s.turn, { dirt: 0.6 }); }); if (s.seed % 2) stood.put(row(s.along), kitchen, 'barrel-stove', out(s, -s.wide / 2 - 0.6, 0.5), s.turn, { dirt: 0.7 }); }
    for (const q of TABLES) { stood.put(row(q.along), street, 'round-table', [q.x, TERRACE + 0.02, q.z], q.seed * 31); for (const [x, z, a] of stoolsOf(q)) stood.put(row(q.along), market, 'stool', [x, TERRACE + 0.02, z], a * DEG); }
    for (const [name, s, o, turn] of CARTS) { const p = beside(s, o); stood.put(row(s), market, name, [p.x, TERRACE + 0.02, p.z], p.turn * DEG + turn); }
    for (const [name, s, o, turn] of SEATS) { const p = beside(s, o); stood.put(row(s), station, name, [p.x, TERRACE + 0.02, p.z], p.turn * DEG + turn); }
    all.push(await stood.done());
  }
  const shine = new Shine(cut(drawn.look.wet!, TILE.rest), drawn.lamps, phone); all.push(shine.mesh);
  return { ...drawn, things: all, zone, draw: (dt, eye) => { shine.draw(dt, eye); stood.see(eye); }, end: () => shine.end() };
}
