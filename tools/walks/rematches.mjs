// The ring in Dragon Gate Square: whoever lost to him in the main story comes for another go. Each of them is asked by key, wins once against somebody who only stands there, and is then
// beaten by keys, by what is drawn alone; he is given a hand up, and he is gone when one comes back later. By script: the save (made: mission 16 is over), whose turn it is, and where he stands.
import { HANDS, eyes } from '../zone/by-keys.mjs';
export const save = '../chain/made/m16', as = { level: 17, coins: 600 }, sets = [['src/zone/open/rematches.ts', 'const SHUT: boolean = true', 'const SHUT: boolean = false']];
const RING = [-1.6, 94.6], IN = [-1.6, 250.05, 89.6], AWAY = [-34, 250.05, 152], ALL = ['again-rail-king', 'again-madam-rain', 'again-foreman-wu'];
const foe = (w, name) => w.p.evaluate((n) => { const { fight, hero } = window.one.game, f = fight.foes.find((x) => x.name === n); return f ? { awake: f.awake, hp: Math.round((100 * f.hp) / f.maxHp), yielded: f.yielded, d: +Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z).toFixed(1), at: [f.pos.x, f.pos.y, f.pos.z].map((v) => +v.toFixed(1)), level: f.level } : null; }, name);
const me = (w) => w.p.evaluate(() => { const { fight, hero } = window.one.game, f = fight.fighter; return { down: f.down || !f.alive, hp: Math.round((100 * f.hp) / f.maxHp), at: [hero.pos.x, hero.pos.y, hero.pos.z].map((v) => +v.toFixed(1)) }; });
const beaten = (w, id) => w.p.evaluate((i) => window.one.visit.file.mine.live.get('bosses')?.beaten[i] ?? null, id);
const waits = async (w, secs, ask) => { for (const end = Date.now() + secs * 1000; Date.now() < end;) { const v = await ask(); if (v) return v; await w.wait(250); } return null; };
/** he goes up to him by keys and asks */
const asks = async (w, e, name) => { await e.walk(RING[0], RING[1] - 1.9, 0.7, 15); const v = await w.until((q) => q.use?.includes(name), 10); if (!w.check(`${name} can be asked`, !!v.use?.includes(name), w.text(v))) return false; await w.key('KeyE'); return !!w.check('and it is about it at once', await waits(w, 6, async () => (await foe(w, name))?.awake), JSON.stringify(await foe(w, name))); };
const against = (id, name, why) => [id, 900, async (w) => {
  const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.fair);
  // whose turn it is: all the others have just been beaten. He comes only while nobody is near
  await w.put(AWAY, 0, 1500); await w.p.evaluate(([me, all]) => { const { beaten } = window.one.visit.file.mine.live.get('bosses'), now = window.one.visit.earner.person.played; for (const x of all) if (x !== me) beaten[x] = now; delete beaten[me]; }, [id, ALL]); await w.wait(3000); await w.put(IN, 0, 2500);
  if (!w.check(`${name} stands in the ring`, await waits(w, 40, async () => { const f = await foe(w, name); return f && !f.awake ? f : null; }), JSON.stringify(await foe(w, name)))) return; const said = await waits(w, 6, async () => (await w.words(4000)).includes(why)); w.check('one reads why', !!said, why);
  // lost
  await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = Math.round(f.maxHp * 0.5); }); if (!(await asks(w, e, name))) return; const since = Date.now(), lost = await waits(w, 120, async () => (await me(w)).down || ((await foe(w, name)) && !(await foe(w, name)).awake)); w.check('whoever only stands there loses', !!lost, `after ${((Date.now() - since) / 1000).toFixed(0)} s, ${JSON.stringify(await me(w))} ${JSON.stringify(await foe(w, name))}`);
  const up = await waits(w, 25, async () => { const m = await me(w), f = await foe(w, name); return !m.down && m.hp > 0 && f && !f.awake && f.hp === 100 ? m : null; }); w.check('he is up again before the ring, and the other stands there whole', !!up && Math.hypot(up.at[0] - IN[0], up.at[2] - IN[2]) < 4, `${JSON.stringify(up ?? (await me(w)))} ${JSON.stringify(await foe(w, name))}`); w.check('nothing is written for it', (await beaten(w, id)) === null);
  // won
  let won = false; const was = await w.is(); for (let i = 1; i <= 4 && !won; i++) { if (!(await asks(w, e, name))) return; const r = await e.fight(150); await w.wait(1200); won = (await beaten(w, id)) !== null; w.say(`   try ${i}: ${won ? 'won' : r.down ? 'down' : 'neither'} in ${r.secs} s, lowest ${r.low} of ${r.max}, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed ${JSON.stringify(r.by)}; he has ${(await foe(w, name))?.hp} %`); if (!won) await waits(w, 25, async () => { const m = await me(w), f = await foe(w, name); return !m.down && f && !f.awake; }); }
  if (!w.check(`${name} is beaten`, won, JSON.stringify(await foe(w, name)))) return; const f = await foe(w, name); w.check('he kneels there, and is not dead', !!f?.yielded, JSON.stringify(f)); const now = await w.is(); w.check('it pays', now.coins > was.coins && (now.xp > was.xp || now.level > was.level), `${was.level} ${was.xp} ${was.coins}, now ${now.level} ${now.xp} ${now.coins}`);
  if (f) { await e.walk(f.at[0], f.at[2], 1.6, 10); const v = await w.until((q) => q.use === 'Give a hand up', 8); if (w.check('he can give him a hand', v.use === 'Give a hand up', w.text(v))) { await w.key('KeyE'); await w.wait(1800); const n = await w.is(); w.check('and that is it', n.use !== 'Give a hand up' && !n.use?.includes(name), w.text(n)); } }
  await w.put(AWAY, 0, 4000); await w.put(IN, 0, 3000); w.check('he does not stand there again right away', !(await foe(w, name)), JSON.stringify(await foe(w, name)));
}];
export default [
  ['arrives', 200, async (w) => { await w.arrives('dragon-gate/stop'); }],
  against(ALL[0], 'The Rail King', 'His leg has healed. He has eleven minutes.'),
  against(ALL[1], 'Madam Rain', 'She has never heard him fight in the dry.'),
  against(ALL[2], 'Foreman Wu', 'The square\'s fuse box wants looking at.'),
];
