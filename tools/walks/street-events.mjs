// What happens in a street by itself (src/zone/open/happens.ts): the thief who is caught at a sprint and the one who is let go, a quarrel that is parted, the power
// that fails and comes back. And that whoever lives in a district is there once. The page's clock of events is cut short by script; all else are keys.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['west-market', 'kite-roofs'], brings = ['src/zone/open/happens.ts', 'src/zone/people.ts', 'src/zone/thief.ts'];
/* (before the market's stop: further north a gang has him down while he waits) */ const MARKET = [-210.1, 250.2, 109.2], SQUARE = [-2.6, 250.1, 88.6];

/** from now on `window.__s` says what goes on: { id, pin, can } */
const watches = (w) => w.p.evaluate(async ([happens, people, thieves]) => {
  const m = await import(happens), { street } = await import(people), { Thief } = await import(thieves), was = m.Happens.prototype.tick; window.__s = { m, street, pin: null, can: 0, h: null, why: '' };
  // (what he knew when he took it for over)
  const { done, tick } = Thief.prototype, at = (p) => p && [p.x, p.y, p.z].map((v) => +v.toFixed(1)).join(' ');
  Thief.prototype.done = function over(won) { window.__s.why = JSON.stringify({ won, left: this.left, him: at(this.who?.pos), hero: at(this.o.game.hero.pos), way: this.line.length }); return done.call(this, won); };
  // (and who else sets the hero somewhere, for the log)
  const { game } = window.one, { put } = game, from = () => (new Error().stack ?? '').split('\n').slice(3, 7).map((l) => l.trim().replace(/https?:\/\/[^/]+/, '')).join(' from ');
  window.__s.puts = []; game.put = function puts(to, ...more) { window.__s.puts.push(`${at(to?.at ?? to)} ${from()}`); return put.call(this, to, ...more); };
  Thief.prototype.tick = function ticks(dt) { window.__s.thief = this; return tick.call(this, dt); };
  m.Happens.prototype.tick = function tick(dt) {
    const s = window.__s, { o } = this; if (s.h !== this) { s.h = this; const marks = o.marks.bind(o), offers = o.offers.bind(o); o.marks = (l) => { s.pin = l[0]?.at ?? null; marks(l); }; o.offers = (l) => { s.can = l.length; offers(l); }; }
    return was.call(this, dt);
  };
}, [w.brings['src/zone/open/happens.ts'], w.brings['src/zone/people.ts'], w.brings['src/zone/thief.ts']]);
/** that event is next, and at once */
const next = (w, id) => w.p.evaluate((name) => { const s = window.__s, all = [...s.m.HAPPENINGS, ...(s.m.NEXT ?? [])]; s.h.all = all.filter((h) => h.id === name); s.h.wait = 0; s.h.n = 0; return s.h.all.length; }, id);
const now = (w) => w.p.evaluate(() => {
  const s = window.__s, g = window.one.game, d = g.hero.pos.clone ? g.hero.pos.clone() : null, e = g.camera.matrixWorld.elements, p = s.pin;
  return { id: s.h?.now?.id ?? null, event: s.street.event, posts: s.street.posts.size, can: s.can, pin: p && { x: p.x, y: p.y, z: p.z }, x: g.hero.pos.x, y: g.hero.pos.y, z: g.hero.pos.z, yaw: Math.atan2(-e[8], -e[10]), d: !!d };
});
const waits = async (w, yes, secs) => { let s = await now(w); for (let i = 0; i < secs * 8 && !yes(s); i++) { await w.wait(125); s = await now(w); } return s; };
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], held = new Set();
const holds = async (w, want) => { for (const k of [...KEYS, 'ShiftLeft']) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } };
/** the keys that lead there, as the lens looks now */
const towards = (s, at, sprint) => { const a = Math.atan2(at.x - s.x, at.z - s.z) - s.yaw, f = Math.cos(a), r = -Math.sin(a); return new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', r > 0.38 && 'KeyD', r < -0.38 && 'KeyA', sprint && 'ShiftLeft'].filter(Boolean)); };
const comes = async (w, id, secs) => { const n = await next(w, id); if (!w.check(`there is an event ${id}`, n === 1)) return null; const s = await waits(w, (q) => q.id === id && q.pin, secs); return w.check(`it comes: ${id}`, !!s.pin, `now ${s.id}, going on ${s.event}`) ? s : null; };
/** where he is and what he thinks, for the log */
const thinks = (w) => w.p.evaluate(() => { const { thief: t, why, puts } = window.__s, p = t?.who?.pos; return `${why} set by others: ${puts.splice(0).join(" | ")} now ${JSON.stringify(t && { left: +t.left.toFixed(1), rest: t.rest, way: t.line.length, walks: t.who?.walking, seen: p && t.o.fight.seesAt(p), at: p && [p.x, p.y, p.z].map((v) => +v.toFixed(1)) })}`; });
/** what may have refused a cut: whether he is calm, in a story, and how many of the district's lamps burn at this hour */
const refuses = (w) => w.p.evaluate(() => { const { h } = window.__s, d = window.__city.dress, q = d.all.get('porters-row'), { light, hours } = d.air, n = q?.looks?.lamps.length ?? 0, from = q?.first ?? -1; let on = 0; for (let i = 0; i < n && from >= 0; i++) on += light.burns[from + i]; return JSON.stringify({ calm: h?.o.calm, busy: h?.o.busy, step: h?.o.step, tasks: window.one.mmo.tasks.map((x) => [x.name, x.at && Math.round(Math.hypot(x.at.x - h.o.game.hero.pos.x, x.at.y - h.o.game.hero.pos.y, x.at.z - h.o.game.hero.pos.z))]), clock: h?.o.clock.now, wait: h?.wait, streets: !!q?.streets, first: from, lamps: n, burn: +on.toFixed(1), day: hours?.hour?.day }); });
/** the square's own thief may be about: only one thing at a time */
const quiet = async (w) => { await waits(w, (q) => q.id === null, 60); const s = await waits(w, (q) => q.event === null, 70); return w.check('nothing else goes on', s.event === null, `${s.event}`); };

export default [
  ['arrive', 150, async (w) => { await w.arrives('west-market/stop'); await watches(w); await w.put(MARKET, 2.89, 1500); const s = await now(w); w.check('the clock of events is caught', s.yaw !== undefined); }],
  ['thief', 110, async (w) => {
    const was = await w.is(); if (!await comes(w, 'thief', 45)) return; let t = 0, best = Infinity, pressed = 0; const way = [];
    for (; t < 45; t += 0.066) {
      const s = await now(w); if (!s.pin) break; const d = Math.hypot(s.pin.x - s.x, s.pin.z - s.z); best = Math.min(best, d); if (Math.round(t / 0.066) % 15 === 0) way.push(`${t.toFixed(0)} s ${d.toFixed(1)} m, he at ${s.x.toFixed(0)} ${s.y.toFixed(1)} ${s.z.toFixed(0)}${s.can ? '' : ' (slips by)'}`);
      await holds(w, t > 0.9 ? towards(s, s.pin, true) : new Set()); if (d < 2.2 && s.can) { pressed++; await w.key('KeyE', 33); } await w.wait(66);
    }
    await holds(w, new Set()); await w.wait(700); const v = await w.is(); w.say('   how far he was:', way.join(', ')); w.say('   why it ended:', await thinks(w)); w.check('caught within 25 s, and not in the first 4', t > 4 && t < 25, `after ${t.toFixed(1)} s, E ${pressed} times, as near as ${best.toFixed(1)} m`); w.check('he is paid', v.coins > was.coins && v.xp > was.xp, `${was.coins} to ${v.coins} coins, ${was.xp} to ${v.xp} XP`);
  }],
  ['let go', 130, async (w) => {
    await waits(w, (q) => q.id === null, 40); await w.put(MARKET, 2.89, 1000); const was = await w.is(); if (!await comes(w, 'thief', 45)) return; const s = await waits(w, (q) => !q.pin, 50), v = await w.is();
    w.check('he gets away, and nothing is lost', !s.pin && v.hp === was.hp && v.coins === was.coins, w.text(v)); const e = await waits(w, (q) => q.id === null, 40); w.check('and is gone', e.id === null, await thinks(w));
  }],
  ['power', 150, async (w) => {
    const share = () => w.p.evaluate(() => window.__city.dress.air.power.of('porters-row')), id = async () => (await now(w)).id;
    // (not in the market itself: with this save a side story's next step is there, and so near one the power stays on)
    const row = await w.p.evaluate(() => { const { at } = window.one.game.marks['porters-row/row']; return [at.x, at.y, at.z]; }); await w.put(row, 0, 800); let there = false; for (let i = 0; i < 60 && !there; i++) { there = await w.p.evaluate(() => window.__city.dress.stands('porters-row')); await w.wait(500); } if (!w.check('the porters\' street stands there', there)) return; if (!await quiet(w)) return; await next(w, 'power'); let dark = 1, t = 0; for (; t < 20 && dark > 0.01; t += 0.25) { await w.wait(250); dark = await share(); }
    if (!w.check('the power fails, street after street', dark < 0.01, `${dark.toFixed(2)} after ${t.toFixed(1)} s, now ${await id()}, going on ${(await now(w)).event}; ${await refuses(w)}`)) return; let back = 0; for (t = 0; t < 100 && back < 0.99; t += 0.5) { await w.wait(500); back = await share(); } w.check('it is back within a minute and a half', back > 0.99 && t > 30, `after ${t.toFixed(0)} s`);
  }],
  ['quarrel', 170, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put(SQUARE, 0.07, 2500); if (!await quiet(w)) return; const was = await w.is(), s = await comes(w, 'quarrel', 45); if (!s) return; const at = s.pin, more = await waits(w, (q) => q.posts >= 6, 14); w.check('people come and look on', more.posts >= 5, `${more.posts} with the two`);
    let v = await w.is(); for (let t = 0; t < 14 && v.use !== 'Part them'; t += 0.1) { await holds(w, towards(await now(w), at, false)); await w.wait(100); v = await w.is(); } await holds(w, new Set()); if (!w.check('he walks in to them by keys', v.use === 'Part them', w.text(v))) return;
    await w.key('KeyE'); await w.wait(800); v = await w.is(); w.check('he parts them and is paid', v.coins > was.coins && v.xp > was.xp, `${was.coins} to ${v.coins} coins`); const e = await waits(w, (q) => q.id === null, 15); w.check('all go back to their day', e.id === null && e.posts === 0, `${e.posts} left`);
  }],
  ['once', 100, async (w) => {
    await w.arrives('kite-roofs/stop'); await w.wait(4000); const n = await w.p.evaluate(() => { let all = 0; window.one.game.scene.traverse((o) => { if (o.name === 'people') all++; }); return all; }); w.check('there is one crowd, not two', n === 1, `${n}`);
  }],
];
