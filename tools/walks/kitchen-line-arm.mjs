// Kitchen Line's second half, the long tables, by keys: from the square along the walk to West Market and back, through both openings in the railing, round the
// terrace, and at its low wall, behind which lies a roof nobody gets up from again. The screen names two districts on the way and never a third.
export const save = 'after-mission-6', as = { level: 6, coins: 100 };
export const reads = [['src/districts/kitchen-line-arm/card.ts', "  id: 'kitchen-line-arm', partOf", "  open: true, id: 'kitchen-line-arm', partOf"]];

const Y = 250.2, KITCHEN = 'Kitchen Line', MARKET = 'West Market';
/** along the middle of the walk, from the square to West Market's road; and round the terrace between the tables */
const WAY = [[-184, 14], [-186.6, 25.3], [-189.5, 32.8], [-192.2, 40.3], [-195.1, 49.9], [-197.5, 59.6], [-199.9, 69], [-202, 77], [-205.1, 89.6]];
const TABLES = [[-186.6, 25.3], [-186.6, 30.7], [-187, 38], [-188.5, 44], [-189.3, 50], [-190.6, 57], [-189, 62.8], [-182.4, 77.4], [-191.3, 83.7]];
/** through each of the two openings to the first tables behind it (a row of stalls stands between them) */
const GAPS = [['the opening at z 60', [[-197.5, 59.6], [-193, 60], [-189.6, 61]]], ['the opening at z 77', [[-202, 77], [-197.4, 77], [-193.6, 75.7]]]];
/** at the low wall: where he runs from, and where to */
const LEAPS = [['the notch', [-176, 28.4], [-173, 19]], ['the north corner', [-172.5, 34], [-163, 28]], ['the valley, z 42', [-176, 43], [-164, 40]], ['the valley, z 66', [-181, 67], [-169, 64]], ['the south end', [-190, 84.5], [-188, 96]]];

const NOW = () => { const o = window.one, h = o.game.hero.pos; return { map: document.querySelector('.mmo-zone')?.textContent ?? '', x: h.x, y: h.y, z: h.z, dead: o.game.hero.dead }; };
/** W is held, and the lens turned to each point in turn. Gives back the names the round map has shown */
async function goes(w, what, points) {
  const maps = []; let v = null, stood = 0, longest = 0, where = ''; await w.p.keyboard.down('KeyW');
  for (const [x, z] of points) for (let near = Infinity, t = 0; near > 0.8 && t < 12; t += 0.1) {
    await w.p.evaluate(([a, b]) => { const g = window.one.game, h = g.hero.pos; g.cam.yaw = Math.atan2(h.x - a, h.z - b); }, [x, z]); await w.wait(100); const n = await w.p.evaluate(NOW); near = Math.hypot(n.x - x, n.z - z);
    stood = v && Math.hypot(n.x - v.x, n.z - v.z) < 0.1 ? stood + 0.1 : 0; if (stood > longest) { longest = stood; where = `${n.x.toFixed(1)}, ${n.z.toFixed(1)}`; } v = n; if (maps.at(-1) !== n.map) { maps.push(n.map); w.say(`   the map says ${n.map} at ${n.x.toFixed(1)}, ${n.z.toFixed(1)}`); }
  }
  await w.p.keyboard.up('KeyW'); const [x, z] = points.at(-1), off = Math.hypot(v.x - x, v.z - z);
  w.check(`${what}: he comes to the end`, off < 1.6 && v.y > 249.5, `${off.toFixed(1)} m from it, at ${v.x.toFixed(1)}, ${v.z.toFixed(1)}, y ${v.y.toFixed(2)}`); w.check(`${what}: nothing holds him for long`, longest < 1.5, `he stood ${longest.toFixed(1)} s${where ? ` at ${where}` : ''}`); return maps;
}
const names = (w, what, maps, want) => w.check(`${what}: the round map names`, JSON.stringify(maps) === JSON.stringify(want), maps.join(', '));

export default [
  ['open', 150, (w) => w.open()],
  ['to West Market', 80, async (w) => { await w.put([-184, Y, 12], w.SOUTH, 7000); names(w, 'south', await goes(w, 'south', WAY), [KITCHEN, MARKET]); }],
  ['and back', 80, async (w) => { await w.put([-205.1, Y, 91], w.NORTH, 7000); names(w, 'north', await goes(w, 'north', [...WAY].reverse()), [MARKET, KITCHEN]); }],
  ['tables', 90, async (w) => { await w.put([-184, Y, 14], w.SOUTH, 3000); names(w, 'round the tables', await goes(w, 'round the tables', TABLES), [KITCHEN]); }],
  ['gaps', 100, async (w) => { for (const [what, way] of GAPS) { const [[x, z]] = way; await w.put([x, Y, z - 1.5], w.SOUTH, 2000); await goes(w, `in by ${what}`, way); await goes(w, `out by ${what}`, [...way].reverse()); } }],
  ['wall', 120, async (w) => {
    for (const [what, [x, z], [a, b]] of LEAPS) {
      await w.put([x, Y, z], Math.atan2(a - x, b - z), 1200); await w.p.keyboard.down('KeyW'); await w.wait(250); await w.key('Space', 300); await w.wait(150); await w.key('Space', 300); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.wait(1200);
      const v = await w.p.evaluate(NOW); w.check(`the low wall holds a leap at ${what}`, v.y > 249.5 && !v.dead, `${v.x.toFixed(1)}, ${v.z.toFixed(1)}, y ${v.y.toFixed(2)}`);
    }
  }],
  ['closed here', 150, async (w) => {
    await w.put([-181.2, Y, 54.4], w.SOUTH, 200); for (let i = 0, hp = 0; i < 24; i++) { const v = await w.is(); if (v.hp !== hp) w.say('   his health:', w.text(v), JSON.stringify(await w.p.evaluate(() => { const { hero: { pos: p }, fight: { foes } } = window.one.game; return foes.map((f) => [f.name ?? f.kind.id, f.den ?? '', f.alive, +Math.hypot(f.pos.x - p.x, f.pos.y - p.y, f.pos.z - p.z).toFixed(1)]).filter((f) => f[3] < 30); }))); hp = v.hp; await w.wait(250); } const a = await w.is(); await w.open(); await w.wait(1500); const v = await w.is();
    w.check('whoever closed the page at the tables stands there again', /* (with the patrol on him he is put clear of them: keptAt in open/whereabouts.ts) */ Math.hypot(v.x - a.x, v.z - a.z) < (a.after ? 16 : 6) && v.y > 249.5, `${w.text(a)} and then ${w.text(v)}`);
  }],
];
