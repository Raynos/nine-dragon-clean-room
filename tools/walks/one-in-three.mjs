// The fights of missions 10 and 17 by real keys, played by somebody new who misses about one sign in three: Master Lo, the three parts with Zhen, the dance, the rank on the footbridge, and
// General Mok's three rounds. The missions' own walks (the-gate.mjs, the-cut.mjs) go through with a sure hand; this one asks whether the fights are fair. Each is played three times
// from its own save, with other luck, and holds if he gets through within three goes at every beat of it, two times in three.
const HANDS = { m10: 'tests/one/m10-hands.ts', m17: 'tests/one/m17-hands.ts' }, NEW = { m10: 'new', m17: 'fresh' }, GOES = 3, RUNS = 3;
export const save = 'night-market', brings = Object.values(HANDS);
const fight = (name, id, step, beat, to, stand, secs) => [name, RUNS * (secs + 45), async (w) => {
  const all = [];
  for (let run = 0; run < RUNS; run++) {
    if (!(await w.open(`?city=city&stories=all&from=${id}.${step}.${beat}&stand=${stand.join(',')}`))) return;
    await w.p.evaluate(async ([at, as, seed]) => { window.him = (await import(at)).plays(as, seed); }, [w.brings[HANDS[id]], NEW[id], run * 100]);
    let t = {}, most = 0; for (const end = Date.now() + secs * 1000; Date.now() < end && !t.over && t.beat !== to && !t.broke && most <= GOES;) { await w.wait(500); t = await w.p.evaluate(() => window.him.told()); most = Math.max(0, ...Object.values(t.tries)); }
    await w.p.evaluate(() => window.him.stop()); const won = (t.over || t.beat === to) && most <= GOES; all.push(won); w.say(`   ${name}, run ${run + 1}: ${won ? 'through' : 'NOT through'}, health ${t.hp} %, tries ${JSON.stringify(t.tries)}, s ${JSON.stringify(t.took)}${t.broke ? ` ${t.broke}` : ''}`);
  }
  const n = all.filter(Boolean).length; w.check(`${name}: through within ${GOES} goes, two times in three`, n * 3 >= RUNS * 2, `${n} of ${RUNS}`);
}];
const LO = [-65, 65.1, 83], YARD = [-65, 65.1, 99], HALL = [168, 412.1, -123.8], BRIDGE = [229.8, 421.7, -120], LAWN = [238.1, 421.7, -64.1];
export default [
  fight('Master Lo', 'm10', 'lo', 'lo', 'yard', LO, 330), fight('Zhen, a wall', 'm10', 'wall', 'wall', 'pump', YARD, 240), fight('Zhen, the pump to her cheek', 'm10', 'pump', 'pump', 'under', YARD, 260),
  fight('the dance', 'm17', 'dance', 'hold', 'chair', HALL, 300), fight('the rank', 'm17', 'cells', 'footbridge', 'before', BRIDGE, 200), fight('General Mok, the cut and the draw', 'm17', 'mok', 'cut', 'break', LAWN, 330), fight('General Mok, hers', 'm17', 'mok', 'hers', 'stamp', LAWN, 150),
];
