// Mak in the east gate of the New Tower (src/zone/open/mak.ts), by keys, with every mission up to the eighteenth behind him: from Station Road's bridge into the round room, through it, and out
// again; a word with him; a wedge kicked in, and what it shuts; his way out of the fight; a fight lost, and him there again; and up to three goes at him with the slow hand of by-a-slow-hand.mjs, who uses no wedge.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 17, coins: 300 }, opens = ['door-room'], brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
const Y = 250, X = 159.2, Z = 140, LATER = '?city=city&stories=all&from=m19';
const his = (w) => w.p.evaluate(() => { const { fight } = window.one.game, f = fight.foes.find((q) => q.name === 'Mak'), m = f?.mind; return f ? { awake: f.awake, hp: Math.round(100 * f.hp / f.maxHp), part: m.part, state: m.state, door: m.door, held: [...m.held], x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1) } : null; });
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
let open = false; const opened = async (w) => { if (!open) { await w.open(LATER); open = await w.arrives('letter-walk/stop'); if (open) await whole(w, 17); } return open; };
const goes = async (w, what, way) => { for (const [x, z, near = .6] of way) { await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - Y) > .8) return w.check(what, false, `on the way to ${x}, ${z}: ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
const speaks = async (w) => {
  await w.put([X + 5.6, Y + .05, Z], -Math.PI / 2, 2500); await w.until(() => his(w), 20); await w.e.walk(X + 2.2, Z, .5, 8, { flat: true });
  const v = await w.until((q) => q.use?.includes('Mak'), 15); if (!w.check('Mak can be spoken to', !!v.use?.includes('Mak'), w.text(v))) return false; await w.key('KeyE');
  for (let i = 0; i < 40; i++) { await w.wait(700); if ((await his(w))?.awake) return w.check('the fight begins', true, JSON.stringify(await his(w))); if (await w.p.evaluate(() => !!window.one.words?.talking)) await w.key('KeyE', 60); }
  return w.check('the fight begins', false, w.text(await w.is()));
};
export default [
  ['way', 200, async (w) => {
    if (!(await opened(w))) return; await w.put([176, Y + .05, 137], -Math.PI / 2, 3000); const out = [[168, 138.4], [165, Z], [161.6, Z], [159.4, 142.4], [155.6, Z], [152.6, Z]];
    if (await goes(w, 'from the bridge through the gate and the round room into the passage behind it', out)) await goes(w, 'and all the way back', [...out].reverse().concat([[176, 137]]));
  }],
  ['wedge', 200, async (w) => {
    if (!(await opened(w)) || !(await speaks(w))) return; const [sx, sz] = [X, Z - 3.7]; let v = null;
    for (let i = 0; i < 12; i++) { await heals(w); await w.e.walk(sx, sz, .5, 4, { flat: true }); v = await w.until((q) => q.use?.includes('wedge'), 2); if (v.use?.includes('wedge')) break; } if (!w.check('at the north door he can kick a wedge in', !!v.use?.includes('Kick'), w.text(v))) return;
    await w.key('KeyE'); await w.wait(400); const m = await his(w); w.check('three doors are shut by it', m?.held.length === 1 && m.held[0] === 1, JSON.stringify(m)); const by = new Set(); for (let i = 0; i < 90; i++) { await heals(w); await w.wait(250); const q = await his(w); if (q && (q.state === 'in' || q.state === 'draught')) by.add(q.door); }
    w.check('he comes, and by none of those', by.size > 0 && ![3, 4, 5].some((n) => by.has(n)), [...by].join(' '));
    for (let i = 0; i < 6; i++) { await heals(w); await w.e.walk(X + 6.4, Z, .7, 5, { flat: true }); if (Math.hypot((await w.is()).x - X - 6.4, 0) < 1.2) break; } await w.put([X + 14, Y + .05, 137.5], Math.PI / 2, 1000); for (let i = 0; i < 9; i++) { w.say('   gone', i, 's:', JSON.stringify(await his(w)), await w.p.evaluate(() => window.one.game.fight.foes.map((f) => f.name).join(', '))); await w.wait(1000); } const far = await his(w); w.check('whoever goes has left him, and from the bridge he is seen standing there again', !!far && !far.awake && far.hp === 100, JSON.stringify(far));
    await w.put([X + 5.6, Y + .05, Z], -Math.PI / 2, 2500); const after = await his(w); w.check('and back at the door he finds him whole', !!after && !after.awake && after.hp === 100, JSON.stringify(after));
  }],
  // (whoever loses to him gets up at the way in, and finds him whole, his three wedges back in the box and his doors at rest; and may go again at once)
  ['lost', 200, async (w) => {
    if (!(await opened(w)) || !(await speaks(w))) return; let fell = false; for (let i = 0; i < 160 && !fell; i++) { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive && !f.down) f.hp = Math.min(f.hp, 3); }); await w.wait(250); const v = await w.p.evaluate(() => { const f = window.one.game.fight.fighter; return f.down || !f.alive; }); fell = !!v; }
    if (!w.check('he loses to him', fell, JSON.stringify(await his(w)))) return; let up = null; for (let i = 0; i < 50 && !up; i++) { await w.wait(500); const q = await his(w), him = await w.p.evaluate(() => { const f = window.one.game.fight.fighter; return f.alive && !f.down; }); if (q && !q.awake && q.hp === 100 && him) up = q; } const v = await w.is();
    w.check('Mak stands there again, whole, and no door is wedged', !!up && !up.held.length, JSON.stringify(up)); w.check('he got up at the way in', Math.hypot(v.x - X, v.z - Z) < 9 && Math.abs(v.y - Y) < .8, w.text(v)); await whole(w, 17); w.check('and may go again at once', await speaks(w));
  }],
  ['mak', 620, async (w) => { if (!(await opened(w))) return; await whole(w, 17); await bout('Mak', 'mak', 'letter-walk/stop', { place: 'door-room' })(w); }],
];
