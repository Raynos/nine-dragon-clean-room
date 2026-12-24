// One evening through the four quarters behind Riverside, by fingers on an upright phone: from the boats to the lantern makers, on to the shadow players, under the arch into the carousel yard, once round on the carousel,
// and out by the other arch, back to the boats. No dead end, and never the same way twice. (By keys: floating-market, lantern-yard, shadow-yard, carousel-yard.)
export const touch = true, save = 'after-mission-2', as = { level: 7, coins: 40 }, size = { width: 390, height: 844 }, opens = ['shadow-yard', 'carousel-yard'];
/** the two quarters are shut still: the ways through their fences, and what the city had painted on their earth */
export const sets = [
  ['src/districts/lantern-yard/where.ts', '[[9, -55.1], [9, -46.6]], [[11.2, -72.4], [9.1, -63]]', '[[9, -55.1], [9, -53]], [[9, -49], [9, -46.6]], [[11.2, -72.4], [10.6, -69.7]], [[9.8, -66.1], [9.1, -63]]'],
  ['src/districts/shadow-yard/where.ts', '[[20.5, -63.2], [24.4, -63.8]]', '[[20.5, -63.2], [21, -63.3]], [[23.9, -63.7], [24.4, -63.8]]'],
  ['src/districts/shadow-yard/card.ts', '  joins: [', '  unpainted: [box(3.4, 39.2, Y - .13, Y + 3.9, -96, -62.8)],\n  joins: ['],
  ['src/districts/carousel-yard/card.ts', '  joins: [', '  unpainted: [box(9, 55.2, Y - .13, Y + 3.9, -62.8, -40.2)],\n  joins: ['],
];
const STICK = [86, 640], Y = 64.03, C = { x: 30.4, z: -52.6 };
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
const stands = (w) => w.p.evaluate(() => { const r = window.one.game.rides.rides.find((q) => q.spec.id === 'carousel-yard'); return r ? { at: r.at, on: r.aboard } : null; });
export default [
  ['there', 240, async (w) => {
    if (!(await w.arrives('floating-market/stop'))) return;
    await way(w, 'from the travel stop along the quay', [[-28, -76.4, 1], [-20, -78.2], [-10, -78.4], [-2.8, -78.2]]); await way(w, 'in to the lantern makers', [[-2.8, -74], [-2.8, -67.4]]);
    await way(w, 'and on to the shadow players', [[4.4, -66], [7.4, -67.6], [10.2, -67.9], [12.6, -68]]); await way(w, 'under the arch into the carousel yard', [[20, -69], [22.4, -65.4], [22.4, -62.4], [22.4, -58]]);
  }],
  ['ride', 240, async (w) => {
    await goes(w, 24.6, -55.4, .5); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6), at = await word(w, 'Look for work'); if (!w.check('the screen offers work', !!at, w.text(v))) return; await w.tap(...at, 80); await w.wait(1200); w.check('he takes "Once round"', await w.press('Once round'), (await w.words(900)).slice(0, 200)); await w.wait(900);
    await way(w, 'round to the front of the carousel', [[23.4, -47.6, 1], [C.x, C.z + 7]]); let s = null; for (let i = 0; i < 160; i++) { s = await stands(w); if (s?.at === 0) break; await w.wait(500); } w.check('the carousel stands and waits for the bell', s?.at === 0, JSON.stringify(s));
    await goes(w, C.x, C.z + 2.75, .35, 8); let n = await w.until((q) => /get on/i.test(q.use ?? ''), 4); const on = await word(w, 'Get on'); s = await stands(w); w.check('he stands on the deck, and the screen says "Get on"', s?.on !== null && n.y > Y + .15 && !!on, `${JSON.stringify(s)} ${w.text(n)}`); if (!on) return; const had = n.coins; await w.tap(...on, 80);
    let far = 0; for (let i = 0; i < 100; i++) { await w.wait(500); n = await w.is(); far = Math.max(far, Math.hypot(n.x - C.x, n.z - C.z - 2.75)); if ((n.coins ?? 0) > had) break; } w.check('it carries him right round, his thumbs off the glass', far > 5, `${far.toFixed(1)} m off at most`); w.check('and that is paid', (n.coins ?? 0) > had, w.text(n));
  }],
  ['back', 200, async (w) => {
    await w.put([C.x, Y, C.z + 7], -Math.PI / 2, 1200); await way(w, 'out by the other arch', [[23.6, -47, 1], [18, -51.2, 1], [10.6, -51], [7.4, -51]]); await way(w, 'through the lantern makers\' yard', [[4.6, -56, 1], [4.6, -60, 1], [4.4, -65, 1], [-1.6, -66.8, 1], [-2.8, -74]]); await way(w, 'and he is back at the boats', [[-2.8, -78.2]]);
  }],
];
