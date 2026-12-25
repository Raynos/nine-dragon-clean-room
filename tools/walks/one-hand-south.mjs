// Mission 1 with its fight against the ten fought at the SOUTHERN end of the car's roof, on purpose: he runs there, waits till they are at him, fights on, and goes there again. He was caught in that railing and beaten
// (24 December 2026, 6 walks of 13), and a walk that never comes near it proves nothing. Every part says how long he was within 1.5 m of it, and the longest he stood there without getting from the spot. It ends with the ten: the rest is one-hand's.
//   node tools/walk-there.mjs one-hand-south <commit>
import before, { brings } from './one-hand.mjs';
export { brings };
/** s on one spot, from which on the railing holds him. Free he stood and fought there for 5.6 s at most (three walks with the mend 63d77f2e, 22 times there); without it (ee5f6d70) he was caught in three walks of three, and not free again after 12 s, when this walk ends it */ const HELD = 9;
const HANDS = brings[0], X = -8.9, /** m: the roof's southern railing while the car hangs at the lookout */ END = 73.8, /** m: up on the roof, above that */ ROOF = 251.5;
/** (in the page) picture by picture, from now on. `held`: s in which he came no 0.4 m away from where he was, close to the railing, up and with his hands free */
const watches = (at) => { if (window.south) return; const s = window.south = { near: 0, held: 0, most: 0, where: '', from: null, was: performance.now() }; const looks = (t) => {
  requestAnimationFrame(looks); const dt = Math.min(0.1, (t - s.was) / 1000), o = window.one, h = o?.game?.hero; s.was = t; if (!h?.pos || dt <= 0) return; const { x, y, z } = h.pos, off = at.END - z;
  if (y < at.ROOF || Math.abs(x - at.X) > 3 || Math.abs(off) > 1.5 || o.playing?.hands === 'none') { s.from = null; s.held = 0; return; } s.near += dt;
  if (Math.abs(off) > 0.6 || !s.from || Math.hypot(x - s.from.x, z - s.from.z) > 0.4) { s.from = { x, z }; s.held = 0; return; } s.held += dt; if (s.held > s.most) { s.most = s.held; s.where = `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`; }
}; requestAnimationFrame(looks); };
const him = () => {
  const { game: g, visit, playing, words } = window.one, h = g.hero.pos, up = g.fight.foes.filter((f) => f.alive && f.awake && !f.yielded && !f.line?.held);
  return { beat: visit.file.mine.live.get('beat')?.at.m1 ?? null, x: h.x, y: h.y, z: h.z, st: g.hero.st, hp: Math.round(100 * g.fight.fighter.hp / g.fight.fighter.maxHp), up: up.length, close: up.filter((f) => Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < 3).length, held: window.south.held, free: !!playing && playing.hands !== 'none' && !words?.talking };
};
const says = async (w) => { const s = await w.p.evaluate(() => window.south); w.say(`   within 1.5 m of the southern railing for ${s.near.toFixed(1)} s so far; the longest on one spot at it ${s.most.toFixed(1)} s${s.where ? `, at ${s.where}` : ''}`); return s; };
export default [
  ...before.slice(0, before.findIndex(([name]) => name.startsWith('ten '))).map(([name, secs, plays], i) => [name, secs, async (w) => { if (i) await w.p.evaluate(watches, { X, END, ROOF }); await plays(w); if (i) await says(w); }]),
  ['the ten at the southern end', 460, async (w) => {
    await w.p.evaluate(watches, { X, END, ROOF }); const sets = (on) => w.p.evaluate(async ([at, go]) => { window.him?.stop(); if (go) window.him = (await import(at)).plays(); }, [w.brings[HANDS], on]); let v = await w.p.evaluate(him), beaten = 0, last = v.hp, times = 0, n = 0;
    const looks = async () => { v = await w.p.evaluate(him); if (v.hp <= 0 && last > 0) { beaten++; w.say('   HE IS BEATEN'); } last = v.hp; if (n++ % 5 === 0) w.say(`      ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)} ${v.st}, health ${v.hp} %, ${v.up} up, ${v.close} close${v.held > 1 ? `, ${v.held.toFixed(1)} s ON ONE SPOT at the railing` : ''}`); return v.beat === 'ten' && v.held < 12; };
    while (w.left() > 30 && await looks()) {
      // (to the end, another place on it each time, looking out over it. There he waits 2 s at most, for they strike at him)
      const x = X + (Math.random() * 2 - 1) * 1.9;
      if (v.free && v.hp > 45 && v.y > ROOF) {
        times++; await sets(false); await w.p.keyboard.down('KeyW');
        for (let i = 0; i < 20 && await looks() && v.z < END - 0.7; i++) { await w.p.evaluate((to) => { const { cam, hero } = window.one.game; cam.yaw = Math.atan2(hero.pos.x - to.x, hero.pos.z - to.z); }, { x, z: END + 1 }); await w.wait(200); }
        await w.p.keyboard.up('KeyW'); for (let i = 0; i < 10 && v.close < 2 && await looks(); i++) await w.wait(200);
      }
      await sets(true); for (let i = 0; i < 35 && await looks(); i++) await w.wait(200);
    }
    await sets(false); const s = await says(w); w.say(`   he went there ${times} times, and was beaten ${beaten} times`); w.check('he was at the southern railing for 20 s or more', s.near >= 20, `${s.near.toFixed(1)} s`);
    w.check(`and it never held him for ${HELD} s`, s.most < HELD, `${s.most.toFixed(1)} s ${s.where}`); w.check('the ten are over', v.beat !== 'ten', `beat ${v.beat}, ${v.up} up`);
  }],
];
