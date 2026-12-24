// Loses every fight of a mission once, on purpose, in the middle of that mission's own walk: for tools/walks/<walk>-lost.mjs. The walk itself is not changed: each of its waits
// also looks whether an enemy is awake beside him in a beat that has not been lost yet. If so the player's hands stop, he has one health left, and it is waited for the blow.
// Then he must be up again in the same beat, seen where he is, with an enemy awake before him, or after 8 s one who waits within 30 m; and the walk's own player goes on and has to win.
//   export default loses(walk.default, { id: 'm4', hands: 'tests/one/m4-hands.ts', plays: 'plays4' });     not: ['kang']   beats where a loss is something else
const /** m */ NEAR = 9, /** s until somebody has struck him */ STRUCK = 45, /** s until he is back */ BACK = 30;
export function loses(parts, { id, hands, plays, not = [] }) {
  const done = new Set(not), said = [];
  const is = (w) => w.p.evaluate((id) => {
    const o = window.one, g = o?.game; if (!g || !o.visit) return null; const h = g.hero.pos, f = g.fight, him = g.him?.group.position, p = o.playing;
    const foes = f.foes.filter((x) => x.alive && x.awake && !x.yielded && !x.gone).map((x) => ({ id: String(x.name ?? x.id), d: +Math.hypot(x.pos.x - h.x, x.pos.y - h.y, x.pos.z - h.z).toFixed(1) })).sort((a, b) => a.d - b.d);
    return {
      beat: o.visit.file.mine.live.get('beat')?.at[id] ?? null, on: !!window.him && !!p, free: !!p && (p.hands ?? 'all') !== 'none' && !o.words?.talking && !o.veiled && p.black !== true, other: window.__lost !== undefined && p !== window.__lost,
      down: !!f.fighter.down || !!g.hero.dead, shield: !!f.shield, hp: Math.round(f.fighter.hp), most: Math.round(f.fighter.maxHp), at: [h.x, h.y, h.z].map((v) => +v.toFixed(1)), off: him && !g.filmed ? +Math.hypot(him.x - h.x, him.y - h.y, him.z - h.z).toFixed(1) : 0, foes: foes.slice(0, 4), /* (some wake only when he comes near: The Door's wardrobe) */ wait: f.foes.filter((x) => x.alive && !x.awake && !x.yielded && !x.gone && Math.hypot(x.pos.x - h.x, x.pos.y - h.y, x.pos.z - h.z) < 30).length,
    };
  }, id).catch(() => null);
  const once = async (w, v) => {
    const { beat } = v; done.add(beat); await w.p.evaluate(() => { window.him.stop(); window.__lost = window.one.playing; }); const from = Date.now(); let q = v, end = from + STRUCK * 1000;
    while (Date.now() < end) { await w.p.evaluate(() => { const { fighter } = window.one.game.fight; if (!fighter.down && fighter.hp > 1) fighter.hp = 1; }); await w.wait(100); q = (await is(w)) ?? q; if (q.down || q.other || q.beat !== beat) break; }
    if (!q.down && !(q.other && q.beat === beat)) {
      w.say(`   LOSE ${beat}: nobody has struck him down in ${((Date.now() - from) / 1000).toFixed(0)} s, ${JSON.stringify(q)}`); said.push(`${beat} not lost`); await w.p.evaluate(() => { const { fighter } = window.one.game.fight; fighter.hp = fighter.maxHp; });
    } else {
      const fell = Date.now(), back = () => q.free && !q.down && q.hp > 1 && (q.foes.length > 0 || (q.wait > 0 && Date.now() - fell > 8000)); end = fell + BACK * 1000; do { await w.wait(200); q = (await is(w)) ?? q; } while (Date.now() < end && !back());
      w.check(`lost in ${beat}, he is up again and has somebody before him`, back(), `after ${((Date.now() - fell) / 1000).toFixed(1)} s, ${JSON.stringify(q)}`); const /* m, at each tenth of a second */ off = [q.off]; for (let i = 0; i < 10; i++) { await w.wait(100); off.push((await is(w))?.off ?? 99); } w.check('and his body is drawn where he is within a second', off.slice(-3).every((d) => d < 3), `${off.join(', ')} m off`); said.push(`${beat} ${back() ? 'lost and back' : 'NOT BACK'}`);
    }
    await w.p.evaluate(async ({ at, plays }) => { delete window.__lost; window.him = (await import(at))[plays](); }, { at: w.brings[hands], plays });
  };
  return [...parts.map(([name, secs, play]) => [name, secs + 180, async (w) => {
    let busy = false;
    const wait = async (ms) => { await w.wait(ms); if (busy) return; busy = true; try { const v = await is(w); if (v?.on && v.free && !v.shield && !v.down && v.beat && !done.has(v.beat) && v.foes[0]?.d < NEAR) await once(w, v); } finally { busy = false; } };
    await play(Object.create(w, { wait: { writable: true, value: wait } }));
  }]), ['what was lost', 20, async (w) => { w.check('some fight was lost on purpose', said.some((s) => / lost and back| NOT BACK/.test(s)), said.join(', ') || 'none: nobody came'); }]];
}
