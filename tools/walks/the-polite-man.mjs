// The Polite Man, by keys and whole, once with each answer: the talk in the queue, up and in, those who are sent out, the fight until he is down, the talk on his
// chair, what comes of the answer, and out again. The missions before it are marked as done in the page.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 15 };
const ID = 'the-polite-man', RAD = Math.PI / 180, O = { x: -3.5, y: 319.1, z: -140 };
/** a point of the street's bays, as in src/districts/white-wards/where.ts */
const on = (bay, x, z) => { const a = (bay * 15 + 7.5) * RAD, r = 20.9 - z; return [Math.cos(a) * r - Math.sin(a) * x, 331.09 + (23 / 24) * (bay + 1), -140 + Math.sin(a) * r + Math.cos(a) * x]; };
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, f = o.game.fight, r = (v) => +v.toFixed(1), /* (in the room only: the district's gangs stand where they stood) */ men = f.foes.filter((m) => m.alive && !m.yielded && m.pos.y < 322 && Math.hypot(m.pos.x + 3.5, m.pos.z + 140) < 11);
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'suen') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, line: o.words.line ?? null, use: o.playing?.use?.()?.word ?? null, hp: Math.round(f.fighter.hp), men: men.length, foe: men.length ? [r(men[0].pos.x), r(men[0].pos.y), r(men[0].pos.z)] : null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.join(' ') }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
const inside = (v) => v.at[1] < 322 && Math.abs(v.at[0] - O.x) < 6 && Math.abs(v.at[2] - O.z) < 8.5;

const plays = (what) => async (w) => {
  if ((await w.is()).x === undefined && !(await w.open())) return;
  await w.p.evaluate((id) => { const { quests: q } = window.one.visit; for (let i = 1; i <= 15; i++) if (!q.done(`m${i}`)) q.save.over.push({ id: `m${i}`, how: 'done' }); q.save.over = q.save.over.filter((x) => x.id !== id); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; /* (and he was never beaten: else the fight counts as won before it begins) */ const { won } = window.one.visit; won.camps = won.camps.filter((x) => x !== 'polite-man'); }, ID);
  await w.put(on(3, 0.05, 1.95), w.NORTH, 1500); let v = await until(w, (x) => x.use === 'Talk', 45); if (!w.check('he waits in the queue and can be spoken to', v.use === 'Talk', said(v))) return; const was = v;
  await w.key('KeyE'); await w.wait(1500); w.check('he speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'room', 8); if (!w.check('they go up', v.step === 'room', said(v))) return;
  await w.put(on(5, -1, -4.4), w.NORTH, 800); v = await until(w, (x) => x.use === 'Go in', 6); if (!w.check('the double door can be gone in at', v.use === 'Go in', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => inside(x) && x.shown.includes('waits-1'), 10); if (!w.check('he stands in the waiting room, and four wait there', inside(v) && v.shown.includes('waits-1'), said(v))) return;
  v = await until(w, (x) => x.men > 0 && !x.shown.includes('waits-1'), 30); if (!w.check('they have gone out, and the two begin', v.men === 1 && !v.shown.includes('waits-1'), said(v))) return;
  let lost = 0, far = 0; for (let i = 0; i < 20; i++) {
    const r = await w.e.fight(6, () => false); v = await now(w); w.say(`   ${(i + 1) * 6} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low }), said(v)); if (v.foe && (Math.abs(v.foe[0] - O.x) > 5.6 || Math.abs(v.foe[2] - O.z) > 8.1)) far++; if (v.step !== 'duel') break;
    if (r.down) { lost++; await w.wait(7000); await w.put(on(5, -1, -4.4), w.NORTH, 800); v = await until(w, (x) => x.use === 'Go in', 6); w.check('beaten, he can go in again', v.use === 'Go in', said(v)); await w.key('KeyE'); v = await until(w, (x) => x.men > 0, 20); w.check('and it begins anew', v.men === 1, said(v)); }
  }
  v = await until(w, (x) => x.step === 'suen', 20); if (!w.check('he is down, and lives', v.step === 'suen' && v.men === 0, `lost ${lost} times, ${said(v)}`)) return; w.check('he never stood in a wall', far === 0, `${far} times`);
  await w.e.walk(O.x - 2.4, O.z - 0.6, 0.6, 8, { flat: true }); v = await until(w, (x) => x.talk, 20); if (!w.check('he speaks from his chair', v.talk, said(v))) return;
  let asked = false; for (let i = 0; i < 40 && !asked; i++) { await w.key('Enter'); await w.wait(400); asked = await w.p.evaluate(() => { const o = window.one; return !!o.words.talking && o.words.line === null; }); } await w.wait(600);
  /* (held picture by picture: one long wait passes in a single one) */ const digit = what === 'finish' ? 'Digit1' : 'Digit2'; await w.p.keyboard.down(digit); for (let i = 0; i < 100; i++) await w.wait(17); await w.p.keyboard.up(digit); await w.wait(800); await listens(w); v = await until(w, (x) => x.chose !== null, 6); if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'go') { await w.e.walk(O.x + 1.4, O.z - 5, 0.6, 8, { flat: true }); v = await until(w, (x) => x.talk, 40); w.check('he is paid at the window, and asks for a receipt', v.talk, said(v)); await listens(w); }
  v = await until(w, (x) => x.done, 15); if (!w.check('it is over', v.done, said(v))) return; await w.wait(9000); v = await now(w);
  w.check(what === 'go' ? 'he stands there in his jacket' : 'he sits there, and they have been let in again', v.shown.includes('mr-suen') && (what === 'go' || v.shown.includes('waits-1')), said(v)); await w.wait(9000); v = await now(w); w.check('it is paid', v.xp > was.xp, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  await w.e.walk(O.x, O.z + 6.6, 0.6, 14, { flat: true }); v = await until(w, (x) => x.use === 'Go out', 5); if (!w.check('he can go out', v.use === 'Go out', said(v))) return; await w.key('KeyE'); v = await until(w, (x) => x.at[1] > 330, 10); await w.wait(1000); v = await now(w);
  w.check(what === 'go' ? 'and Mr Suen is on the stair with his flask' : 'and nobody of them is in the street', v.at[1] > 330 && v.shown.includes('mr-suen') === (what === 'go') && !v.shown.includes('pay-clerk') && v.men === 0, said(v));
};
export default [['they are calling him', 280, plays('go')], ['he is killed', 280, plays('finish')]];
