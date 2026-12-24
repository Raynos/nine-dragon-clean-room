// The heads of the districts, as somebody finds them who has never heard of them: he comes by the travel stop, the head stands on the maps, the district's last
// contract is about him, and whoever goes to where its mark is, and then to where it is next, comes to him with his own feet and never to a railing.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
// (where there is no board the last contract comes after two others: here it comes at once)
export const sets = [['src/zone/wardens.ts', 'export const ENOUGH = 2;', 'export const ENOUGH = 0;']];
const is = (w, id) => w.p.evaluate((who) => { const o = window.one, h = o.game.hero.pos, t = (o.mmo.tasks ?? []).find((q) => q.id.endsWith('.warden')), m = o.mmo.pins.find((q) => q.id === who); return { me: { x: h.x, y: h.y, z: h.z }, fights: !!o.game.fight.fighting, tasks: (o.mmo.tasks ?? []).map((q) => q.name).join(' | '), name: t?.name, to: t?.at && { x: t.at.x, y: t.at.y, z: t.at.z }, pin: m && { kind: m.kind, name: m.name, level: m.level, pale: !!m.pale, done: !!m.done, at: { x: m.at.x, y: m.at.y, z: m.at.z } } }; }, id);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), at = (p) => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
/** he goes where the mark is until he stands before him; whoever falls upon him on the way is beaten first */
export const follows = async (w, id, name) => {
  let q = await is(w, id), legs = 0, stuck = 0; if (!w.check(`${name} stands on the maps`, q.pin?.kind === 'boss' && q.pin.name === name, JSON.stringify(q.pin))) return; if (!w.check('the contract about him is on, and has a mark', !!q.to, q.tasks)) return;
  const began = q.me.y; let low = began;
  while (gap(q.me, q.pin.at) > 3 && legs++ < 40 && stuck < 3 && q.to) {
    if (q.fights) { await w.e.fight(60); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); q = await is(w, id); continue; }
    const from = q.me, to = q.to; /* (the mark is on another floor right over him or under him: he stands in a lift, and holds its handle as a player does) */ if (Math.hypot(to.x - from.x, to.z - from.z) < 1.3 && Math.abs(to.y - from.y) > 3) { await w.e.hold('KeyE', true); await w.wait(900); await w.e.hold('KeyE', false); await w.wait(3500); } else await w.e.walk(to.x, to.z, 1.1, 14); await w.e.free(); await w.wait(500); q = await is(w, id); low = Math.min(low, q.me.y); stuck = gap(from, q.me) < 0.7 ? stuck + 1 : 0; w.say(`   ${legs}. from ${at(from)} to ${at(to)}: is ${at(q.me)}`);
  }
  const v = await w.until((s) => new RegExp(name).test(s.use ?? ''), 8); w.check(`the mark has led him to ${name}`, new RegExp(name).test(v.use ?? '') || gap(q.me, q.pin.at) < 3.2, `${gap(q.me, q.pin.at).toFixed(1)} m; ${w.text(v)}`);
};
/** he takes the contract about him where work hangs */
export const takes = async (w, mark, id, name) => {
  const m = await w.p.evaluate((k) => { const { at, facing } = window.one.game.marks[k]; return { at: [at.x, at.y, at.z], facing }; }, mark); await w.put(m.at, m.facing, 1500); const v = await w.until((s) => s.use === 'Look for work', 8); if (!w.check('the board has work', v.use === 'Look for work', w.text(v))) return false;
  const { pin } = await is(w, id); await w.key('KeyE'); await w.wait(900); const took = await w.press(`The warden: ${name}, level ${pin?.level}`); await w.wait(900); const { name: on, tasks } = await is(w, id); return w.check(`he takes the contract about ${name}`, took && !!on?.includes(name), tasks);
};
export default [
  ['yiu', 420, async (w) => {
    if (!await w.arrives('the-well/stop')) return; await w.wait(1200); const q = await is(w, 'yiu'); w.check('she stands on the maps as soon as he is in the district', q.pin?.kind === 'boss', JSON.stringify(q.pin)); w.say('   tasks:', q.tasks);
    await w.gang('the-well.toll', [-33.2, 211.05, 17.4], -2.77, { men: 3 });
    if (await takes(w, 'the-well/contract', 'yiu', 'Mrs Yiu')) await follows(w, 'yiu', 'Mrs Yiu');
  }],
  ['luk', 300, async (w) => { if (!await w.arrives('west-market/stop')) return; await w.wait(1500); await follows(w, 'luk', 'Luk'); }],
  ['tsang', 300, async (w) => { if (!await w.arrives('station-road/travel')) return; await w.wait(1500); await follows(w, 'tsang', 'Tsang'); }],
];
