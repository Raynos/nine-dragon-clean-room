// Down the Hanging Village's folded stair by keys, behind the arrow, as missions 15 and 16 send him: on 24 December 2026 every player who came down there hung on its landings, up to 100 s.
// Once from the steel door's ledge to the foot, then from each place where somebody hung. He runs straight at whatever the arrow shows and does nothing else: no leap, no step back.
const PAGE = '?city=city&new=1&stories=all&from=m16.ridge', /** the ledge before the steel door, and the height under the last flight */ LEDGE = [-174, 353.15, -167.4], FOOT = 335;
/** s in one place that count as hanging, and s that the whole stair may take */ const HANGS = 6, WHOLE = 120;
const HUNG = [[-175, 353.15, -162], [-174.6, 346, -159.8], [-176.4, 346.9, -161.7], [-174.6, 346.9, -162.1], [-175.7, 343.8, -156.2], [-176.9, 343.8, -156.5]];
const xyz = (v) => `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;

/** (in the page) where he is and what the arrow shows him; he can't be beaten here, for it is the way that is asked about */
const looks = () => { const o = window.one, f = o.game.fight.fighter, p = o.game.hero.pos, r = o.mmo.roads[0]; f.hp = f.maxHp; return { x: p.x, y: p.y, z: p.z, to: r ? { x: r.at.x, y: r.at.y, z: r.at.z } : null, says: r?.says ?? '', beat: o.visit.file.mine.live.get('beat')?.at.m16 ?? null }; };
/** (in the page) how far it is to something solid on eight sides of him, at the shin, the hip and the head, and who stands near him */
const bars = () => {
  const o = window.one, p = o.game.hero.pos, ph = o.game.fight.phys, rows = [];
  for (const up of [.2, .5, .9, 1.6]) rows.push(`${up}: ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * Math.PI / 4; for (let d = .1; d < 1.5; d += .1) if (ph.cast(p.x, p.y + up, p.z, Math.sin(a), 0, Math.cos(a), d)) return d.toFixed(1); return '-'; }).join(' ')}`);
  return `(from +z towards +x) ${rows.join(' | ')}`;
};
async function down(w, what, from, foot, most) {
  for (let n = 0; n < 8; n++) { await w.put([from[0], from[1] + .1, from[2]], 0, 2500); if (Math.abs((await w.is()).y - from[1]) < 1) break; }
  let v = await w.p.evaluate(looks), was = v, still = Date.now(), hung = 0, longest = 0; const begun = Date.now();
  while (v.y > foot && Date.now() - begun < most * 1000) {
    if (!v.to) await w.wait(300); else { const { to } = v; await w.e.walk(to.x, to.z, .3, 2, { flat: true, until: async () => { const n = await w.p.evaluate(looks); return !n.to || Math.hypot(n.to.x - to.x, n.to.y - to.y, n.to.z - to.z) > .4; } }); if (Math.hypot(v.x - to.x, v.z - to.z) < .3) await w.wait(150); }
    v = await w.p.evaluate(looks); const stands = (Date.now() - still) / 1000; longest = Math.max(longest, stands);
    if (Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) > 1) { was = v; still = Date.now(); hung = 0; } else if (stands > HANGS && !hung++) w.say(`   he hangs at ${xyz(v)}, the arrow at ${v.to ? xyz(v.to) : 'none'} ${v.says}\n      ${await w.p.evaluate(bars)}`);
  }
  w.check(`${what}: he comes down by the arrow and hangs nowhere`, v.y <= foot && longest <= HANGS, `${((Date.now() - begun) / 1000).toFixed(0)} s, longest in one place ${longest.toFixed(1)} s, now at ${xyz(v)}`);
}
export default [
  ['whole', 330, async (w) => { if (!(await w.open(PAGE))) return; await w.wait(3000); await down(w, 'the whole stair', LEDGE, FOOT, WHOLE); await down(w, 'the whole stair once more', LEDGE, FOOT, WHOLE); }],
  ['hung', 300, async (w) => { for (const at of HUNG) await down(w, `from ${at.join(' ')}`, at, at[1] - 4, 30); }],
];
