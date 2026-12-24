// Rope Street under the porters' road, by keys: from their road down the public stair, 70 m, along the street over the gorge to the yard by the sea, up the back lane, and all the way back;
// the narrow stair in the rock; the two gangs; the tea counter; the sack for Porter Ngan; and the run up the stair against the clock.
export const opens = ['rope-street'];
const Y = 180.1, STOREY = 35 / 6, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way, tall = 1.2) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const back = (way) => way.slice(0, -1).reverse();
/** from one terrace to the next: up to the rock by the northern lane, and out again by the southern one, three times */
const up = (from) => [0, 1, 2].flatMap((i) => { const y = from + i * STOREY; return [[-204.8, y, 187.1], [-212.7, y + STOREY / 2, 186.7], [-212.8, y + STOREY / 2, 189.4], [-204.6, y + STOREY, 189.9]]; });
const CLIMB = [[-202.4, Y, 187], ...[180, 197.5, 215, 232.5].flatMap(up), [-202.6, 250, 186], [-206, 250, 182], [-212, 250, 181.7], [-217.4, 250, 181.7], [-222, 250, 181.7]];
const STREET = [[-201.6, Y, 187.4], [-201.6, Y, 190.8], [-203.6, Y, 194.2], [-203.6, Y, 199], [-203.7, Y, 206], [-203.8, Y, 214], [-204.8, Y, 221.4], [-206, Y, 230], [-204.6, Y, 238.6], [-204.2, Y, 245]], LANE = [[-204.8, Y, 222.6], [-209.4, Y, 225.6], [-213.2, Y, 222.4], [-213.2, Y, 212], [-213.3, Y, 197.6]];
/** up the narrow stair in the rock: eight storeys of 6.36 m, each by two flights a little over a metre wide */
const ROCK = [[-209.4, Y, 226.2], [-213.6, Y, 226.2, .5], [-219, 180, 226.2, .5], ...Array.from({ length: 8 }, (_, i) => { const y = 180 + i * 6.363; return [[-223.6, y, 226.2, .35], [-223.75, y + 3.18, 232, .35], [-225.05, y + 3.18, 232, .35], [-225, y + 6.36, 226.2, .35]]; }).flat(), [-219.6, 230.9, 226, .5], [-215.4, 230.9, 225.8]];
const gang = async (w, id, at, facing) => { await w.put(at, facing, 2500); for (let i = 0; i < 2; i++) { await w.until((q) => q.men, 60, id); if (!(await w.gang(id, at, facing, { pays: false }))) return; await w.wait(2500); } };
const use = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
/** the page, opened by the first part that is asked for */ let open = false; const opened = async (w) => { open ||= await w.arrives('west-market/stop'); return open; };
export default [
  ['stair', 400, async (w) => { if (!(await opened(w))) return; await w.put([-222, 250.05, 181.7], Math.PI / 2, 3500); if (await go(w, 'from the porters\' road down the whole stair', back([...CLIMB, [0, 0, 0]]), 2)) await go(w, 'and up it again to the road', CLIMB.slice(1), 2); }],
  ['street', 300, async (w) => { if (!(await opened(w))) return; await w.put([-201.6, Y, 185], 0, 3000); if (await go(w, 'along the street to the yard over the sea', STREET)) { if (await go(w, 'up the back lane', LANE)) await go(w, 'out of it again', back(LANE)); await go(w, 'and back to the stair', back(STREET)); } }],
  ['rock', 300, async (w) => { if (!(await opened(w))) return; await w.put([-206, Y, 226.2], -Math.PI / 2, 3000); if (await go(w, 'up the narrow stair in the rock', ROCK, 1.6)) { await go(w, 'and down again', back(ROCK), 1.6); } }],
  ['gangs', 300, async (w) => { if (!(await opened(w))) return; await gang(w, 'rope-street.cutters', [-204, Y, 220.4], 0); await gang(w, 'rope-street.chief', [-206, Y, 236], 0); }],
  ['work', 300, async (w) => {
    if (!(await opened(w))) return; await w.put([-203.7, Y, 199.6], -Math.PI / 2, 3000); const v = await w.is(); w.check('the tea counter has something to sell', !!v.use, w.text(v));
    await w.put([-199.4, Y, 184.6], Math.PI / 2, 2500); await w.e.walk(-197.4, 184.6, .5, 10, { flat: true }); await use(w, 'the weigher has a sack for him'); if (!(await go(w, 'with it up two terraces', [[-202.4, Y, 187], ...[180, 197.5].flatMap(up), [-203.4, 215, 188.4, .5]], 2))) return; await use(w, 'and Porter Ngan takes it');
  }],
];
