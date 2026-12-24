import { mission } from '../zone/mission-kit.mjs';
// Mission 18, Quiet, lost once wherever it can be lost and won after it, by real keys; and the page opened again on floor forty. Every part has a save of its own.
// At the gate he walks up to the two men from the front and is seen. On the landings his hands (tests/one/m18-keys.ts) rest as soon as somebody is near, until he goes down.
const HANDS = 'tests/one/m18-keys.ts', GATE = [55.4, 250.1, 143.4], NEXT = { door: 'climb', loud: 'door-talk', softly: 'bottles', bottles: 'edge', edge: 'knock', 'door-talk': 'softly' };
const M = mission({ id: 'm18', hands: HANDS, begins: Object.fromEntries(Object.keys(NEXT).map((beat) => [beat, ['forty', beat, GATE]])) }), { story, body } = M;
const hands = (w, go) => w.p.evaluate(async ([at, on]) => { if (on) window.him = (await import(at)).plays(); else window.him?.stop(); }, [w.brings[HANDS], go]);
const till = async (w, yes, secs, each = async () => {}) => { const end = Date.now() + secs * 1000; let v = await body(w); while (!yes(v) && Date.now() < end) { await each(); await w.wait(80); v = await body(w); } return v; };
/** he is there, his hands are his, and it isn't dark */ const free = async (w, secs) => { const end = Date.now() + secs * 1000; let s = await story(w), v = await body(w); while ((s.black || s.plays || !s.beat || v.down) && Date.now() < end) { await w.wait(200); s = await story(w); v = await body(w); } return { s, v }; };
/** the beat that is on is another one than before: it began anew */ const lost = (beat, falls) => [`${beat} lost`, 700, async (w) => {
  if (!(await M.from(w, beat))) return; await free(w, 60); if (!(await falls(w))) return; const { s, v } = await free(w, 60);
  if (!w.check('he is up again, at the same beat', s.beat === beat && !v.down && v.hp > 1, `${JSON.stringify(s)} ${JSON.stringify(v)} ${w.text(await w.is())}`)) return; await M.plays(beat, NEXT[beat], 400)[2](w);
}];
const struck = async (w) => {
  await hands(w, true); let v = await till(w, (q) => q.near > 0, 60); await hands(w, false); if (!w.check('somebody fights him', v.near > 0, `${JSON.stringify(v)} ${w.text(await w.is())}`)) return false;
  v = await till(w, (q) => q.down, 60, () => w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive) f.hp = Math.min(f.hp, 1); })); return w.check('he is struck down', v.down, JSON.stringify(v));
};
const seen = async (w) => {
  const found = () => w.p.evaluate(() => !!window.one.playing?.fight?.hush?.found); let is = false; await w.p.keyboard.down('KeyW'); for (const end = Date.now() + 40_000; !is && Date.now() < end;) { await w.wait(60); is = await found(); } await w.p.keyboard.up('KeyW'); if (!w.check('they see whoever comes from the front', is, w.text(await w.is()))) return false; await w.wait(1500); return true;
};
export const save = 'after-mission-6', url = M.page, brings = [HANDS], opens = ['new-tower'];
export default [
  lost('door', seen), lost('loud', struck), lost('softly', struck), lost('bottles', struck), lost('edge', struck),
  ['opened again on floor forty', 300, async (w) => { if (!(await M.from(w, 'door-talk'))) return; await M.again('opened again')[2](w); await M.plays('door-talk', 'softly', 90)[2](w); }],
];
