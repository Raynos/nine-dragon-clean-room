// Whoever closes the page in the middle of a fight, as one does on a phone, comes back a few steps from it and not at the stop he had travelled by; and in the
// first second after a journey he comes back where it has brought him.
export const save = 'after-mission-6', as = { level: 6, coins: 300 };

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const back = async (w, what, was, most) => {
  if (!(await w.open('?city'))) return; await w.wait(500); const v = await w.is(), d = apart(v, was); w.check(`${what}: he stands by it again`, d <= most && v.hp > 0, `${d.toFixed(1)} m off; was ${w.text(was)}; is ${w.text(v)}`);
  await w.wait(1500); const then = await w.is(); w.check(`${what}: on firm floor`, Math.abs(then.y - v.y) < 1.5 && then.hp > 0, w.text(then));
};

export default [
  ['fight', 130, async (w) => {
    if (!(await w.arrives('the-well/stop'))) return; const stop = await w.is();
    const from = await w.p.evaluate(() => { const { fight } = window.one.game, m = fight.dens.live.get('the-well.toll')?.den.foes[0].at; if (!m) return null; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, p = fight.nav.nearest({ x: m.x + Math.sin(a) * 9, y: m.y, z: m.z + Math.cos(a) * 9 }, 1); if (p && Math.hypot(p.x - m.x, p.z - m.z) < 11 && Math.abs(p.y - m.y) < 1.5 && fight.nav.lineClear(p, m)) return { at: [p.x, p.y, p.z], facing: a + Math.PI, to: [m.x, m.z] }; } return null; });
    if (!w.check('there is a place before the toll men', from)) return; await w.put(from.at, from.facing, 300);
    const fights = () => w.p.evaluate(() => window.one.game.fight.fighting); await w.e.walk(from.to[0], from.to[1], 1.5, 8, { until: fights }); await w.wait(2500);
    const was = await w.is(), awake = await fights(); w.check('they are awake', awake, w.text(was)); w.say(`   ${apart(was, stop).toFixed(0)} m from the stop he came by`); await back(w, 'closed in the fight', was, 26);
  }],
  ['journey', 90, async (w) => {
    if (!(await w.arrives('station-road/travel'))) return; const was = await w.is(); await back(w, 'closed as soon as he had come', was, 3);
  }],
];
