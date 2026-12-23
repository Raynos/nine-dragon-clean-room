// A new version goes out while he plays, and the files of his own are gone: the page saves, opens itself again on the same spot, once, and what was missing is there.
export const save = 'after-mission-6';
const SAYS = 'a newer version is out, and a file of this one is gone';
let it = null, was = null; const said = [];
const missing = (w) => w.p.evaluate(() => [...(window.__city?.dress?.all ?? [])].filter(([, is]) => is === 'broken').map(([id]) => id)).catch(() => []);
export default [
  ['opens', 120, async (w) => { await w.open(); w.p.on('console', (m) => { if (m.text().includes(SAYS)) said.push(m.text()); }); }],
  ['a district does not come', 150, async (w) => {
    it = await w.newer(); await w.arrives('west-market/stop'); await w.until(() => it.gone.size > 0, 30); w.check('files of his version are gone', it.gone.size > 0, `${it.gone.size}`); was = await w.is(); w.say('   he is at', w.text(was));
    const v = await w.until((q) => it.times > 0 && q.ready && q.city && !q.title.length, 110); w.check('the page has opened again by itself', it.times === 1 && v.ready, `${it.times} times. It said: ${said.join(' | ') || 'nothing'}`);
    w.check('he stands where he was', v.ready && Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) < 1.5, w.text(v)); w.check('level, coins and experience are his', v.level === was.level && v.coins === was.coins && v.xp === was.xp, `${was.level} ${was.coins} ${was.xp}, now ${v.level} ${v.coins} ${v.xp}`);
  }],
  ['and it stays open', 60, async (w) => { await w.wait(40_000); const v = await w.is(), no = await missing(w); w.check('it did not open once more', it.times === 1, `${it.times}`); w.check('every district near him came', v.ready && !no.length, no.join(', ') || w.text(v)); }],
];
