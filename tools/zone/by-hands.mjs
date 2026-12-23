// A part of a mission in a walk (tools/walk.mjs): the one who plays it in its test plays it in the page, by real key events (tests/one/by-keys.ts), from the beat
// `from` until `to` begins ('end': until the mission is over). `hands`: the module that brings him; `new`: with no save, from the mission's first beat.
export const opens = (mission) => ['opens', 120, (w) => w.open(`?m=${mission}`)];
export const part = (mission, hands, from, to, secs) => [`${from} to ${to}`, secs + 60, async (w) => {
  if (!(await w.open(`?m=${mission}&at=${from}`))) return; const v = await w.until((q) => q.phase === 'on', 40); if (!w.check(`it opens at ${from}`, v.beat === from, `in ${v.beat} ${v.phase}`)) return;
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[hands]); let was = '', t = {}; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to && t.phase === 'on');
  while (Date.now() < end) { await w.wait(500); t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || t.phase === 'broken' || there()) break; }
  await w.p.evaluate(() => window.him.stop()); if (!w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`)) { w.say(`   he is in ${t.beat} ${t.phase} at ${t.at}, ${t.foes} enemies, health ${t.hp} %`); w.say('   it says:', await w.words(400)); }
}];
