// Red Door after mission 6, the theatre down: he comes by the travel stop, goes over the heap and down again, along the rail and through the passage into the
// kitchens' lane, beats the patrol, the thieves and the gang on the stair tower, whose contract is paid. On the heap's top the page is closed and opened again.
export const save = 'after-mission-6', as = { level: 7, coins: 200 };

/** the terrace's own frame: s along the theatre's wall to the south, q out from it to the rail; and the lane's, s along it */
const Y = 192.05, W = (s, q, y = Y) => [160.05 + 0.6795 * s - 0.7337 * q, y, 35.56 + 0.7337 * s + 0.6795 * q], L = (s, q) => [168.66 - 0.5123 * s + 0.8588 * q, Y, 20.71 - 0.8588 * s - 0.5123 * q];
const OUT = Math.atan2(-0.7337, 0.6795), IN = OUT + Math.PI, NORTH = Math.atan2(-0.6795, -0.7337), DEEP = Math.atan2(-0.5123, -0.8588);
/** he goes there by the keys, and must have come */
const goes = async (w, what, [x, , z], near = 0.9, secs = 12) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off, y ${r.y?.toFixed(1)}, ${r.took.toFixed(1)} s`); };

/** he opens the counter's window, buys one thing, and has fewer coins */
const buys = async (w, at, facing, what, name) => {
  await w.put(at, facing, 1000); const v = await w.until((q) => q.use, 5); if (!w.check(`there is something to do at the ${what}`, !!v.use, w.text(v))) return;
  await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words()); /* (the tailor's window shuts by itself, for he looks at himself: there Escape would open the menu) */
  if (name) { await w.key('ArrowDown'); await w.key('Enter'); await w.wait(1200); await w.key('Enter'); await w.wait(5000); const is = await w.is(); w.check(`he buys the ${name}`, is.coins < v.coins, `${v.coins} to ${is.coins} coins`); return; }
  const there = await w.press('Buy for'), is = await w.until((q) => q.coins < v.coins, 5); w.check(`he buys something at the ${what}`, is.coins < v.coins, `${v.coins} to ${is.coins} coins, the button ${there ? 'was' : 'was not'} there`); await w.key('Escape'); await w.wait(600);
};
/** on the roof of the house beside the theatre, 31 m up: x along it to the north, z to the lane */
const R = (x, z, up = 0.1) => [157.445 - 0.5122 * x + 0.8589 * z, 223 + up, 15.577 - 0.8589 * x - 0.5122 * z];

export default [
  ['arrive', 150, (w) => w.arrives('red-door/stop')],
  ['cart', 40, (w) => buys(w, W(28.5, 8.35), OUT, 'noodle cart')],
  ['tailor', 40, (w) => buys(w, W(33.7, 7.55), IN, 'tailor', 'Slate coat')],
  ['heap', 90, async (w) => {
    await goes(w, 'along the rail', W(27, 9.2)); await goes(w, 'to its foot', W(24.5, 9.2)); await goes(w, 'up the heap', W(24.5, -4), 1, 16); await goes(w, 'on to its top', W(14, -9.3), 1, 12);
    const v = await w.is(); w.check('he stands on its top', v.y > 199, w.text(v));
  }],
  ['top', 90, async (w) => { await w.put(W(14, -9.51, 202.1), OUT, 1200); await w.again('on the heap'); }],
  ['down', 60, async (w) => { await w.put(W(14, -9.51, 202.1), OUT, 800); await goes(w, 'over the gorge side', W(24.5, -4), 1, 12); await goes(w, 'down again', W(24.5, 9.2), 1, 14); const v = await w.is(); w.check('he is on the terrace', Math.abs(v.y - 192) < 1, w.text(v)); }],
  ['rail', 90, async (w) => {
    await w.put(W(27, 9.2), OUT); for (const [what, s, q] of [['past the heap, 1', 25, 9.2], ['past the heap, 2', 19, 9.3], ['past the heap, 3', 11, 7.1], ['past the heap, 4', 3, 5.4], ['to the north end', -6.2, 4.29], ['into the passage', -6.4, -3], ['through it', -4, -13], ['to the lane', -3.6, -17.5]]) if (!(await goes(w, what, W(s, q)))) break;
  }],
  ['patrol', 110, (w) => w.gang('red-door.patrol', L(-2, 1.7), DEEP, { men: 3, pays: false })],
  // (each find right after the gang beside it: while anybody fights him, nothing opens)
  ['thieves', 110, async (w) => { await w.gang('red-door.lane', L(16.5, 1.7), DEEP, { men: 3, pays: false }); await w.find(L(28.2, 1.6), DEEP, 'bag in the lane'); }],
  // the lookout first, then along behind the small house, a good metre wide, to the others
  ['tower', 150, async (w) => {
    await w.put(W(-18.2, -.4), IN, 800); await w.until((q) => q.men > 0, 6); w.say('   the lookout', JSON.stringify((({ won, secs, blows }) => ({ won, secs, blows }))(await w.e.fight(40))));
    await goes(w, 'behind the small house', W(-19.7, 1), 0.6); await goes(w, 'to its far side', W(-19.6, 7), 0.8); await w.gang('red-door.tower', W(-19.6, 7.6), OUT); await w.put(W(-27.4, 9.9), OUT, 1500); w.say('   by the chest:', JSON.stringify(await w.p.evaluate(() => { const o = window.one, f = o.game.fight; return { fighting: f.fighting, men: f.foes.filter((x) => x.alive).map((x) => [x.kind.id, x.st, x.awake, +x.pos.x.toFixed(1), +x.pos.y.toFixed(1), +x.pos.z.toFixed(1)]), finds: o.visit.won.finds.filter((x) => x.includes('terrace')) }; }))); await w.find(W(-27.4, 9.9), OUT, 'chest on the tower');
  }],
  // up the stair beside the theatre to the homes on the roof, across their yard and up the iron stair, two finds, and down again
  ['roof', 130, async (w) => {
    await w.put(R(-11.08, -3, -30.9), DEEP, 1000); let v = await w.until((q) => /Roof homes/.test(q.use ?? ''), 5); if (!w.check('there is a stair to the roof homes', /Roof homes/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); v = await w.until((q) => q.y > 222, 8); if (!w.check('he comes out on the roof', v.y > 222, w.text(v))) return; await w.wait(900);
    await goes(w, 'past the coal shed', R(10.5, 2.2)); await goes(w, 'into the yard', R(1.2, 0.4)); await goes(w, 'before the iron stair', R(1.4, -2.7), 0.4); await goes(w, 'at its foot', R(0.4, -2.78), 0.3); await goes(w, 'up to the gallery', R(-4.4, -2.78), 0.6); v = await w.is(); w.check('he stands before the third home', v.y > 225.6, w.text(v));
    await w.find(R(-6.7, -5.7, 5.9), DEEP, 'chest on the third home'); await w.find(R(12.15, 6.2, 2.6), IN, 'bag on the shed'); await w.put(R(12, 2.25), DEEP, 1000); await w.again('up on the roof'); await goes(w, 'back to the stair', R(15.7, 3.5), 0.8);
    v = await w.until((q) => /terrace/.test(q.use ?? ''), 5); w.check('there is the stair down', /terrace/.test(v.use ?? ''), w.text(v)); await w.key('KeyE'); v = await w.until((q) => q.y < 193, 8); w.check('he is on the terrace again', v.y < 193, w.text(v));
  }],
  // (no Escape here: while he looks out it opens the menu, and the page stands)
  ['view', 40, async (w) => { await w.put(W(24.1, 10.9), OUT, 1000); const v = await w.until((q) => /Look out/.test(q.use ?? ''), 5); if (!w.check('he can look out', /Look out/.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.wait(1500); const back = await w.until((q) => /Look out/.test(q.use ?? ''), 20); w.check('and has his hands again', /Look out/.test(back.use ?? ''), w.text(back)); }],
  ['finds', 60, async (w) => { await w.find(W(39.6, 6), IN, 'suitcase by the south steps'); }],
  ['street', 90, async (w) => { await w.put(W(-6.6, 4.1), NORTH, 1000); await w.again('at the north end'); }],
];
