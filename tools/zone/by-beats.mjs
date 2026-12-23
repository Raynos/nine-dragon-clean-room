// A part of a mission in a walk: he plays from the beat he stands in until `to` begins ('end': until the mission is over), at most so many seconds of the
// game. `again`: the page is closed first, and opened out of the save the part before has left.
const KEYS = 'tests/one/m10-keys.ts';
export const part = (mission, name, from, to, secs, again = true) => [name, secs, async (w) => {
  if (!again) { if (!(await w.open(undefined, 120))) return; const v = await w.until((q) => q.phase === 'on', 30); w.check(`he stands in ${from}`, v.beat === from, `in ${v.beat}`); }
  else {
    await w.p.evaluate((q) => { dispatchEvent(new Event('pagehide')); location.href = q; }, `?m=${mission}&mute=1`).catch(() => {}); await w.wait(500);
    const v = await w.until((q) => q.ready && q.phase === 'on', 60); if (!w.check(`opened again, he stands in ${from}`, v.beat === from, `in ${v.beat}, ${w.text(v)}`)) return;
  }
  await w.p.evaluate(async ([at, m]) => { window.him = (await import(at)).plays(m); }, [w.brings[KEYS], mission]); let was = '', t = {};
  const there = () => (to === 'end' ? t.over : t.beat === to && t.phase === 'on');
  for (;;) {
    await w.wait(500); t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); }
    if (t.broke || t.phase === 'broken' || there()) break; if (w.left() < 2) { w.say(`   he stands in ${t.beat} at ${t.at}, ${t.foes} enemies, line ${t.line}`); w.say('   it says:', await w.words(400)); break; }
  }
  await w.p.evaluate(() => window.him.stop()); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`); if (to !== 'end') await w.wait(1500);
}];
