// Mission 1, One Hand, on an upright phone from Play to its end: the same hands as in one-hand.mjs, but each press is a finger where a thumb finds it (tests/one/by-fingers.ts).
export const touch = true, size = { width: 390, height: 844 }, brings = ['tests/one/m1-keys.ts'];
const LOOKOUT = [-8.9, 249.05, 76.4], beat = (w) => w.p.evaluate(() => window.one?.visit?.file.mine.live.get('beat')?.at.m1 ?? null);
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).touches(); }, w.brings[brings[0]]); let was = '', t = {}; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  while (Date.now() < end) { await w.wait(500); t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} fingers`); await w.shot?.(`${t.beat}`); } if (t.broke || there()) break; }
  const missed = await w.p.evaluate(() => { window.him.stop(); return JSON.stringify(window.him.missed); }); w.check(`by finger from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}, not to be pressed ${missed}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['the lookout', 150, async (w) => {
    if (!(await w.open('?city=city'))) return; await w.put(LOOKOUT, w.SOUTH + Math.PI, 1500); await w.until((q) => q.use === 'Get in', 30);
    const at = await w.p.evaluate(() => { const c = [...document.querySelectorAll('.hint-box')].find((b) => /Get in/.test(b.textContent))?.getBoundingClientRect(); return c?.width ? { x: c.x + c.width / 2, y: c.y + c.height / 2, tall: innerHeight } : null; });
    if (!w.check('"Get in" stands in the lower half, where a thumb reaches', !!at && at.y > at.tall / 2, JSON.stringify(at))) return; await w.tap(at.x, at.y); await w.until(async () => (await beat(w)) === 'bucket', 20); w.check('he is in the car', (await beat(w)) === 'bucket');
  }],
  plays('the talk', 'three', 90), plays('three', 'gap', 240), plays('gap', 'ten', 90), plays('ten', 'fight', 200), plays('fight', 'wreck', 150), plays('wreck', 'end', 260),
];
