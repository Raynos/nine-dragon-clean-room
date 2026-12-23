// Engine Row, for somebody of level 19: he comes by the travel stop, has tea, trades with the smith in the yard, carries a pin up to engine five's deck by the
// lift that the wheel pulls, and beats the men at the gate, the students past the last wheel and the company's fitter, who walks up and down. He opens what lies
// hidden, the page is closed and opened again, and he leaps at the rails.
export const save = 'after-mission-6', as = { level: 19, coins: 900 }, brings = ['src/zone/parts/jobs.ts'];
/** the boards; engine five's deck */ const Y = 450.12, D = 'engine-row', DECK = 463.6;

const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));
/** he takes that contract, as at the board */
const takes = (w, id) => w.p.evaluate(async ([at, d, id]) => { const { default: jobs } = await import(at); window.one.visit.file.hero.get(jobs).on = { [d]: { id, have: 0 } }; }, [w.brings[brings[0]], D, `${D}.${id}`]);
const lift = (w) => w.p.evaluate(() => window.one.game.rides.rides.find((r) => r.spec.id === 'engine lift')?.at ?? null);

/** every 5 s of a fight: where he is, and each man's place, health, state and how far he is. A man who stands far off and unhurt shows here */
const watch = (w, den) => w.p.evaluate((id) => {
  const rows = window.__fight = [], f = (n) => +n.toFixed(1), from = performance.now(); clearInterval(window.__watch);
  window.__watch = setInterval(() => { const { fight, hero: { pos: h } } = window.one.game; if (rows.length < 40) rows.push([Math.round((performance.now() - from) / 1000), [h.x, h.y, h.z].map(f), ...fight.dens.of(id).filter((m) => m.alive).map((m) => ({ kind: m.own?.name ?? m.kind, at: [m.pos.x, m.pos.y, m.pos.z].map(f), hp: Math.round(m.hp), st: m.st, awake: m.awake, d: f(Math.hypot(m.pos.x - h.x, m.pos.z - h.z)) }))]); }, 5000);
}, den);
const seen = async (w) => { for (const r of await w.p.evaluate(() => { clearInterval(window.__watch); return window.__fight; })) w.say('   ', JSON.stringify(r)); };

export default [
  ['arrive', 170, (w) => w.arrives(`${D}/stop`)],
  ['tea', 25, (w) => w.counter([-225.5, Y, -154.2], w.EAST, 'tea counter')],
  ['smith', 40, async (w) => {
    await w.put([-237.85, Y, -118.39], w.NORTH, 1000); let v = await w.until((q) => q.use, 6); if (!w.check('the smith trades', v.use === 'Trade', w.text(v))) return; const was = v.coins; await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words());
    await w.press('Buy'); await w.wait(900); await w.key('Escape'); await w.wait(600); v = await w.is(); w.say('   his coins:', was, v.coins);
  }],
  ['pin', 110, async (w) => {
    await takes(w, 'pin'); await w.put([-234.4, Y, -117.9], w.NORTH, 1500); let v = await w.until((q) => q.use === 'Take the pin', 6); if (!w.check('he can take the pin', v.use === 'Take the pin', `${w.text(v)}; ${await tasks(w)}`)) return; const was = v.coins; await w.key('KeyE'); await w.wait(700); w.say('  ', await tasks(w));
    // round the sails to the foot of the lift, and on to its board when it is down
    await w.e.walk(-238.1, -117.4, .7, 6); await w.e.walk(-238, -112.2, .7, 6); for (let i = 0; i < 200 && (await lift(w)) !== 0; i++) await w.wait(120); await w.e.walk(-235.72, -111.79, .35, 5);
    v = await w.until((q) => q.y > DECK - .3, 25); if (!w.check('the wheel pulls him up to the deck', v.y > DECK - .3, `${w.text(v)}; ${await tasks(w)}`)) return; await w.wait(500); await w.e.walk(-230.6, -112.1, .6, 6);
    v = await w.until((q) => q.use, 5); w.check('he can hand it over', v.use === 'Hand over the pin', `${w.text(v)}; ${await tasks(w)}`); await w.key('KeyE'); v = await w.until((q) => q.coins > was, 6); w.check('the pin is paid', v.coins > was, `${was} to ${v.coins}`);
  }],
  ['gate', 110, async (w) => { await well(w); await takes(w, 'gate-list'); await watch(w, `${D}.gate`); await w.gang(`${D}.gate`, [-238.6, Y, -109.4], w.SOUTH, { men: 3 }); await seen(w); }],
  ['patrol', 150, async (w) => {
    await well(w); await takes(w, 'pins-stay'); await w.put([-226.4, Y, -165.6], w.NORTH, 1500); const where = () => w.p.evaluate((den) => window.one.game.fight.dens.of(den).filter((m) => m.alive).map((m) => m.pos.z), `${D}.pins`); const a = await where(); await w.wait(6000); const b = await where();
    w.check('the fitter walks his round', a.length === 2 && b.length === 2 && Math.abs(a[0] - b[0]) > 2, `${JSON.stringify(a)} ${JSON.stringify(b)}`); await w.gang(`${D}.pins`, [-226.7, Y, -169.6], w.NORTH, { men: 2, most: 100 });
  }],
  ['students', 130, async (w) => { await well(w); await takes(w, 'no-wind'); await w.gang(`${D}.yard`, [-233.6, Y, -212.4], w.NORTH, { men: 3 }); }],
  ['finds', 60, async (w) => { await well(w); await w.find([-238.1, Y, -161.9], -2.4, 'case behind the meter house'); await w.find([-240, Y, -225], -2.4, 'bundle where the rock ends'); await w.find([-240.1, Y, -114.4], w.WEST, 'bundle by the sails'); }],
  ['again', 110, async (w) => { await w.put([-225.6, Y, -146], w.SOUTH, 1500); await w.again('on the boards'); }],
  ['leaps', 60, async (w) => {
    for (const [what, at, facing] of [['the rail', [-225, Y, -145], w.EAST], ['the rail by the tea', [-225.2, Y, -158], w.EAST], ['the bars before the gangway', [-225.4, Y, -125.5], w.EAST], ["the yard's parapet", [-239.6, Y, -117.6], w.WEST],
      ["the north's rail", [-226.6, Y, -176], w.EAST], ["the gate at the stair's head", [-227, Y, -185.4], w.EAST], ['the end of the rock', [-234.6, Y, -223.4], 1.9], ['the hut', [-232, Y, -215.4], w.EAST], ["the north's parapet", [-239.8, Y, -196], w.WEST]]) await w.leaps(what, at, facing, 449.4);
  }],
];
