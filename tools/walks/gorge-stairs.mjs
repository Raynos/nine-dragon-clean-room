// From the coffin makers' street up to the Hanging Village on foot and back down: out of the street on to the terrace, the iron steps round the bay window, seven storeys up to the north road, over its rock to
// the second public stair, twelve storeys up to the gold street, along it and through the alley into the village's yards. Then the gang there, and a run at the railings (who leaps over one means to: nobody is held in the open city).
export const as = { level: 13, coins: 300 }, url = '?city=city', save = 'after-mission-6';
import { along, says, spotOf } from '../zone/by-the-floors.mjs';

const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }), SHARE = 'gold-street.share', STOP = 'gold-street/stop', LONG_LIFE = 'coffin-wall/stop';
/** two flights up from a landing over the gorge, and two more: from corner to corner, x, y, z */
const storeys = (from, n, high, corners) => Array.from({ length: n }, (_, i) => corners.map(([x, up, z]) => [x, from + i * high + up * high, z])).flat();
const LOW = [[-80.8, 206.5, -175], [-79.2, 206.5, -178], [-78.8, 206.5, -181], [-78.8, 209.17, -186.9], [-82.6, 209.17, -187.8]], FIRST = storeys(209.17, 7, 35 / 6, [[-82.6, 0, -190.6], [-90, .5, -190.6], [-90, .5, -187.8], [-82.7, 1, -187.8]]);
const ROAD = [[-81, 250, -186.2], [-81.4, 250, -184.4], [-93.6, 250, -184.4], [-95.4, 250.1, -182.5], [-105.4, 250.1, -182.5], [-119, 250, -182.4]], SECOND = storeys(250, 12, 6.25, [[-125.3, 0, -183.6], [-131.6, .5, -183.6], [-131.6, .5, -180.1], [-125.3, 1, -180.1]]);
const TO = [[-124, 325, -181.5], [-124, 325, -186], [-134, 325, -186], [-147.6, 325.2, -187], [-149.8, 325.1, -183]], STREET = [[-149.8, 325.1, -183], [-149.6, 325.1, -165], [-149.8, 325.1, -146], [-150.6, 325.1, -132], [-151.4, 325.1, -118.5], [-155, 325.1, -118.45], [-164.6, 325.1, -118.45], [-171.5, 325.1, -118]];
/** straight from corner to corner by the W key, with his life given back: what is asked is the way, not the fights on it */
async function goes(w, what, corners) {
  for (const [i, [x, y, z]] of corners.entries()) { await heals(w); await w.e.walk(x, z, .5, 10, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1 || Math.abs(v.y - y) > .7 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${corners.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const back = (corners) => [...corners].reverse();
export default [
  ['up', 420, async (w) => { if (!(await w.arrives(LONG_LIFE))) return; await w.wait(1200); await w.put([-81, 206.6, -172.5], w.NORTH, 1200); if ((await goes(w, 'over the terrace and up the iron steps', LOW)) === false) return; if ((await goes(w, 'seven storeys up to the north road', FIRST)) === false) return; await goes(w, 'over the road to the second stair', ROAD); await says(w); }],
  ['gold', 420, async (w) => { await w.put([-119, 250.1, -182.4], w.WEST ?? -Math.PI / 2, 1500); if ((await goes(w, 'twelve storeys up to the ledge', SECOND)) === false) return; if ((await goes(w, 'to the gold street', TO)) === false) return; if ((await goes(w, 'along it, past the collectors, and through the alley into the yards', STREET)) === false) return; await along(w, [['up the village\'s stair to its first landing', [-175.4, 331.3, -155.9]]]); await says(w); }],
  ['back', 600, async (w) => { await w.put([-171.5, 325.2, -118], Math.PI / 2, 1500); if ((await goes(w, 'back through the alley to the stop', back(STREET))) === false) return; if ((await goes(w, 'to the stair\'s head', back(TO))) === false) return; if ((await goes(w, 'twelve storeys down', back(SECOND))) === false) return; if ((await goes(w, 'over the north road', back(ROAD))) === false) return; if ((await goes(w, 'seven storeys down', back(FIRST))) === false) return; await goes(w, 'down the iron steps to the coffin makers', back(LOW)); await says(w); }],
  ['gang', 300, async (w) => { if (!(await w.arrives(STOP))) return; await w.put([-150.4, 325.2, -145], 0, 2000); await w.until((q) => q.men, 60, SHARE); await w.gang(SHARE, [-150.4, 325.2, -134], 0, { men: 3, pays: false }); }],
  ['rails', 200, async (w) => { for (const [what, at, facing, low] of [['the terrace', [-79.4, 206.6, -178.4], 90, 206], ['the iron deck', [-79, 209.3, -187.1], 90, 206], ['the landing at 232', [-80.6, 232.6, -189.8], 90, 229], ['its open end', [-81, 232.6, -190.5], 180, 229], ['the ledge\'s head', [-123.4, 325.1, -183], 90, 322], ['its open end', [-123.6, 325.1, -189.6], 180, 322]]) { await w.put(at, facing * Math.PI / 180, 900); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(1800); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(1200); const v = await w.is(); w.check(`${what}: whoever runs at the railing stays on this side`, v.y > low && Math.hypot(v.x - at[0], v.z - at[2]) < 9, w.text(v)); } }],
  /* the soup: from her counter up seven storeys in the time it stays hot */
  ['soup', 260, async (w) => {
    if (!(await w.arrives(LONG_LIFE))) return; await w.put([-80.8, 206.6, -175.4], w.NORTH, 1500); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid(); await w.e.walk(-81.2, -177.4, .4, 8, { flat: true });
    const a = await w.until((q) => /soup/i.test(q.use ?? ''), 8); if (!w.check('the soup is to be had', /soup/i.test(a.use ?? ''), w.text(a))) return; await w.key('KeyE'); if ((await goes(w, 'up the iron steps with it', LOW.slice(1))) === false) return; if ((await goes(w, 'and up the seven storeys', [...FIRST, [-81.2, 250, -189]])) === false) return;
    const b = await w.until((q) => /Hand it over/.test(q.use ?? ''), 6); if (!w.check('still hot, he can hand it over', /Hand it over/.test(b.use ?? ''), w.text(b))) return; await w.key('KeyE'); await w.wait(2500); w.check('that is paid', (await paid()) > had, w.text(await w.is()));
  }],
  /* by the baked floors, which the arrow goes by too: from Coffin Row's stop to the gold street's, and down again */
  ['floors', 600, async (w) => { if (!(await w.arrives(LONG_LIFE))) return; await w.wait(1500); await along(w, [['the arrow\'s way up to the gold street\'s stop', await spotOf(w, STOP)], ['and its way down to Coffin Row\'s stop', await spotOf(w, LONG_LIFE)]]); }],
];
