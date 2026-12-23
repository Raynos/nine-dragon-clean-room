// Goodnight Bridge, for somebody of level 19: he comes by the travel stop, has tea, buys from the trader, beats all three gangs, fetches the robe out of the net,
// looks into the finds, and closes and opens the page on the street and in the yard.
export const save = 'after-mission-6', as = { level: 19, coins: 900 };
/** the deck, and the net under its edge */ const Y = 337.8, NET = 336.5;
const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));

/** what the page knows of the gang in the yard: ordered, there, dead; and whoever died since, of what and where */
const hears = (w) => w.p.evaluate(() => { window.KILLS = []; window.one.game.fight.on((e) => { if (e.type === 'kill') window.KILLS.push([e.cause, e.foe.name, e.foe.den, +e.foe.pos.x.toFixed(1), +e.foe.pos.y.toFixed(1), +e.foe.pos.z.toFixed(1)]); }); });
const camp = (w) => w.p.evaluate(() => { const d = window.one.game.fight.dens.live.get('goodnight-bridge.crew'); return JSON.stringify({ ordered: d?.den.foes.map((f) => f.own?.name ?? f.kind), there: d?.foes.map((f) => `${f.name} ${f.alive} ${f.pos.x.toFixed(1)} ${f.pos.y.toFixed(2)} ${f.pos.z.toFixed(1)}`), dead: [...(d?.dead ?? [])], kills: window.KILLS }); });
export default [
  ['arrive', 150, (w) => w.arrives('goodnight-bridge/stop')],
  ['tea', 25, (w) => w.counter([-9.6, Y, -56.95], 0, 'tea cart')],
  ['trader', 45, async (w) => {
    await w.put([-37.75, Y, -66.6], w.WEST, 1200); const was = await w.is(), v = await w.until((q) => q.use, 6); if (!w.check('the trader serves him', !!v.use, w.text(v))) return; await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words());
    await w.key('ArrowDown'); await w.key('Enter'); await w.wait(1200); await w.key('Enter'); await w.wait(3000); const is = await w.is(); w.check('he has bought something, and paid for it', is.coins < was.coins, `${was.coins}, now ${is.coins}`); await w.key('Escape'); await w.wait(600);
  }],
  ['blades', 130, (w) => w.gang('goodnight-bridge.blades', [12, Y, -61], w.EAST, { men: 3 })],
  // no fight: the robe the wind has taken, out of the net under the hall's window and up to whoever hangs up the clothes (here he is put at both)
  ['robe', 60, async (w) => {
    await w.put([-0.4, NET, -49.7], w.WEST, 1500); let v = await w.until((q) => q.use, 8); if (!w.check('he can take the robe', v.use === 'Take the robe', `${w.text(v)}; ${await tasks(w)}`)) return; const was = v.coins; await w.key('KeyE'); await w.wait(1200);
    await w.put([-30.4, Y, -60.4], w.WEST, 1500); v = await w.until((q) => q.use === 'Hand it over', 8); if (!w.check('he can hand it over', v.use === 'Hand it over', `${w.text(v)}; ${await tasks(w)}`)) return; await w.key('KeyE'); v = await w.until((q) => q.coins > was, 6); w.check('the robe is paid', v.coins > was, `${was} to ${v.coins}`);
  }],
  ['guards', 150, async (w) => {
    await well(w); await w.put([-96, Y, -61], w.EAST, 1500); const at = () => w.p.evaluate(() => (window.one.game.fight.dens.of('goodnight-bridge.guards') ?? []).filter((m) => m.alive).map((m) => +m.pos.x.toFixed(1))), a = await at(); await w.wait(6000); const b = await at(); w.check('they walk their street', a.length === 2 && b.length === 2 && Math.abs(a[0] - b[0]) > 2, `${a.join(', ')} then ${b.join(', ')}`);
    await w.gang('goodnight-bridge.guards', [-60.5, Y, -60.4], w.WEST, { men: 2, pays: false });
  }],
  ['crew', 170, async (w) => { await well(w); await hears(w); await w.put([-70, Y, -60.4], w.WEST, 2500); w.say('   from afar:', await camp(w)); await w.e.walk(-86, -60, 0.6, 20, { flat: true }); w.say('   near:', await camp(w)); await w.gang('goodnight-bridge.crew', [-86, Y, -60], w.NORTH, { men: 3 }); }],
  ['yard', 90, (w) => w.again('in the yard')],
  ['finds', 90, async (w) => { for (const [x, y, z, what] of [[4.5, NET, -49.7, 'satchel in the south net'], [-24, NET, -72.3, 'bundle in the north net'], [20, Y, -70, 'case on the north walk'], [-56, NET, -49.7, 'valise under the house'], [-82.4, NET, -72.2, 'bag in the net of the yard'], [-93.4, Y, -59, 'parcels at the far gate']]) await w.find([x + (y === Y && x > 0 ? -1 : y === NET ? 1 : 0), y, z], y === Y && x > 0 ? w.EAST : y === NET ? w.WEST : 0, what); }],
  ['steps', 60, async (w) => { await w.put([-39, Y, -55], 0, 900); const r = await w.e.walk(-39, -48.7, 0.5, 9, { flat: true }); let v = await w.is(); w.check('down the steps into the net', r.d < 1.1 && Math.abs(v.y - 336.35) < 0.4, w.text(v)); await w.e.walk(-39, -54, 0.6, 9, { flat: true }); v = await w.is(); w.check('and up again', Math.abs(v.y - 337.75) < 0.3, w.text(v)); }],
  ['street', 90, async (w) => { await w.put([-46, Y, -61], w.EAST, 900); await w.again('on the street'); }],
];
