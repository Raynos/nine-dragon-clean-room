// The round hall under the main tower by keys: from First Station's travel stop through the wheels' nave and its new opening, down the passage, once round the market behind the pillars, under the
// hole in the middle, and all the way back; the seat sellers and their work; the three hidden things; and the page opened again in there.
export const save = 'after-mission-6', as = { level: 12, coins: 600 };
// (its one word opens the card and the opening in the nave's wall)
export const reads = [['src/districts/round-hall/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const NAVE = 7.2, Y = 4.14, RAD = Math.PI / 180, on = (deg, r) => [2 + Math.sin(deg * RAD) * r, 4 + Math.cos(deg * RAD) * r];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; }), say = (q) => [q.x, q.y, q.z].map((v) => v.toFixed(1)).join(', ');
export async function goes(w, what, way) {
  for (const [x, y, z, near = .8] of way) { await w.e.walk(x, z, near, 20, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.7 || Math.abs(q.y - y) > 1) return w.check(what, false, `on the way to ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}: ${say(q)}`); }
  return w.check(what, true, say(await here(w)));
}
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const p = (deg, r, y = Y) => { const [x, z] = on(deg, r); return [x, y, z]; };
const IN = [[-67.5, NAVE, -20], [-67, NAVE, -34], [-64, NAVE, -42], [-64, NAVE, -49], [-60, NAVE, -55.6], [-54, NAVE, -56.2], [-48, NAVE, -55], [-43.4, NAVE, -53.2], [-41, NAVE, -48.6]], THROUGH = [[-39.5, NAVE, -46.6], [-39.5, NAVE, -43], [-36.4, NAVE, -40.8], p(-140.6, 57, NAVE), p(-140.6, 48), p(-140.6, 38), p(-140.6, 30), p(-140.6, 24)];
export default [
  ['there', 300, async (w) => {
    if (!(await w.arrives('first-station/stop'))) return;
    if (!(await goes(w, 'from the travel stop up the hall and along the nave', IN))) return;
    if (!(await goes(w, 'through the opening and down the passage into the round hall', THROUGH))) return;
    if (!(await goes(w, 'once round behind the pillars, past all its shops', Array.from({ length: 16 }, (_, i) => p(-135 + (i + 1) * 22.5, 23.8))))) return;
    await goes(w, 'between two pillars to the ticket offices and out on the other side', [p(-135, 12), p(-90, 8), p(0, 8), p(0, 16), p(0, 23.8)]);
  }],
  ['back', 200, async (w) => {
    await w.put([...p(-140.6, 24)], 0, 2500); if (!(await goes(w, 'up the passage and out into the nave', [...THROUGH].reverse()))) return; await goes(w, 'and back to the travel stop', [...IN].reverse());
  }],
  // (his health back first: on the way the station's own men have been at him)
  ['gang', 200, async (w) => { await heals(w); await w.gang('round-hall.seats', p(33.75, 23.8, Y + .1), Math.PI / 2, { men: 3 }); }],
  ['finds', 90, async (w) => { await heals(w); await w.find(p(135, 4.6, Y + .05), 180 * RAD, 'thing by the offices'); await w.find(p(56.25, 28.6, Y + .05), 180 * RAD, 'thing behind the gang'); await w.find([-42.3, NAVE + .05, -38.5], -45 * RAD, 'thing in the room before the passage'); }],
  ['counters', 60, async (w) => { await w.counter(p(-90, 18.6, Y + .05), Math.PI / 2, 'noodles'); await w.counter(p(112.5, 18.6, Y + .05), -67.5 * RAD, 'trader'); }],
  ['again', 90, async (w) => { await w.put(p(-146.2, 23.6, Y + .1), w.SOUTH, 1500); await w.again('in the round hall'); }],
];
