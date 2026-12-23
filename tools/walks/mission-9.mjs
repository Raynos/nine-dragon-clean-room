// Mission 9, "Goodnight", from the sledge to the balcony, by real keys and with one save. Every part goes on where the one before ended; a part that is run alone,
// or whose beat has not come, opens the page at its beat. After the second bet the page is closed and opened again.
// The player turns no faster than a person. The collectors he fights by the screen alone (`w.e`); of Lady Sung's strokes and of the sledge's line he is told
// by the page itself, so this shows that it can be done with these keys, and not how hard it is.
export const url = '?m=9';

/** Runs in the page: what he goes by */
const SEES = () => {
  const o = window.one, g = o?.game, p = o?.playing, h = g?.hero, phase = o?.run?.phase; if (phase === 'over') return { beat: o.run.beat?.id, phase }; if (!h || !p) return null;
  const at = (v) => v && { x: v.x, y: v.y, z: v.z }, sl = p.sledge, u = p.sung, r = p.gate, st = u?.mind.stroke ?? null, f = u?.foe.pos, k = (window.__walk ??= { stroke: null, n: 0 }), reply = document.querySelector('.talk-reply');
  if (st !== k.stroke) { k.stroke = st; if (st) k.n++; }
  return { beat: o.run.beat?.id, phase: o.run.phase, veiled: !!o.veiled, hands: p.hands ?? 'all', talking: !!o.words.talking, replies: !!reply && reply.getBoundingClientRect().width > 0, x: h.pos.x, y: h.pos.y, z: h.pos.z, yaw: g.cam.yaw, t: g.fight.time, hp: Math.round(g.fight.fighter.hp), lost: !!g.lost,
    word: p.prompt?.text ?? null, hold: !!p.prompt?.hold, use: p.use?.()?.word ?? null, to: at(p.to), foes: g.fight.foes.filter((m) => m.alive && !m.yielded && !m.gone).length,
    sledge: sl && { t: sl.t, next: sl.next && { what: sl.next.what, t: sl.next.t }, ducks: sl.ducks, air: sl.air },
    sung: u && { state: u.state, touches: u.touches, n: k.n, stroke: !!st, true: !!st?.true, left: u.mind.row?.left ?? 9, open: u.mind.open, bluff: u.mind.bluff, watches: u.mind.watches, act: !!u.foe.act, x: f.x, z: f.z, how: u.how, clear: g.fight.clear({ x: h.pos.x, y: 1.2, z: h.pos.z }, { x: f.x, y: 1.2, z: f.z }) },
    gate: r && { bag: r.bag, boy: r.boy, out: r.out, back: r.back, lets: r.lets, clear: r.clear, steel: r.steel, can: r.can(h.pos) } };
};

/** Plays one beat till another one is there, or `does` says 'stop'. `does(s, go, secs)` is asked at every look; the talk, and a loss, are the same everywhere */
export async function beat(w, id, secs, does) {
  const e = () => w.e, sees = () => w.p.evaluate(SEES).catch(() => null); let s = await sees();
  if (!s || s.beat !== id) { w.say(`   the page is at ${s?.beat ?? 'nothing'}: opened at ${id}`); if (!(await w.open(`?m=9&at=${id}`))) return false; }
  const from = Date.now(); let losses = 0, was = false, low = Infinity, talked = 0, walks = false, still = from, place = '', over = false, how = '';
  const walk = async (on) => { walks = on; await e().hold('KeyW', on); };
  const turn = async (x, z) => { const a = Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw, by = Math.atan2(Math.sin(a), Math.cos(a)); await e().turn(by); return Math.abs(by); };
  /** goes there; true when he is that near */
  const go = async (x, z, near = 0.4) => { if (Math.hypot(x - s.x, z - s.z) < near) { await walk(false); return true; } await walk((await turn(x, z)) < 0.6); return false; };
  while (Date.now() - from < secs * 1000) {
    await w.wait(33); s = await sees(); if (s?.phase === 'over') { over = true; break; }
    const is = s ? `${s.phase}${s.veiled ? ', covered' : ''}` : 'no place yet'; if (is !== how) { how = is; w.say(`   ${s?.beat ?? id}: ${is}${s?.sledge ? `, the sledge ${s.sledge.t.toFixed(0)} s on its way` : ''}`); }
    if (!s || s.veiled) continue; if (s.beat !== id) { over = true; break; }
    low = Math.min(low, s.hp); if (s.lost && !was) { losses++; w.say(`   he loses, after ${((Date.now() - from) / 1000).toFixed(0)} s`); } was = s.lost;
    const now = `${s.x.toFixed(1)} ${s.z.toFixed(1)} ${s.hands} ${s.word} ${s.sung?.touches} ${s.gate?.out}`; if (now !== place) { place = now; still = Date.now(); } else if (Date.now() - still > 20_000) { w.say(`   he stands for 20 s: ${JSON.stringify(s)}`); still = Date.now(); }
    if (s.talking) {
      await walk(false); if (s.replies) { await w.wait(500); await w.p.keyboard.down('Digit1'); /* (in small steps: the talk does not count a time without pictures as held, and one long wait is a burst of them and then none) */ for (let i = 0; i < 82; i++) await w.wait(33); await w.p.keyboard.up('Digit1'); await w.wait(300); }
      else if (Date.now() - talked > 900) { talked = Date.now(); await w.key('KeyE', 60); }
      continue;
    }
    if (s.hands === 'none' && !s.sledge) { await walk(false); continue; }
    if ((await does(s, { go, turn, walk, walks, losses }, (Date.now() - from) / 1000)) === 'stop') break;
  }
  await e().free(); const last = await sees();
  return w.check(`${id}: he gets through`, over, `${((Date.now() - from) / 1000).toFixed(0)} s, lost ${losses} times, lowest health ${low}, now at ${last?.beat} ${last?.phase}${over ? '' : `: ${JSON.stringify(s)}`}`);
}

/** one bet with her. A true stroke he parries; what he does when she stands is the bet's own */
const bet = (strikes) => { let n = 0, due = false; return async (s, hand, secs) => {
  const u = s.sung; if (!u || u.state !== 'on') { await hand.walk(false); return; } const d = Math.hypot(u.x - s.x, u.z - s.z); if (u.n !== n) { n = u.n; due = u.true; }
  if (u.stroke) { if (due && u.left < 0.19) { due = false; await hand.walk(false); await hand.turn(u.x, u.z); await hand.key('KeyX', 60); return; } if (d > 2.4) await hand.go(u.x, u.z, 2.4); else { await hand.walk(false); await hand.turn(u.x, u.z); } return; }
  await strikes(s, hand, u, d, secs);
}; };

export default [
  ['opens', 120, (w) => w.open()],
  ['ride', 150, async (w) => {
    let held = false; const brake = async (on) => { if (on !== held) { held = on; await w.p.keyboard[on ? 'down' : 'up']('KeyE'); } }; let next = 0;
    await beat(w, 'ride', 140, async (s, _h, secs) => {
      const { sledge: r, word } = s; if (!r) return; if (word === 'Let the brake off') { if (secs > 1 && Date.now() > next) { next = Date.now() + 700; await w.key('KeyE', 60); } return; }
      await brake(word === 'Hold the brake'); if (Date.now() < next) return; if (word === 'Duck' && r.next?.t < 0.45 && r.ducks <= 0) { next = Date.now() + 300; await w.key('ShiftLeft', 50); } if (word === 'Jump' && r.next?.t < 0.35 && r.air <= 0) { next = Date.now() + 300; await w.key('Space', 50); }
    }); await w.p.keyboard.up('KeyE');
  }],
  ['stair', 240, async (w) => {
    let fought = false, next = 0;
    await beat(w, 'stair', 230, async (s, hand) => {
      if (s.hands === 'all' && s.foes) { fought = true; await hand.walk(false); const r = await w.e.fight(70); w.say('   the collectors', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, answers: r.answers, low: r.low, max: r.max, by: r.by })); return; }
      if (s.use === 'Talk' && Date.now() > next) { next = Date.now() + 1500; await hand.walk(false); await w.key('KeyE', 60); return; }
      // (he goes by the mark on the screen)
      if (s.to) await hand.go(s.to.x, s.to.z, fought ? 0.5 : 1.2); else await hand.walk(false);
    });
  }],
  ['cup', 120, async (w) => { let next = 0; await beat(w, 'cup', 110, async (s, hand) => { if (s.use) { await hand.walk(false); if (Date.now() > next) { next = Date.now() + 1800; await w.key('KeyE', 60); } } else await hand.go(0.3, -3.4, 0.12); }); }],
  ['first-bet', 260, async (w) => {
    let next = 0; const plays = bet(async (s, hand, u, d) => { if (u.open > 0) { const near = await hand.go(u.x, u.z, 1.7); if ((near || d < 2.6) && Date.now() > next) { next = Date.now() + 350; await w.key('KeyC', 45); } } else await hand.go(u.x, u.z, 2.4); });
    await beat(w, 'handle', 250, (s, hand, secs) => plays(s, { ...hand, key: w.key }, secs));
  }],
  ['second-bet', 260, async (w) => {
    let next = 0, lies = 0; const plays = bet(async (s, hand, u) => {
      if (u.clear) { if ((await hand.go(u.x, u.z, 2.3)) && Date.now() > next && !u.act && !u.watches) { next = Date.now() + 1600; lies++; await hand.turn(u.x, u.z); await w.p.keyboard.down('KeyV'); await w.wait(50); await w.p.keyboard.up('KeyV'); await w.wait(90); await w.key('KeyC', 45); } return; }
      const side = Math.sign(s.x + u.x) || 1, z = (s.z + u.z < 0 ? -1 : 1) * 1.45; if (Math.abs(s.z) < 1.2) await hand.go(side * (Math.abs(s.x) < 4.6 ? 3.25 : 6), z, 0.1); else await hand.go(u.x, z, 0.2);
    });
    await beat(w, 'himself', 250, (s, hand, secs) => plays(s, { ...hand, key: w.key }, secs)); w.say(`   he began ${lies} heavy blows and let them go`);
  }],
  ['again', 100, async (w) => { const was = (await w.is()).beat; await w.open(); const v = await w.is(); w.check('closed and opened again, the mission goes on where he was', ['himself', 'dark', 'take'].includes(v.beat), `was at ${was}, is at ${v.beat} ${v.phase}`); }],
  ['take', 120, async (w) => { const v = await w.is(); if (v.beat === 'himself') { w.say('   the save is at the bet itself'); await w.open('?m=9&at=dark'); } if ((await w.is()).beat === 'dark') await beat(w, 'dark', 30, async () => { /* he looks on */ }); await beat(w, 'take', 80, async () => { /* he listens */ }); }],
  ['gate', 180, async (w) => {
    let jumped = 0, pressed = 0, winds = false, best = null; const wind = async (on) => { if (on !== winds) { winds = on; await w.p.keyboard[on ? 'down' : 'up']('KeyE'); } }, press = async () => { if (Date.now() > pressed) { pressed = Date.now() + 600; await w.key('KeyE', 60); } };
    await beat(w, 'out', 170, async (s, hand) => {
      const r = s.gate; if (!r) return; best = r; if (r.can !== 'wind' || r.bag === 'jammed') await wind(false);
      if (s.z > 8.7) { await hand.go(0.4, 6.4, 0.3); if (s.word === 'Jump' && s.z < 9.7 && Date.now() > jumped) { jumped = Date.now() + 900; await w.key('Space', 60); } return; }
      if (s.use) { await hand.walk(false); await press(); return; }
      if (r.bag === 'jammed') { await hand.go(-0.4, 1, 0.3); return; }
      if (r.boy === 'missed' && r.lets) { if (s.z > 0.5 && Math.abs(s.x) > 0.7) await hand.go(0, 1.4, 0.3); else await hand.go(-0.6, -10, 0.5); return; }
      if (r.boy === 'follows') { await hand.go(0, 1.8, 0.3); return; }
      if (r.clear || (r.lets && r.steel <= 0)) { if (s.z > 0.5 && Math.abs(s.x) > 0.7) await hand.go(0, 1.4, 0.3); else await hand.go(0, -14.2, 0.4); return; }
      if (r.can === 'wind') { await hand.walk(false); await wind(true); return; } if (s.z < 0.5) await hand.go(0, 1.6, 0.4); else await hand.go(1.75, 1.1, 0.3);
    }); await w.p.keyboard.up('KeyE'); w.check('all nine are out', best?.out === 9, JSON.stringify(best));
  }],
  ['balcony', 60, async (w) => { await beat(w, 'leave', 50, async (s, hand) => { if (s.to) await hand.go(s.to.x, s.to.z, 0.3); else await hand.walk(false); }); }],
];
