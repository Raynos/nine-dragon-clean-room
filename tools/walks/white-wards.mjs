// White Wards, for somebody of level 14: he comes by the travel stop, has tea, beats both gangs, each for its own contract, and the page is closed and opened again.
// Then the watch that walks its round before the bridge, the finds, the twelve breaths, leaps over the rail at eight bays and in the porch, and on foot over the covered way to Goodnight Bridge and home again.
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
  // (the gangs are back after 75 to 90 s, and with one of them near nothing can be opened: so each find comes right behind the fight before it)
  ['arrive', 150, (w) => w.arrives(`${ID}/travel`)],
  ['tea', 40, (w) => w.counter(at(2, -0.6, 0.45), face(2, 180), 'tea counter')],
  ['gang', 170, gang],
  ['yard', 30, (w) => w.find(at(12, 1.35, -4), face(12, 180), 'bag in the yard')],
  ['door', 30, (w) => w.find(at(13, 1.3, -1.7), face(13, 140), 'box before the white door')],
  ['again', 90, (w) => w.again('in the street')],
  ['other', 170, gang],
  ['pumps', 30, (w) => w.find(at(-9, 0, -4.5), face(-9, 180), 'parcels behind the pumps')],
  ['west', 30, (w) => w.find(at(-12, 1.6, -5.2), face(-12, 150), 'bundle at the west bridge')],
  ['watch', 120, async (w) => {
    const den = `${ID}.bridge`, where = () => w.p.evaluate((id) => window.one.game.fight.dens.of(id).map((m) => ({ kind: m.own?.id ?? m.kind, x: m.pos.x, y: m.pos.y, z: m.pos.z, alive: m.alive })), den);
    await w.put(at(4, -1.4, 3.2), face(4, 90), 1500); const way = []; for (let i = 0; i < 12; i++) { const all = await where(); if (all[0]) way.push(all.map((m) => `${m.x.toFixed(1)} ${m.y.toFixed(1)} ${m.z.toFixed(1)}`).join(' and ')); await w.wait(2000); }
    const zs = way.map((q) => +q.split(' ')[2]); w.say('   their round:', way.join(' | ')); w.check('the two walk their round', way.length > 8 && Math.max(...zs) - Math.min(...zs) > 7, `${way.length} looks, z ${Math.min(...zs)} to ${Math.max(...zs)}`);
    await w.gang(den, at(6, -1.6, 3.4), face(6, 180), { men: 2, pays: false });
  }],
  ['satchel', 30, (w) => w.find([-5.4, 338, -111.6], w.WEST, 'satchel in the porch')],
  ['porch', 60, async (w) => {
    for (const [what, f] of [['west', w.WEST], ['east', w.EAST], ['south', w.SOUTH]]) {
      await w.put([-3.9, 338, -110.6], f, 900); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(140); await w.key('Space', 60); await w.wait(350); await w.key('Space', 60);
      let low = Infinity; const way = []; for (let i = 0; i < 16; i++) { await w.wait(90); const v = await w.is(); low = Math.min(low, v.y); if (i % 2 === 0) way.push(`${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)}`); }
      await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(700); w.check(`two leaps in the porch to the ${what} end on its floor`, low > 337, `lowest ${low.toFixed(1)}: ${way.join(' | ')}`);
    }
  }],
  ['bridge', 110, async (w) => {
    const go = async (what, way) => { for (const z of way) { await w.e.walk(-3.9, z, 0.8, 9, { flat: true }); const v = await w.is(); if (Math.hypot(v.x + 3.9, v.z - z) > 1.5 || Math.abs(v.y - 337.8) > 1) return w.check(what, false, `before z ${z}: ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
    await w.put(at(6, 0, 2.2), face(6, 180), 900); if (await go('on foot through the arch and over the covered way', [-118, -113, -109.5, -106, -100, -94, -86, -78])) { w.say('   it says:', await w.words(300)); await go('and home again', [-86, -94, -100, -106, -109.5, -113, -118]); }
  }],
  // (the parts of a district begin anew when he comes back into it: how long until there is something to press again)
  ['home', 45, async (w) => { const was = await w.is(); await w.put(at(2, -0.6, 0.45), face(2, 180), 200); const v = await w.until((q) => q.use, 30); w.check('back from the next district, the tea counter serves him', !!v.use, w.text(v)); const t = await w.is(); w.say('   hp', was.hp, 'then', t.hp); }],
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
  // (`leaps` looks at his lowest point: whoever falls is fetched back by the game, and then stands there as if nothing had been.
  // Slanting down the street he runs along the rail, four bays lower in the end: that is no fall, the next floor below is 23 m down)
  ['rail', 90, async (w) => { for (const [bay, x, turn] of [[-10, -1.5, 0], [-9, -0.6, 40], [-5, -3, 0], [1, -1.5, 40], [3, -0.6, 40], [5, -2.4, -40], [9, -1.5, 40], [13, -0.6, 0]]) await w.leaps(`the rail at bay ${bay}, x ${x}, turned by ${turn}`, at(bay, x, 2.2, 0.6), face(bay, turn), 331.09 + (23 / 24) * (bay + 1) - (turn < 0 ? 6 : 2.2)); }],
];
