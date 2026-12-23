// Mission 7, Six Hundred and Eleven. It is still shut in the game; ?m=7 opens it. Who plays: tests/one/m7-keys.ts, by real key events.
//   whole      from its first beat to its last in one go
//   street     from Stair Street, by the way he goes after mission 6 (only since the mission is open)
//   forty      begun at `forty`, closed there and opened again out of its own save; on to the glide
//   frame      the same at `frame`, to the mission's end, and what comes after it
//   winchman   his fight by the player who sees only the screen (up to four fights): it should take 60 to 90 s
const KEYS = 'tests/one/m7-keys.ts';
export const save = 'after-mission-6', brings = [KEYS], url = '?m=7&at=book';

/** he plays until `to` begins, or the mission is over ('end') */
const plays = async (w, to) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[KEYS]); let was = '', t = {}, last = 0, n = 0, said = ''; const there = () => (to === 'end' ? t.over : t.beat === to && t.phase === 'on');
  for (;;) {
    await w.wait(500); t = (await w.p.evaluate(() => window.him?.told()).catch(() => null)) ?? { gone: true }; if (t.gone) break; const now = `${t.mission} ${t.beat}`;
    if (now !== was || n - last >= 20) { was = now; last = n; w.say(`   ${now} (${t.phase}): at ${t.at}, health ${t.hp}${t.foes ? `, ${t.foes}` : ''}${t.events.length ? `, ${t.events.join(', ')}` : ''}`); } if (t.said && t.said !== said) { said = t.said; w.say(`      ${said}`); } n++;
    if (t.broke || t.phase === 'broken' || there()) break; if (w.left() < 25) { w.say('   he is stuck; it says:', await w.words(500)); break; }
  }
  await w.p.evaluate(() => window.him?.stop()).catch(() => {}); return w.check(`by keys to ${to === 'end' ? 'the end' : to}`, there() && !t.broke, `${JSON.stringify(t.took)} ${t.broke ?? ''}`);
};
/** closed at that beat, and opened again out of its own save */
const reopened = async (w, beat) => {
  await w.open(`?m=7&at=${beat}`); let v = await w.until((q) => q.phase === 'on' && q.beat === beat, 40); if (!w.check(`he stands in ${beat}`, v.beat === beat, w.text(v))) return false; await w.wait(2500);
  await w.open('?m=7'); v = await w.until((q) => q.ready && q.phase === 'on', 40); return w.check(`opened again, he stands in ${beat}`, v.beat === beat, `in ${v.beat}, ${w.text(v)}`);
};
const after = async (w) => { for (let i = 0; i < 5; i++) { await w.wait(3000); const v = await w.is(); w.say(`   after the end: ${v.city ? 'in the city, ' : ''}${w.text(v)}. It says:`, await w.words(260)); } };

export default [
  ['opens', 100, (w) => w.open()],
  ['whole', 1150, async (w) => { if (await plays(w, 'end')) await after(w); }],
  ['street', 200, async (w) => {
    await w.open('?city=stair-street'); const offers = (q) => /Six Hundred/.test(q.use ?? ''); let v = await w.until(offers, 5); if (!w.check('where mission 6 has left him it offers the mission', offers(v), w.text(v))) return;
    const at = { x: v.x, z: v.z }; await w.p.keyboard.down('KeyS'); await w.wait(1200); await w.p.keyboard.up('KeyS'); v = await w.is(); w.say('   he steps off:', w.text(v)); await w.e.walk(at.x, at.z, 0.8, 20); v = await w.until(offers, 5); if (!w.check('he comes back, and it offers it again', offers(v), w.text(v))) return;
    await w.key('KeyE', 90); const q = await w.until((x) => x.ready && x.beat === 'book' && x.phase === 'on', 60); w.check('it begins', q.beat === 'book', `in ${q.beat}, ${w.text(q)}`); if (q.beat === 'book') await plays(w, 'slabs');
  }],
  ['forty', 420, async (w) => { if (await reopened(w, 'forty')) await plays(w, 'glide'); }],
  ['frame', 420, async (w) => { if (await reopened(w, 'frame') && await plays(w, 'end')) await after(w); }],
  ['winchman', 540, async (w) => {
    const ask = () => w.p.evaluate(() => { const o = window.one, to = o.playing?.to; return { beat: o.run.beat?.id, phase: o.run.phase, lost: o.events.some((e) => e.type === 'lost'), use: o.playing?.use?.()?.word ?? null, to: to ? { x: to.x, z: to.z } : null, foes: o.game?.fight.foes.filter((f) => f.alive).map((f) => `${f.kind.id} ${Math.round(f.hp)} of ${Math.round(f.maxHp)}`).join() }; }); const tries = [];
    for (let i = 0; i < 4 && w.left() > 130; i++) {
      await w.open('?m=7&at=winchman'); await w.until((q) => q.phase === 'on' && q.beat === 'winchman', 40); const one = { secs: 0, low: 1e9, blows: 0, answers: 0, by: {} }; let q = await ask(), how = 'not decided', end = 0; const from = Date.now();
      while (Date.now() - from < 120_000) {
        q = await ask().catch(() => q); if (q.lost) { how = 'lost'; break; } if (q.beat !== 'winchman') { how = 'won'; break; } if (q.phase !== 'on') { await w.wait(100); continue; }
        const s = await w.e.see(); if (s?.men.length || s?.signs.length) { const r = await w.e.fight(4); one.secs += r.secs; if (r.low > 0) one.low = Math.min(one.low, r.low); one.blows += r.blows; one.answers += r.answers; for (const [k, h] of Object.entries(r.by)) one.by[k] = (one.by[k] ?? 0) + h; end = s.hp; continue; }
        if (q.use) await w.key('KeyE', 90); else if (q.to && s && Math.hypot(q.to.x - s.x, q.to.z - s.z) > 0.6) await w.e.walk(q.to.x, q.to.z, 0.5, 2, { until: async () => (await w.e.see())?.men.length > 0 }); else { await w.e.turn(0.4); await w.wait(150); }
      }
      tries.push({ how, secs: Math.round(one.secs) }); w.say(`   try ${i + 1}: ${how}, fighting ${one.secs.toFixed(0)} s, health at its lowest ${one.low}, ${end} near the end, struck ${one.blows}, answered ${one.answers}, hurt by ${JSON.stringify(one.by)}${how === 'won' ? '' : `, ${q.foes}`}`);
    }
    const won = tries.filter((t) => t.how === 'won'); w.check('the fair player beats the winchman, in 60 to 90 s', won.length * 2 > tries.length && won.every((t) => t.secs >= 60 && t.secs <= 90), tries.map((t) => `${t.how} ${t.secs} s`).join(', '));
  }],
];
