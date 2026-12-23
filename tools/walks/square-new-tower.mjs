// On foot over the bridge between the New Tower and Dragon Gate Square, both ways, with W held: the round map, the large title and the tracker change with
// the district, never name a third one, and he is never stopped. Then to the Drowned Market by a click on the city map.
export const save = 'after-mission-6';

/** what the screen says of the place, and where he is */
const NOW = () => { const o = window.one, h = o.game.hero.pos, t = document.querySelector('.mmo-toast'); return { map: document.querySelector('.mmo-zone')?.textContent ?? '', title: t?.classList.contains('on') && t.classList.contains('zone') ? t.innerText.replace(/\s+/g, ' ') : '', track: document.querySelector('.mmo-track')?.innerText.replace(/\s+/g, ' ').slice(0, 90) ?? '', x: h.x, y: h.y, z: h.z, veiled: !!o.veiled }; };
/** W held and the lens turned to each point in turn; every change of what the screen says is written down */
async function goes(w, points, names) {
  const maps = [], titles = []; let was = '', v = null, near = Infinity, stood = 0, longest = 0; await w.p.keyboard.down('KeyW'); const from = Date.now();
  for (const [i, [x, z]] of points.entries()) for (near = Infinity; near > (i === points.length - 1 ? 1.6 : 0.7) && Date.now() - from < 30_000;) {
    await w.p.evaluate(([a, b]) => { const g = window.one.game, h = g.hero.pos; g.cam.yaw = Math.atan2(h.x - a, h.z - b); }, [x, z]); await w.wait(100); const n = await w.p.evaluate(NOW); near = Math.hypot(n.x - x, n.z - z);
    stood = v && Math.hypot(n.x - v.x, n.z - v.z) < 0.1 ? stood + 0.1 : 0; longest = Math.max(longest, stood); v = n; if (maps.at(-1) !== n.map) maps.push(n.map); if (n.title && titles.at(-1) !== n.title) titles.push(n.title);
    const is = [n.map, n.title, n.track.replace(/\d+ m\b/g, '')].join(' | '); if (is !== was) { was = is; w.say(`   ${((Date.now() - from) / 1000).toFixed(1)} s at ${n.x.toFixed(1)}, ${n.z.toFixed(1)}: ${n.map} | ${n.title} | ${n.track}`); }
  }
  await w.p.keyboard.up('KeyW'); const last = v; /* (who was there a moment ago is told the name only after 6 s) */ for (const end = Date.now() + 12_000; Date.now() < end && !titles.at(-1)?.startsWith(names[1]);) { await w.wait(200); const n = await w.p.evaluate(NOW); if (n.title && titles.at(-1) !== n.title) titles.push(n.title); } v = last;
  w.check('he comes to the other end', near <= 1.6, `${near.toFixed(1)} m from it, ${v.x.toFixed(1)}, ${v.z.toFixed(1)}`); w.check('nothing stops him on the way', longest < 0.8, `he stood ${longest.toFixed(1)} s`);
  w.check('the round map names the two districts, once each', JSON.stringify(maps) === JSON.stringify(names), maps.join(', ')); w.check('the large title names the new district, and only that', /* (that of the district he was put into may still stand there as he sets out) */ titles.filter((t, i) => i || !t.startsWith(names[0])).length === 1 && titles.at(-1).startsWith(names[1]), titles.join(', ') || 'none came');
}
const TOWER = 'The New Tower', SQUARE = 'Dragon Gate Square', /* (along the slab, and between the end of its railing and the slanted house, where 1.3 m are left) */ WAY = [[60, 143.6], [52, 143.6], [46, 145.6], [42, 148], [38, 150.4], [35.2, 151.2], [32.4, 149.6], [30.6, 147], [26, 146.2]];

export default [
  ['open', 120, (w) => w.open()],
  ['to the square', 60, async (w) => { await w.put([62, 250.1, 143.6], w.WEST, 8000); await goes(w, WAY, [TOWER, SQUARE]); }],
  ['and back', 60, async (w) => { await w.wait(8000); await goes(w, [...WAY].reverse(), [SQUARE, TOWER]); }],
  ['map', 90, async (w) => {
    /* (one travels from a stop) */ if (!(await w.arrives('dragon-gate/stop'))) return; await w.wait(1500); await w.key('KeyM'); await w.wait(900); await w.p.evaluate(() => { const m = window.one.hud.map; m.wide(true); m.city.at = 'drowned-market'; }); await w.wait(900);
    const words = await w.p.evaluate(() => [...document.querySelectorAll('.mmo-city button')].filter((b) => b.getBoundingClientRect().width).map((b) => b.textContent.trim())), to = words.find((t) => /Drowned/.test(t)); if (!w.check('the card of the Drowned Market has a button to go there', !!to, words.join(' | '))) return;
    await w.press(to); const v = await w.until((q) => q.ready && q.y < 130, 60); w.check('one click takes him there', v.ready && v.y < 130, w.text(v)); await w.wait(1500);
    const a = await w.is(); await w.p.keyboard.down('KeyS'); await w.wait(1500); await w.p.keyboard.up('KeyS'); const b = await w.is(); w.check('and he walks there by himself', Math.hypot(a.x - b.x, a.z - b.z) > 1, w.text(b)); const n = await w.p.evaluate(NOW); w.check('the round map says where he is', /Drowned Market/.test(n.map), n.map);
  }],
];
