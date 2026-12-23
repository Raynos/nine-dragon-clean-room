// White Wards, for somebody of level 14: he comes by the travel stop, has tea, beats both gangs, each for its own contract, and the page is closed and opened again.
// Then the finds, the twelve breaths, leaps over the rail at eight bays, and the porch at the way to the bridge: he can't get out there while the bridge is shut.
export const save = 'after-mission-6', as = { level: 14, coins: 600 }, opens = ['white-wards'];
const R = Math.PI / 180, ID = 'white-wards';
/** the street climbs round a tower, 24 bays a turn. In a bay: x up the street, z from the fronts to the hollow (src/districts/white-wards/where.ts) */
const at = (bay, x, z, up = 0) => { const a = (bay * 15 + 7.5) * R, r = 20.9 - z; return [Math.cos(a) * r - Math.sin(a) * x, 331.09 + (23 / 24) * (bay + 1) + up, -140 + Math.sin(a) * r + Math.cos(a) * x]; };
const face = (bay, turn) => (270 - bay * 15 - 7.5 + turn) * R;
/** whichever contract is on the screen: its men, beaten and paid */
const gang = async (w) => {
  const below = /Somebody wants the copper/.test(await w.words(4000)); w.say('   the contract is', below ? 'the one at the pumps' : 'the one in the yard');
  return below ? w.gang(`${ID}.pumps`, at(-8, -1.4, 2.4), face(-8, -90)) : w.gang(`${ID}.list`, at(10, -1.4, 2.4), face(10, 90));
};

export default [
  ['arrive', 150, (w) => w.arrives(`${ID}/travel`)],
  ['tea', 40, (w) => w.counter(at(2, -0.6, 0.45), face(2, 180), 'tea counter')],
  ['gang', 170, gang],
  ['again', 90, (w) => w.again('in the street')],
  ['other', 170, gang],
  ['yard', 30, (w) => w.find(at(12, 1.35, -4), face(12, 180), 'bag in the yard')],
  ['pumps', 30, (w) => w.find(at(-9, 0, -4.5), face(-9, 180), 'parcels behind the pumps')],
  ['view', 45, async (w) => {
    const was = await w.is(); await w.put(at(6, -1.4, 3.7), face(6, 0), 1000); let v = await w.until((q) => q.use, 4); if (!w.check('the view is offered', !!v.use, w.text(v))) return;
    await w.key('KeyE'); v = await w.until((q) => q.xp > was.xp || q.level > was.level, 25); w.check('the view is his', v.xp > was.xp || v.level > was.level, `xp ${was.xp} to ${v.xp}`);
  }],
  ['breaths', 80, async (w) => {
    const was = await w.is(); await w.put(at(5, -0.95, -2.6), face(5, -90), 1000); let v = await w.until((q) => q.use, 5); if (!w.check('the bag is offered', !!v.use, w.text(v))) return;
    await w.key('KeyE'); let pressed = 0; const ring = () => w.p.evaluate(() => { const el = document.querySelector('.breath-beat i:nth-child(2)'), m = el && /scale\(([\d.]+)/.exec(el.style.transform); return el ? (m ? +m[1] : -1) : null; });
    for (let i = 0; i < 1500; i++) { const k = await ring(); if (k === null && pressed) break; if (k !== null && k > 0 && k <= 0.53) { await w.key('KeyE', 40); pressed++; await w.wait(900); } else await w.wait(34); }
    v = await w.until((q) => q.xp > was.xp || q.level > was.level, 5); w.check('twelve breaths are paid', v.xp > was.xp || v.level > was.level, `${pressed} presses, xp ${was.xp} to ${v.xp}, coins ${was.coins} to ${v.coins}`);
  }],
  // (`leaps` looks at his lowest point: whoever falls is fetched back by the game, and then stands there as if nothing had been)
  ['rail', 90, async (w) => { for (const [bay, x, turn] of [[-10, -1.5, 0], [-9, -0.6, 40], [-5, -3, 0], [1, -1.5, 40], [3, -0.6, 40], [5, -2.4, -40], [9, -1.5, 40], [13, -0.6, 0]]) await w.leaps(`the rail at bay ${bay}, x ${x}, turned by ${turn}`, at(bay, x, 2.2, 0.6), face(bay, turn), 331.09 + (23 / 24) * (bay + 1) - 2.2); }],
  ['porch', 45, async (w) => { for (const [what, f] of [['west side', w.WEST], ['east side', w.EAST], ['way to the bridge', w.SOUTH]]) await w.leaps(`the porch, ${what}`, [-3.9, 338.2, -110.6], f, 335.6); }],
];
