// Down the Hanging Village's folded stair by keys, behind the arrow, as missions 15 and 16 send him: on 24 December 2026 every player who came down there hung on its landings, up to 100 s.
// Once from the steel door's ledge to the foot, then from each place where somebody hung. He runs straight at whatever the arrow shows and does nothing else: no leap, no step back.
const PAGE = '?city=city&new=1&stories=all&from=m16.ridge', /** the ledge before the steel door, and the height under the last flight */ LEDGE = [-174, 353.15, -167.4], FOOT = 335, /** the narrow stair's head, under Engine Row */ SHELF = [-179.8, 400.06, -164.9];
/** s in one place that count as hanging, and s that the whole stair may take */ const HANGS = 6, WHOLE = 120;
const HUNG = [[-175, 353.15, -162], [-174.6, 346, -159.8], [-176.4, 346.9, -161.7], [-174.6, 346.9, -162.1], [-175.7, 343.8, -156.2], [-176.9, 343.8, -156.5]];
const xyz = (v) => `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;

/** (in the page) where he is and what the arrow shows him; he can't be beaten here, for it is the way that is asked about */
const looks = () => { const o = window.one, f = o.game.fight.fighter, p = o.game.hero.pos, r = o.mmo.roads[0]; f.hp = f.maxHp; return { x: p.x, y: p.y, z: p.z, st: `${o.game.hero.st}${o.game.hero.grounded ? '' : ' in the air'}`, to: r ? { x: r.at.x, y: r.at.y, z: r.at.z } : null, says: r?.says ?? '', beat: o.visit.file.mine.live.get('beat')?.at.m16 ?? null }; };
/** (in the page) how far it is to something solid on eight sides of him, at the shin, the hip and the head, and who stands near him */
const bars = () => {
  const o = window.one, p = o.game.hero.pos, ph = o.game.fight.phys, rows = [];
  for (const up of [.2, .5, .9, 1.6]) rows.push(`${up}: ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * Math.PI / 4; for (let d = .1; d < 1.5; d += .1) if (ph.cast(p.x, p.y + up, p.z, Math.sin(a), 0, Math.cos(a), d)) return d.toFixed(1); return '-'; }).join(' ')}`);
  return `(from +z towards +x) ${rows.join(' | ')}`;
};
/** `up`: he goes up it, till he is over `foot`. `dash`: he dashes on every flight and into every landing, as somebody in a hurry does */
async function down(w, what, from, foot, most, { up = false, dash = false } = {}) {
  const over = (v) => (up ? v.y >= foot : v.y <= foot); let fell = 0, held = null; const trail = [];
  for (let n = 0; n < 8; n++) { await w.put([from[0], from[1] + .1, from[2]], 0, 2500); if (Math.abs((await w.is()).y - from[1]) < 1) break; }
  let v = await w.p.evaluate(looks), was = v, still = Date.now(), hung = 0, longest = 0; const begun = Date.now();
  if (dash) held = setInterval(() => { w.p.keyboard.press('ShiftLeft', { delay: 60 }).catch(() => {}); }, 1100);
  while (!over(v) && Date.now() - begun < most * 1000) {
    if (!v.to) await w.wait(300); else { const { to } = v; await w.e.walk(to.x, to.z, .3, 2, { flat: true, until: async () => { const n = await w.p.evaluate(looks); return !n.to || Math.hypot(n.to.x - to.x, n.to.y - to.y, n.to.z - to.z) > .4; } }); if (Math.hypot(v.x - to.x, v.z - to.z) < .3) await w.wait(150); }
    const last = v; v = await w.p.evaluate(looks); if (Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z) > .2) trail.push(`${xyz(v)} ${v.st}`); if (last.y - v.y > 5) { fell++; w.say(`   he falls from ${xyz(last)} to ${xyz(v)}`); } const stands = (Date.now() - still) / 1000; longest = Math.max(longest, stands);
    if (Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) > 1) { was = v; still = Date.now(); hung = 0; } else if (stands > HANGS && !hung++) w.say(`   he hangs at ${xyz(v)} (${v.st}), before it ${trail.slice(-12).join(' | ')}; the arrow at ${v.to ? xyz(v.to) : 'none'} ${v.says}\n      ${await w.p.evaluate(bars)}`);
  }
  clearInterval(held); w.check(`${what}: he comes ${up ? 'up' : 'down'} by the arrow, hangs nowhere and doesn't fall`, over(v) && longest <= HANGS && !fell, `${((Date.now() - begun) / 1000).toFixed(0)} s, longest in one place ${longest.toFixed(1)} s, now at ${xyz(v)}`);
}
export default [
  ['whole', 330, async (w) => { if (!(await w.open(PAGE))) return; await w.wait(3000); await down(w, 'the whole stair', LEDGE, FOOT, WHOLE); await down(w, 'the whole stair once more', LEDGE, FOOT, WHOLE); }],
  ['hung', 300, async (w) => { for (const at of HUNG) await down(w, `from ${at.join(' ')}`, at, at[1] - 4, 30); }],
  // from the shelf under Engine Row down over the narrow stair, the gallery and the village's own, 65 m in all; then the same in a hurry
  ['long', 330, async (w) => { if (!(await w.open(PAGE))) return; await w.wait(3000); await down(w, 'from the shelf', SHELF, FOOT, 200); await down(w, 'from the gallery beside the Golden Carp', [-171.9, 362.55, -156.4], 350, 60); }],
  // up it, from the foot and from three landings: mission 20 waits at Engine Row
  ['up', 330, async (w) => { if (!(await w.open(PAGE.replace('m16.ridge', 'm20.street')))) return; await w.wait(3000); await down(w, 'up from the foot', [-174.1, 325, -156.1], 399.5, 220, { up: true }); for (const at of [[-175.3, 343.75, -156.1], [-175.1, 353.15, -162], [-177, 375, -164.9]]) await down(w, `up from ${at.join(' ')}`, at, at[1] + 6, 40, { up: true }); }],
  ['dash', 330, async (w) => { if (!(await w.open(PAGE))) return; await w.wait(3000); await down(w, 'from the shelf, with dashes', SHELF, FOOT, 200, { dash: true }); }],
];
