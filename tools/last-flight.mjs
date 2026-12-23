// What the walks of the two side stories on the last flight up to Red Door's terrace share (tools/walks/seven-doors.mjs, a-place-in-the-queue.mjs): the ground in its own metres, what
// is to be seen of the story now, and his hands. All by keys, but for what says otherwise.
const AT = { x: 141.14, y: 189.165, z: 19.88 }, OUT = Math.atan2(-0.8414, 0.5404), S = Math.sin(OUT), C = Math.cos(OUT);
/** the landing's own metres (src/one/m3/landing.ts, LANDING): x along its edge, z out over the gorge; the flight up lies at x -1.32, the one down at 1.32, and the terrace 2.835 m higher from z 4.2 on */
const L = (x, z) => [AT.x + x * C + z * S, AT.z + z * C - x * S], own = ([X, , Z]) => { const x = X - AT.x, z = Z - AT.z; return [x * C - z * S, x * S + z * C]; };
export const said = (v) => JSON.stringify(v);

/** `id`: the story; `asks`: its step with the choice; `camp`: the fight's name; `stands`: where he gets up by script once he has lost: x, y, z */
export function lastFlight({ id, asks, camp, stands }) {
  const now = (w) => w.p.evaluate(([id, key]) => {
    const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt;
    return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, key) ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.hold ? p.text : null, men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && m.den === id).length, hp: Math.round(o.game.fight.fighter.hp), xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
  }, [id, asks]);
  const until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
  /** he hears them out, line by line */
  const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
  const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
  const uses = async (w, word) => { const v = await until(w, (q) => q.use === word, 8); if (!w.check(`"${word}" is offered`, v.use === word, said(v))) return false; await w.key('KeyE'); await w.wait(500); return true; };
  const goes = async (w, what, way, near = 0.4) => {
    for (const [i, p] of way.entries()) { const [x, z] = L(...p); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + 0.5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}; ${w.text(v)}`); }
    return w.check(what, true, w.text(await w.is()));
  };
  const answers = async (w, key, what) => { let v = await now(w); for (let i = 0; i < 3 && !v.chose; i++) { /* (the answers take no key in their first moment) */ await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } return w.check(`his answer is kept: ${what}`, v.chose === what, said(v)); };
  const puts = async (w, [x, y, z]) => { const [X, Z] = L(x, z); await w.put([X, AT.y + y + 0.1, Z], OUT + Math.PI, 2500); };
  /** Six men, two at a time: he goes on along `way` whenever nobody is after him */
  const beats = async (w, step, way) => {
    let v = await now(w), lost = 0;
    for (let i = 0; i < 40 && v.step === step; i++) {
      const r = await w.e.fight(8, () => false); v = await now(w); w.say(`   ${(i + 1) * 8} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low }), said(v));
      if (r.down) { lost++; await w.wait(6000); await puts(w, stands); w.say('   he lost; by script he stands by the stair again'); v = await now(w); continue; }
      if (v.step !== step || (await w.is()).after) continue;
      const [x, z] = own(v.at), far = (p) => Math.hypot(p[0] - x, p[1] - z), i0 = way.reduce((b, p, k) => (far(p) < far(way[b]) ? k : b), 0), next = way[Math.min(way.length - 1, i0 + 1)]; await w.e.walk(...L(...next), 0.4, 3, { flat: true });
    }
    v = await until(w, (q) => q.step !== step, 6); return w.check('the six are beaten', v.step !== step, `lost ${lost} times, ${said(v)}`);
  };
  /** He begins at the foot of the last flight but one. For the second answer the story is taken back; one that was over when the page opened begins anew with a new visit */
  const FOOT = [1.32, -2.835, 5.4]; let there = false;
  const comes = async (w) => {
    if (!there) { there = true; if (!(await w.open())) return false; await puts(w, FOOT); return true; }
    await w.p.evaluate(([id, camp]) => { const { quests: q, won } = window.one.visit, s = q.save; s.over = s.over.filter((x) => x.id !== id); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; won.camps = won.camps.filter((x) => x !== camp); delete won.fallen[camp]; }, [id, camp]);
    await puts(w, FOOT); return w.again('from the beginning');
  };
  const paid = async (w, was, thing) => { await w.wait(9000); const v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); w.check(`and it is his: ${thing}`, await w.p.evaluate((x) => { const { gear, quests } = window.one.visit; /* (a thing to wear, or one that the city knows he owns: src/zone/stories/pays.ts) */ return gear.rewards.includes(x) || (x === 'marked-cards' && quests.book.quests.some((q) => q.pays === x && quests.done(q.id))); }, thing)); };
  return { now, until, hears, holds, uses, goes, answers, beats, comes, paid, /** from there to the landing */ UP: [[1.32, 4.4], [1.32, -0.9]] };
}
