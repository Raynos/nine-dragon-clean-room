// The market's two last ends by fingers on an upright phone: the noodle makers', from the quay between the curtains and past the pots to the carousel; and the sailmakers', from the washers' bank to the winch, where he
// hoists the sail with his thumb, and on to the end. (By keys: noodle-yard, sail-yard.)
export const touch = true, save = 'after-mission-2', as = { level: 7, coins: 40 }, size = { width: 390, height: 844 }, opens = ['noodle-yard', 'sail-yard'];
/** the first is shut still: the ways through its neighbours' fences */
export const sets = [
  ['src/districts/floating-market/make.ts', '[[8, -108.6], [8, -95.8]]', '[[8, -108.6], [8, -103.8]], [[8, -99.6], [8, -95.8]]'],
  ['src/districts/shadow-yard/where.ts', '[[34.6, -91.4], [35.3, -89]], ', ''],
  ['src/districts/shadow-yard/where.ts', '[[38.7, -71.2], [35.4, -66.2]]', '[[38.7, -71.2], [38.2, -70.4]], [[36.4, -67.7], [35.4, -66.2]]'],
  ['src/districts/carousel-yard/where.ts', '[[47.6, -61.6], [54.8, -59.4]]', '[[47.6, -61.6], [50.2, -60.8]], [[53.4, -59.8], [54.8, -59.4]]'],
];
const STICK = [86, 640], Y = 64.03;
/** the box with these words, if nothing lies over it: its middle */
const word = (w, says) => w.p.evaluate((says) => { for (const e of document.querySelectorAll('.hint-box')) { const r = e.getBoundingClientRect(); if (!r.width || !e.textContent.includes(says)) continue; const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (top && (top === e || e.contains(top))) return [x, y]; } return null; }, says);
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the thumb to a place; the lens turns as the other thumb would drag it */
async function goes(w, x, z, near = .6, secs = 16) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false; await heals(w);
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(200); return w.is();
}
async function way(w, what, line) {
  for (const [i, [x, z, near = .6]] of line.entries()) { const v = await goes(w, x, z, near); if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - Y) > .5) return w.check(`${what}: corner ${i + 1} of ${line.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
export default [
  ['noodles', 240, async (w) => {
    if (!(await w.arrives('noodle-yard/stop'))) return; await w.put([5.6, Y, -101.7], Math.PI / 2, 2000); await way(w, 'in from the market\'s quay', [[10.6, -103.2], [18, -106, 1], [26.6, -107.4, 1], [31.8, -102], [41.2, -101.6]]);
    await way(w, 'between the curtains', [[42.4, -105.4, .4], [48.2, -105.4, .4], [54.3, -105.4, .45], [54, -101.8]]); await way(w, 'past the pots and out to the carousel', [[51.6, -101.2], [52.05, -99.6, .4], [52, -96], [51.4, -93.7], [50.6, -91.4], [46.4, -88.8], [44.9, -84.6], [44.9, -78.4], [49.6, -76.4, 1], [52, -70, 1], [51.8, -63.6], [51.8, -58.4]]);
  }],
  ['sails', 240, async (w) => {
    /* (one of the flour thieves may still be after him: then no travel stop takes him) */ await w.put([-34.4, Y, -176.6], Math.PI / 2, 6000); await way(w, 'in from the washers', [[-33, -172.5], [-28.4, -172.4], [-24.6, -174.4], [-20.4, -176.2], [-17.4, -178.4], [-12.4, -180.2], [-9.7, -180.9, .4]]);
    let v = await w.until((q) => /sail/i.test(q.use ?? ''), 5); const at = await word(w, 'Hoist the sail'); if (w.check('the screen says "Hoist the sail"', !!at, w.text(v))) { await w.finger.down(2, ...at); await w.wait(2200); await w.finger.up(2); await w.wait(8000); w.check('it is up, and he may let it down', !!(await word(w, 'Let the sail down')), w.text(await w.is())); }
    await way(w, 'and on to the end', [[-12, -180.4], [-5, -177.4], [1, -176.6], [6.4, -175.4], [12, -176.6], [18, -175, 1], [24.4, -175, 1], [25.4, -168.4], [25.4, -165]]);
  }],
];
