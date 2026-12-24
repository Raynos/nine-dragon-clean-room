import { mission } from '../zone/mission-kit.mjs';
// Mission 14, Left Arm, in the city by real keys: the three counters, the ward without a sound, the hound, Doctor Lin, down to the breaker in the dark, the stool, the bags, and the
// second without signs. Every part begins from a save of its own where the one before it did not hold; the hound gets there first once, he is beaten once by Doctor Lin and once in
// the dark, and before Doctor Lin the page is opened again. tests/one/m14-hands.ts plays. No picture is drawn. Shut in the game until the missions before it are in the city.
const HANDS = 'tests/one/m14-hands.ts', STREET = [12.4, 334.86, -126.5], WARD = [4.2, 336.8, -116], WHITE = [-18.7, 344.5, -146.5];
const M = mission({ id: 'm14', hands: HANDS, begins: {
  'the counters': ['ring', null, STREET], 'counters to trail': ['ring', 'counters', STREET], 'trail to hound': ['blood', 'trail', WARD], 'the hound is faster': ['blood', 'hound', WHITE], 'hound to room': ['blood', 'hound', WHITE], 'opened again': ['lin', 'room', WHITE],
  'room to lin': ['lin', 'room', WHITE], 'beaten by Doctor Lin': ['lin', 'lin', WHITE], 'lin to round': ['lin', 'lin', WHITE], 'he meets the guards': ['breaker', 'round', WHITE], 'beaten in the dark': ['breaker', 'round', WHITE], 'round to bench': ['breaker', 'round', WHITE], 'bench to bags': ['hand', 'bench', WARD], 'bags to end': ['ward', 'bags', WARD],
} }), { story, plays } = M;
export const save = 'after-mission-6', url = M.page, brings = [HANDS];
const gone = (w) => w.p.evaluate(() => ({ beat: window.one.visit.file.mine.live.get('beat')?.at.m14 ?? null, hands: window.one.playing?.hands ?? null, amid: window.one.visit.file.mine.live.get('beat')?.at['m14 amid'] ?? null }));
/** (they wait for him down the street: he goes to them as he always does, and lays down his hands when the first is before him) */
const near = async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let v = await M.body(w); for (const end = Date.now() + 60_000; Date.now() < end && !v.near;) { await w.wait(150); v = await M.body(w); }
  await w.p.evaluate(() => { window.him.stop(); }); return v;
};
/** (from up on the steps nobody can strike him: he goes on until one of them is beside him, on the same floor) */
const beside = async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]);
  const is = () => w.p.evaluate(() => { const { fight, hero } = window.one.game; return fight.foes.some((f) => f.alive && !f.gone && f.awake && Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 3 && Math.abs(f.pos.y - hero.pos.y) < 0.8); });
  for (const end = Date.now() + 60_000; Date.now() < end && !(await is());) await w.wait(100); await w.p.evaluate(() => { window.him.stop(); });
};
const [, , struck] = M.beaten('beaten in the dark', 150, beside);
const meets = ['he meets the guards', 90, async (w) => {
  const v = await near(w), s = await story(w); w.check('on his way down the guards come at him', v.near > 0 && s.beat === 'round', `${JSON.stringify(v)} ${JSON.stringify(s)}`);
}];
export default M.parts([
  ['the counters', 120, async (w) => {
    const v = await w.until((q) => /three counters/.test(q.use ?? ''), 40); if (!w.check('he can ask at the three counters', /three counters/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); let s = await story(w); for (const end = Date.now() + 45_000; Date.now() < end && !(s.beat === 'counters' && !s.plays && !s.black);) { await w.wait(300); s = await story(w); } w.check('it begins where he stands, and nothing was loaded', s.beat === 'counters' && s.step === 'ring' && !s.plays, `${JSON.stringify(s)} ${w.text(await w.is())}`);
  }],
  plays('counters', 'trail', 150), plays('trail', 'hound', 170),
  ['the hound is faster', 120, async (w) => {
    let g = await gone(w); for (const end = Date.now() + 40_000; Date.now() < end && !(g.beat === 'hound' && g.hands === 'walk');) { await w.wait(200); g = await gone(w); } const at = await w.is(); if (!w.check('he stands in the corridor', g.beat === 'hound' && g.hands === 'walk', `${JSON.stringify(g)} ${w.text(at)}`)) return;
    /* (he does nothing: it gets to the door before him) */ await w.p.keyboard.down('KeyW'); await w.wait(1500); await w.p.keyboard.up('KeyW'); let lost = false; for (const end = Date.now() + 40_000; Date.now() < end && !lost;) { await w.wait(100); g = await gone(w); lost = g.hands !== 'walk'; } if (!w.check('the hound is at the door before him, and that is lost', lost, JSON.stringify(g))) return;
    for (const end = Date.now() + 45_000; Date.now() < end && g.hands !== 'walk';) { await w.wait(200); g = await gone(w); } const s = await story(w), v = await w.is(); w.check('he begins the corridor again, at the same step', g.beat === 'hound' && g.hands === 'walk' && s.step === 'blood' && Math.hypot(v.x - at.x, v.z - at.z) < 4, `${JSON.stringify(s)} ${w.text(v)}`);
  }],
  plays('hound', 'room', 150), M.again('opened again'), plays('room', 'lin', 60), M.beaten('beaten by Doctor Lin'), plays('lin', 'round', 300), meets, ['beaten in the dark', 150, async (w) => { await beside(w); await struck(w); }], plays('round', 'bench', 240), plays('bench', 'bags', 120), plays('bags', 'end', 150), M.ends(),
]);
