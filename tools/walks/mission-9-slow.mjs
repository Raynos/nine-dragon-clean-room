// Lady Sung's two bets (mission 9), by real keys, with somebody who is slow and misses one sign in three (the numbers of HANDS.slow, tools/zone/by-keys.mjs).
// Does he win within three tries? Five goes each. What her body says he is told by the page itself, and he misreads it by chance; how often a person takes her false
// opening, or her false stroke, for a true one nobody has measured. So each bet is played with one time in three, and with every other time.
// It counts, and does not judge: a go he loses is a number and no fault. What it cannot say is whether a person sees the difference in her at all.
import { beat } from './mission-9.mjs';

export const url = '?m=9';
const REACT = 380, SPREAD = 100, MISS = 1 / 3, GOES = 5, TRIES = 3;
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()), late = () => Math.max(150, REACT + gauss() * SPREAD);

/** him at one go. `fooled`: so often he takes what is false for true */
function him(w, second, fooled) {
  const seen = { true: 0, missed: 0, false: 0, fell: 0 }, of = (real) => { const no = Math.random() < (real ? MISS : fooled); if (real) { seen.true++; if (no) seen.missed++; } else { seen.false++; if (no) seen.fell++; } return real ? !no : no; };
  let n = 0, parries = 0, was = '', strikes = 0, next = 0, eyes = false, trusts = true;
  const does = async (s, hand) => {
    if (hand.losses >= TRIES) return 'stop'; const u = s.sung, now = Date.now(); if (!u || u.state !== 'on') { await hand.walk(false); return; } const d = Math.hypot(u.x - s.x, u.z - s.z);
    if (u.stroke && u.n !== n) { n = u.n; parries = of(u.true) ? now + late() : 0; }
    if (u.stroke) {
      if (parries && now >= parries && u.left < 0.19) { parries = 0; await hand.walk(false); await hand.turn(u.x, u.z); await w.key('KeyX', 60); return; }
      if (d > 2.4) await hand.go(u.x, u.z, 2.4); else { await hand.walk(false); await hand.turn(u.x, u.z); } return;
    }
    if (!second) {
      const is = u.open > 0 ? 'open' : u.bluff > 0 ? 'bluff' : ''; if (is !== was) { was = is; strikes = is && of(is === 'open') ? now + late() : 0; }
      if (strikes && now >= strikes) { const near = await hand.go(u.x, u.z, 1.7); if ((near || d < 2.6) && now > next) { next = now + 350; await w.key('KeyC', 45); } } else await hand.go(u.x, u.z, 2.4); return;
    }
    if (u.watches !== eyes) { eyes = u.watches; if (eyes) trusts = of(false); else if (!trusts) next = Math.max(next, now + late()); }
    if (u.clear) {
      if ((await hand.go(u.x, u.z, 2.3)) && now > next && !u.act && (!u.watches || trusts)) { next = now + 1600; await hand.turn(u.x, u.z); await w.p.keyboard.down('KeyV'); await w.wait(50); await w.p.keyboard.up('KeyV'); await w.wait(Math.max(60, late() - 50)); await w.key('KeyC', 45); } return;
    }
    const side = Math.sign(s.x + u.x) || 1, z = (s.z + u.z < 0 ? -1 : 1) * 1.45; if (Math.abs(s.z) < 1.2) await hand.go(side * (Math.abs(s.x) < 4.6 ? 3.25 : 6), z, 0.1); else await hand.go(u.x, z, 0.2);
  };
  return { does, seen };
}

const series = (id, fooled) => async (w) => {
  const all = []; for (let go = 1; go <= GOES; go++) {
    if (!(await w.open(`?m=9&at=${id}&new=1`))) { w.check(`${id}: the page opens for go ${go}`, false, ''); return; }
    let tries = 1; const from = Date.now(), p = him(w, id === 'himself', fooled), quiet = Object.create(w, { check: { value: (_what, held) => held } }), won = await beat(quiet, id, 420, (s, hand) => { tries = hand.losses + 1; return p.does(s, hand); });
    all.push(won ? tries : 0); w.say(`   go ${go}: ${won ? `won at try ${tries}` : 'not won in three'}, ${((Date.now() - from) / 1000).toFixed(0)} s, ${JSON.stringify(p.seen)}`);
  }
  w.say(`RESULT ${id}, fooled ${fooled.toFixed(2)}: won at the first try ${all.filter((t) => t === 1).length}, second ${all.filter((t) => t === 2).length}, third ${all.filter((t) => t === 3).length}, not in three ${all.filter((t) => !t).length}`); w.check(`${id}: all ${GOES} goes were played`, all.length === GOES, all.join(' '));
};

export default [
  ['first-third', 1300, series('handle', 1 / 3)], ['first-half', 1300, series('handle', 1 / 2)],
  ['second-third', 1300, series('himself', 1 / 3)], ['second-half', 1300, series('himself', 1 / 2)],
];
