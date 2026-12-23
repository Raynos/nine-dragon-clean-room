// Mission 5, the gate on the bridge, by a stranger who goes only by the mark on the screen: he beats who stands in his way, walks straight at the mark, and presses what is offered.
// The mark stands on the lock, and behind the gate once that is open. (Until 23 December there was none, and he wandered about for three minutes.)
export const url = '?m=5&at=gate';
const ask = (w) => w.p.evaluate(() => { const o = window.one, p = o.playing, to = p?.to, h = o.game?.hero.pos; return { beat: o.run.beat?.id, phase: o.run.phase, lost: o.events.filter((e) => e.type === 'lost').length, to: to ? { x: to.x, z: to.z } : null, far: to && h ? Math.hypot(to.x - h.x, to.z - h.z) : null, asks: p?.prompt?.text ?? null, z: h?.z, shown: !!document.body.innerText.match(/\d+ m\b/) }; }).catch(() => null);
export default [['gate', 260, async (w) => {
  await w.open(); await w.until((q) => q.phase === 'on' && q.beat === 'gate', 60); const from = Date.now(); let q = null, lock = false, behind = false, shown = false, fought = 0;
  while (w.left() > 15) {
    q = await ask(w) ?? q; if (!q || q.phase !== 'on') { await w.wait(100); continue; } if (q.beat !== 'gate') break;
    lock ||= !!q.to && q.to.z > -10; behind ||= !!q.to && q.to.z < -13; shown ||= q.shown;
    const s = await w.e.see(); if (s?.men.length && !q.asks && fought < 90) { const r = await w.e.fight(4, () => false); fought += 4; w.say(`   health ${r.end} of ${r.max}`); continue; }
    if (q.asks) { await w.e.free(); await w.p.keyboard.down('KeyE'); const v = await w.until(async () => !(await ask(w))?.asks, 12); await w.p.keyboard.up('KeyE'); w.say(`   he held E for "${q.asks}", at z ${v.z?.toFixed(1)}`); continue; }
    if (q.to && q.far > 0.5) await w.e.walk(q.to.x, q.to.z, 0.5, 1.5, { until: async () => { const n = await ask(w); return !n || !!n.asks || n.beat !== 'gate'; } }); else await w.wait(200);
  }
  w.check('the mark stands on the lock first', lock); w.check('and then behind the gate', behind); w.check('the screen says how far it is', shown);
  w.check('he comes through by the mark alone', !!q && q.beat !== 'gate', `${q?.beat}, z ${q?.z?.toFixed(1)}, after ${((Date.now() - from) / 1000).toFixed(0)} s, lost ${q?.lost}`);
}]];
