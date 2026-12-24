// The side stories that open by his level alone, begun from a new game with nothing of the main quest done. Several in one run: each begins with everything of a mission or a story taken out of
// the save, at the level the story asks for. The walks played here say "mission 9 is done" for themselves; that is thrown away, so whatever needs a mission shows itself.
// He has what a player of that level wears and only what he can have learned without a mission: nothing.
const GEAR = { boots: { id: 9001, base: 'roof-boots', grade: 0 }, module: { id: 9002, base: 'reed-hat', grade: 0 }, blade: { id: 9003, base: 'carp-jian', grade: 0 }, coat: { id: 9004, base: 'post-coat', grade: 1 } };

/** in the page: from now on nobody can say there that a mission is done */
const guards = () => {
  const s = window.one.visit.quests.save, mission = (q) => /^m\d+$/.test(q?.id ?? ''), only = (list) => { const kept = list.filter((q) => !mission(q)); Object.defineProperty(kept, 'push', { value(...more) { return Array.prototype.push.apply(this, more.filter((q) => !mission(q))); } }); return kept; };
  let over = only(s.over); Object.defineProperty(s, 'over', { configurable: true, enumerable: true, get: () => over, set: (v) => { over = only(v); } }); window.free = true;
};
/** in the page: a new story, at that level */
const clears = ([level, gear]) => {
  const { visit } = window.one, { quests, earner, won } = visit, s = quests.save, { person } = earner;
  s.over = []; s.on = {}; s.past = {}; s.chose = {}; s.flags = []; won.camps.length = 0; for (const k of Object.keys(won.fallen)) delete won.fallen[k];
  Object.assign(person, { level, told: level, xp: 0, extra: 0, lent: { xp: 0, level: 1 } }); person.coins = 100; if (level > 3) visit.gear.worn = Object.fromEntries(Object.entries(gear).map(([k, g]) => [k, { ...g, level }]));
  for (const k of Object.keys(s.on)) delete s.on[k]; visit.keep();
};
const how = (id) => {
  const { visit, game } = window.one, { quests: q, earner } = visit, quest = q.book.get(id);
  return { open: q.open(quest), step: q.save.on[id] ?? null, done: q.done(id), level: earner.person.level, xp: earner.total, coins: earner.person.coins, hp: Math.round(game.fight.fighter.hp), missions: q.save.over.filter((x) => /^m\d+$/.test(x.id)).map((x) => x.id) };
};

/** `stories`: { id, level, parts: the walk's list, only: the parts of it to play, ends: 'done' or the step it has to rest at, because the next one waits for a mission } */
export const free = (...stories) => {
  const mine = (w) => { const g = Object.create(w); g.free = true; g.open = async (...a) => { const is = await w.open(...a); await w.p.evaluate(guards); return is; }; g.again = async (...a) => { const is = await w.again(...a); await w.p.evaluate(guards); return is; }; g.arrives = async (...a) => { const is = await w.arrives(...a); await w.p.evaluate(guards); return is; }; return g; };
  let there = false;
  return stories.flatMap(({ id, level, parts, only, ends = 'done' }) => {
    let was = null; const list = only.map((name) => { const p = parts.find(([is]) => is === name); if (!p) throw new Error(`${id} has no part "${name}": ${parts.map(([is]) => is).join(', ')}`); return p; });
    return [
      [`${id}: a new game at level ${level}`, 200, async (w) => {
        const g = mine(w); if (!there) { if (!(await g.open())) return; there = true; } await w.p.evaluate(clears, [level, GEAR]); await w.wait(700); if (!(await g.open())) return; await w.wait(1500);
        was = await w.p.evaluate(how, id); w.check('nothing of the main quest is done, and it is his to begin', was.open && !was.step && !was.done && !was.missions.length && was.level === level, JSON.stringify(was));
      }],
      ...list.map(([name, secs, run]) => [`${id}: ${name}`, secs, async (w) => { await run(mine(w)); const v = await w.p.evaluate(how, id); w.say('   so far:', JSON.stringify(v)); }]),
      [`${id}: how it ends`, 60, async (w) => { await w.wait(1500); const v = await w.p.evaluate(how, id); w.check(ends === 'done' ? 'it is played to its end' : `it rests at "${ends}" until a mission`, ends === 'done' ? v.done : v.step === ends, JSON.stringify(v)); w.check('without a mission', !v.missions.length, v.missions.join()); w.check('and it has paid', !was || v.xp > was.xp, was ? `level ${was.level} to ${v.level}, ${v.xp - was.xp} xp, ${v.coins - was.coins} coins` : ''); }],
    ];
  });
};
