import { mission } from '../zone/mission-kit.mjs';
// Mission 6, One More Cut, lost once in every fight and won after it, by real keys; and the page opened again in the middle of the falling house. Every part has a save of its own.
// The men up here wait until he comes to them, so his hands (tests/one/m6-keys.ts) play until somebody is near him; then they rest, he goes down, and they play that beat to its end.
// In the doorway nobody dies: whoever misses too many of Zhen's blows is told "Again, then. Quickly.", and it begins anew by itself. In the aisle nobody fights him: a few steps in he stands
// still until the seats or the bar have him.
const HANDS = 'tests/one/m6-keys.ts', DOOR = [171.9, 192.1, 51.2], ROOF = [174.1, 242.1, 41.9], NAMES = { exchange: ['exchange', ROOF, 'free'], free: ['one-try', ROOF, 'cart'], corridor: ['corridor', DOOR, 'one-stair'], 'one-stair': ['one-stair', DOOR, 'old-floors'], theatre: ['theatre', DOOR, 'c8'], well: ['well', DOOR, 'corridor'] };
const M = mission({ id: 'm6', hands: HANDS, begins: Object.fromEntries(Object.entries(NAMES).map(([beat, [step, at]]) => [beat, [step, beat, at]])) }), { story, body } = M;
const hands = (w, go) => w.p.evaluate(async ([at, on]) => { if (on) window.him = (await import(at)).plays(); else window.him?.stop(); }, [w.brings[HANDS], go]);
const till = async (w, yes, secs, each = async () => {}) => { const end = Date.now() + secs * 1000; let v = await body(w); while (!yes(v) && Date.now() < end) { await each(); await w.wait(80); v = await body(w); } return v; };
/** he is there, his hands are his, and it isn't dark */ const free = async (w, secs) => { const end = Date.now() + secs * 1000; let s = await story(w), v = await body(w); while ((s.black || s.plays || !s.beat || v.down) && Date.now() < end) { await w.wait(200); s = await story(w); v = await body(w); } return { s, v }; };
const lost = (beat, falls) => [`${beat} lost`, 400, async (w) => {
  if (!(await M.from(w, beat))) return; const [step, , next] = NAMES[beat], was = Date.now(); if (!(await falls(w))) return;
  const { s, v } = await free(w, 60); if (!w.check('he is up again, at the same beat', s.beat === beat && s.step === step && !v.down && v.hp > 1, `after ${((Date.now() - was) / 1000).toFixed(0)} s ${JSON.stringify(s)} ${JSON.stringify(v)} ${w.text(await w.is())}`)) return;
  await M.plays(beat, next, 260)[2](w);
}];
const struck = async (w) => {
  await hands(w, true); let v = await till(w, (q) => q.near > 0, 110); await hands(w, false); if (!w.check('somebody fights him', v.near > 0, `${JSON.stringify(v)} ${w.text(await w.is())}`)) return false;
  v = await till(w, (q) => q.down, 60, () => w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive) f.hp = Math.min(f.hp, 1); })); return w.check('he is struck down', v.down, JSON.stringify(v));
};
const again = async (w) => {
  const tries = () => w.p.evaluate(() => window.one.playing?.fight?.step?.lostTries ?? 0), end = Date.now() + 90_000; let n = await tries(); while (!n && Date.now() < end) { await w.wait(200); n = await tries(); } return w.check('whoever stops none of her blows begins again', n > 0, `${n} ${w.text(await w.is())}`);
};
const steel = async (w) => {
  const { s } = await free(w, 40); if (!w.check('he stands in the aisle', s.beat === 'theatre' && !s.plays, JSON.stringify(s))) return false;
  await w.p.keyboard.down('KeyW'); await w.wait(1500); await w.p.keyboard.up('KeyW'); const end = Date.now() + 100_000; let q = await story(w); while (!q.black && !(await body(w)).down && Date.now() < end) { await w.wait(200); q = await story(w); } return w.check('whoever stands still there has lost', !!q.black || (await body(w)).down, `${JSON.stringify(q)} ${w.text(await w.is())}`);
};
export const save = 'after-mission-6', url = M.page, brings = [HANDS], opens = ['red-door'];
export default [
  lost('exchange', again), lost('free', struck), lost('corridor', struck), lost('one-stair', struck), lost('theatre', steel),
  ['opened again in the well', 300, async (w) => { if (!(await M.from(w, 'well'))) return; await M.again('opened again')[2](w); await M.plays('well', 'corridor', 150)[2](w); }],
];
