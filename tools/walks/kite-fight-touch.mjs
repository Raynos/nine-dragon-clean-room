// The kite fight at the kite makers' on a phone that lies, by fingers alone: he takes a line, steers, pulls with a finger that stays down, and gets out of it by its Leave button; then the stick is his again.
export const touch = true, save = 'after-mission-6', as = { level: 17, coins: 100 }, size = { width: 844, height: 390 };
const sees = (w, words) => w.p.evaluate((words) => { const is = new RegExp(words, 'i'); for (const e of document.querySelectorAll('button, .hint-box, [role=button], #use')) { const r = e.getBoundingClientRect(); if (!r.width || !is.test(e.textContent.trim())) continue; const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (top && (top === e || e.contains(top))) return { at: [x, y], says: e.textContent.trim().slice(0, 60), wide: Math.round(r.width), high: Math.round(r.height), left: Math.round(r.x), top: Math.round(r.y) }; } return null; }, words);
const string = (w) => w.p.evaluate(() => window.one.playing?.count ?? '');
export default [
  ['line', 200, async (w) => {
    if (!(await w.open())) return; await w.put([181.6, 395.13, -233], w.WEST, 2000); await w.put([180.8, 395.13, -233.8], w.WEST, 1200); await w.until((q) => /line/.test(q.use ?? ''), 25); await w.wait(400); const it = await sees(w, 'line'); if (!w.check('a line can be tapped', !!it, w.text(await w.is()))) return; w.say('   ', JSON.stringify(it)); await w.tap(...it.at, 80); await w.wait(1500);
    w.check('he flies', /Kite 1 of 3/.test(await string(w)), await string(w));
    const over = await w.p.evaluate(() => { const c = document.querySelector('.kite-count'), r = c?.getBoundingClientRect(); return c && r.width ? { says: c.textContent, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), foot: Math.round(r.bottom) } : null; }); w.check('and he reads both strings and the wind', /Your string/.test(over?.says ?? ''), JSON.stringify(over));
  }],
  ['steers', 60, async (w) => {
    const { side } = await w.p.evaluate(() => ({ side: getComputedStyle(document.querySelector('#touch')).pointerEvents })); w.say('    the stick:', side); await w.finger.down(1, 300, 250); await w.finger.move(1, 372, 250); await w.wait(2500); const says = await sees(w, 'Crossed|Steer|line run'); w.say('    it says:', JSON.stringify(says));
    const pull = says ? says.at : [422, 330]; await w.finger.down(2, ...pull); await w.wait(1500); w.say('    held:', await w.p.evaluate(() => String(window.one.game.hand.isHeld('interact')))); w.check('a second finger on the words pulls', await w.p.evaluate(() => window.one.game.hand.isHeld('interact'))); await w.finger.up(2); await w.finger.up(1); await w.wait(300);
  }],
  ['leaves', 60, async (w) => {
    const it = await sees(w, '^Leave$'); if (!w.check('there is a Leave button with nothing over it, as large as a thumb', !!it && it.high >= 48 && it.wide >= 48, JSON.stringify(it))) return; await w.tap(...it.at, 80); await w.wait(900);
    w.check('he is out, and the button is gone', !(await string(w)) && !(await sees(w, '^Leave$')), await string(w)); const a = await w.is(); await w.finger.down(1, 86, 290); await w.finger.move(1, 86, 338); await w.wait(900); await w.finger.up(1); await w.wait(200); const b = await w.is(); w.check('and the stick is his', Math.hypot(a.x - b.x, a.z - b.z) > .5, w.text(b));
  }],
];
