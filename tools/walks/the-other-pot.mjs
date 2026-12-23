// The Other Pot, by keys and whole, once with each answer: the boy on the bins, in by the gardeners' door, the blue pot, the cook; then three jars out of twenty
// with Tab and Enter, or the boy sent home and the bell; the bodyguard; the pay, what is left on the range, and out again.
// What came before is marked as done in the page. Which three jars are right is read from the rules.
import { existsSync, readFileSync } from 'node:fs';
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 17 };
const ID = 'the-other-pot', BEFORE = [212.6, 412.05, -119], BOY = [210.95, -117.9], DOOR = [212, -116.7], Y = 412;
/** the kitchen's own metres in the city: x to the right and z to the door for whoever looks at the range */
const at = (x, z) => [212 - x, -111.76 - z], inside = (v) => v.at[2] > -115.2;
const RULES = ['game/story/games.json', 'story/games.json'].find((f) => existsSync(f)), games = RULES ? JSON.parse(readFileSync(RULES, 'utf8')) : {}, round = (games.games ?? games)['three-jars-of-twenty']?.parts[0].rounds[0];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), foe = o.game.fight.foes.find((m) => m.alive && !m.yielded && m.den === id);
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'pot') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, line: o.words.line ?? null, use: o.playing?.use?.()?.word ?? o.playing?.prompt?.text ?? null, foe: foe ? `${foe.hp}/${foe.maxHp}` : null, hp: Math.round(o.game.fight.fighter.hp), xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.length }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
/** (in small steps: one long wait is a burst of pictures, in which a held key counts no time) */
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
/** to the door and in, from anywhere in the garden */
const goesIn = async (w) => { await w.e.walk(...DOOR, 0.45, 25); let v = await until(w, (x) => x.use === 'Go in', 5); if (v.use !== 'Go in') return v; await w.key('KeyE'); v = await until(w, inside, 12); await w.wait(900); return v; };
const goesOut = async (w) => { await w.e.walk(...at(0, 2.05), 0.35, 8); let v = await until(w, (x) => x.use === 'Go out', 5); if (v.use !== 'Go out') return v; await w.key('KeyE'); v = await until(w, (x) => !inside(x), 12); await w.wait(1200); return now(w); };
/** presses one of the things on the shelf as whoever has no mouse does: Tab until it has the frame, then Enter */
const picks = async (w, n) => { for (let i = 0; i < 60; i++) { const on = await w.p.evaluate(() => [...document.querySelectorAll('.side-pick')].indexOf(document.activeElement)); if (on === n) { await w.key('Enter'); await w.wait(500); return true; } await w.key('Tab'); await w.wait(60); } return false; };

let there = false;
const plays = (key, what) => async (w) => {
  if (!there) { if (!(await w.open())) return; there = true; }
  await w.p.evaluate((id) => { const { quests: q, looked } = window.one.visit; looked.save.at = looked.save.at.filter((x) => x !== 'blue-pot'); for (let i = 1; i <= 15; i++) if (!q.done(`m${i}`)) q.save.over.push({ id: `m${i}`, how: 'done' }); for (let i = 1; i <= 15; i++) delete q.save.on[`m${i}`]; q.save.over = q.save.over.filter((x) => x.id !== id); q.save.flags = q.save.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; /* (and he was never beaten: else the second fight counts as won before it begins) */ const { won } = window.one.visit; won.camps = won.camps.filter((x) => x !== 'haus-bodyguard' && x !== id); }, ID);
  await w.put(BEFORE, w.SOUTH, 1500); let v = await until(w, (x) => x.shown.includes('kitchen-boy'), 45); if (!w.check('the boy sits on the bins', v.shown.includes('kitchen-boy'), said(v))) return; const was = v;
  await w.e.walk(...BOY, 0.45, 8); v = await until(w, (x) => x.use === 'Talk', 5); if (!w.check('he can be spoken to', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1500); w.check('he speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'blue', 6); if (!w.check('he sends him in', v.step === 'blue', said(v))) return;
  v = await goesIn(w); if (!w.check('he stands in the kitchen', inside(v) && Math.abs(v.at[1] - Y) < 0.4, said(v))) return; v = await until(w, (x) => x.shown.includes('bik-ha'), 5); w.check('the cook is at her range', v.shown.includes('bik-ha'), said(v));
  const eye = await w.p.evaluate(() => { const { cam, hero } = window.one.game; return { off: Math.abs(Math.atan2(Math.sin(cam.yaw - Math.PI), Math.cos(cam.yaw - Math.PI))), yaw: cam.yaw, facing: hero.facing, riding: cam.riding, round: cam.out?.round ?? null }; }); w.check('and he sees her as he comes in', eye.off < 0.4, JSON.stringify(eye));
  await w.e.walk(...at(1.7, -0.75), 0.4, 8); v = await until(w, (x) => x.use === 'Look at the blue pot', 5); if (!w.check('the blue pot can be looked at', v.use === 'Look at the blue pot', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.talk, 8); if (!w.check('she speaks', v.talk, said(v))) return;
  // (two talks, one after the other, and the second one ends in the question: then nobody has a line)
  for (let i = 0, still = 0; i < 90 && still < 4; i++) { v = await now(w); if (v.step === 'pot' && v.talk && v.line === null) still++; else { still = 0; if (v.talk) await w.key('Enter'); } await w.wait(400); }
  if (!w.check('she asks him', v.step === 'pot' && v.talk, said(v))) return;
  await holds(w, key, 1.6); await w.wait(1200); await listens(w); v = await until(w, (x) => x.step !== 'pot', 8); if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'cook') {
    await w.e.walk(...at(0.1, -1), 0.4, 8); v = await until(w, (x) => x.use === 'Take a pan', 8); if (!w.check('he can take a pan', v.use === 'Take a pan', said(v))) return;
    await w.key('KeyE'); await w.wait(1500); const n = await w.p.evaluate(() => document.querySelectorAll('.side-pick:not([hidden])').length); if (!w.check('twenty jars and the pot can be chosen', n === 21 && !!round, `${n}, the rules ${round ? 'read' : 'not found'}`)) return;
    const of = (id) => round.spots.findIndex((s) => s.id === id), wrong = round.spots.map((s) => s.id).filter((id) => id !== 'black-pot' && !round.right.includes(id));
    for (const id of [...round.right.slice(0, 2), wrong[4]]) w.check(`   ${id}`, await picks(w, of(id))); await w.wait(3500); v = await now(w); w.check('with a wrong one it goes on', v.step === 'jars', said(v));
    for (const id of round.right) w.check(`   ${id}`, await picks(w, of(id))); v = await until(w, (x) => x.step === 'bodyguard', 15); if (!w.check('that is her sister\'s soup', v.step === 'bodyguard', said(v))) return;
  } else {
    v = await until(w, (x) => x.talk || x.step !== 'bell', 8); await listens(w); v = await until(w, (x) => x.step === 'bodyguard', 20); if (!w.check('the pot goes up, and she rings', v.step === 'bodyguard' && !v.shown.includes('kitchen-boy'), said(v))) return;
  }
  v = await until(w, (x) => x.foe, 8); w.check('the bodyguard comes in', !!v.foe, said(v));
  let lost = 0; for (let i = 0; i < 18; i++) {
    const r = await w.e.fight(8, () => false); v = await now(w); w.say(`   ${(i + 1) * 8} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low }), said(v)); if (v.step !== 'bodyguard') break;
    if (r.down) { lost++; await w.wait(6000); v = await now(w); w.say('   he lost, and stands at', said(v)); if (!inside(v)) { v = await goesIn(w); if (!w.check('he can go in again', inside(v), said(v))) return; } }
  }
  v = await until(w, (x) => x.done, 6); if (!w.check('the bodyguard is beaten, and it is over', v.done, `lost ${lost} times, ${said(v)}`)) return;
  await w.wait(7000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  w.check(what === 'cook' ? 'she and the boy are still there' : 'she has gone', v.shown.includes('bik-ha') === (what === 'cook'), JSON.stringify(v.shown));
  await w.e.walk(...at(1.6, -0.7), 0.4, 8); v = await until(w, (x) => x.use === 'Eat', 5); w.check('there is a bowl of broth for him', v.use === 'Eat', said(v));
  v = await goesOut(w); w.check('he stands in the garden again, and the boy is on his bins', !inside(v) && v.shown.includes('kitchen-boy'), said(v));
};
export default [['her sister\'s soup', 330, plays('Digit1', 'cook')], ['send it up', 300, plays('Digit2', 'serve')]];
