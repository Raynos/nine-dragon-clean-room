// The Night Market from the air and from its galleries, by keys: one flight under the lanterns and the silk dragon, over the kitchens' street, in which nothing but a wall or a column may stop him;
// down on two of the galleries, to and fro on them and over their rails; and the kitchens' street on foot from north to south.
export const url = '?city=city&dev=1'; // This walk exercises G flight.
export const save = 'after-mission-6', as = { level: 9 };
const DOWN = 226, FLOWN = [[1, 240, 139], [-24, 238, 128], [-24, 237, 86], [-24, 238, 128], [1, 240, 139], [26, 238, 118], [26, 237, 90]];
const now = (w) => w.p.evaluate(() => { const { hero: h, cam } = window.one.game, v = h.vel ?? { x: 0, y: 0, z: 0 }; return { x: h.pos.x, y: h.pos.y, z: h.pos.z, st: h.st, flies: !!h.flies, fast: Math.hypot(v.x, v.y, v.z), yaw: cam.yaw, pitch: cam.pitch }; });
/** the lens on it: he flies where he looks */
const looksAt = (w, [x, y, z]) => w.p.evaluate(([x, y, z]) => { const { hero: h, cam } = window.one.game, dx = x - h.pos.x, dy = y - h.pos.y - 0.8, dz = z - h.pos.z, a = Math.atan2(dy, Math.hypot(dx, dz)); cam.yaw = Math.atan2(dx, dz) + Math.PI; cam.pitch = Math.sign(a) * (Math.abs(a) + 13 * Math.PI / 180); }, [x, y, z]);
/** what stands within 1.5 m of him on his way there: at his feet, his middle and his head, how far, and how large the thing is */
const before = (w, [x, y, z]) => w.p.evaluate(([x, y, z]) => {
  const { hero: h } = window.one.game, ph = h.place.phys, l = Math.hypot(x - h.pos.x, y - h.pos.y, z - h.pos.z) || 1, d = [(x - h.pos.x) / l, (y - h.pos.y) / l, (z - h.pos.z) / l], out = [];
  for (const up of [0.2, 0.9, 1.7]) for (const side of [-0.3, 0, 0.3]) { const q = ph.cast(h.pos.x - d[2] * side, h.pos.y + up, h.pos.z + d[0] * side, ...d, 1.5); if (!q) continue; const c = q.collider, at = c.translation(), half = c.shape?.halfExtents; out.push(`${half ? `box ${(half.x * 2).toFixed(1)} x ${(half.y * 2).toFixed(1)} x ${(half.z * 2).toFixed(1)} at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}, ${at.z.toFixed(1)}` : `shape ${c.shape?.type}`}, ${q.t.toFixed(2)} m`); }
  return [...new Set(out)].slice(0, 3).join(' and ') || 'nothing near';
}, [x, y, z]);
/** flies there; the places where he hung on something: slower than 2 m/s for half a second, and not there yet */
async function flies(w, to, near = 2.2, secs = 14) {
  const hung = []; let slow = 0; await looksAt(w, to); await w.p.keyboard.down('KeyW'); let v = await now(w);
  for (let t = 0; t < secs; t += 0.1) { v = await now(w); if (Math.hypot(to[0] - v.x, to[1] - v.y, to[2] - v.z) < near) break; await looksAt(w, to); slow = t > 1 && v.fast < 2 ? slow + 1 : 0; if (slow === 5) hung.push(`${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)} on ${await before(w, to)}`); await w.wait(100); }
  await w.p.keyboard.up('KeyW'); return { v, hung, there: Math.hypot(to[0] - v.x, to[1] - v.y, to[2] - v.z) < near + 0.6 };
}
/** from the floor into the air */
async function takesOff(w, at) { if ((await now(w)).flies) { await w.key('KeyG'); await w.wait(500); } await w.put(at, 0, 1500); await w.key('KeyG'); await w.wait(500); const v = await now(w); return w.check('he flies', v.flies, JSON.stringify(v)); }
async function gallery(w, what, [x, y, z], ends, over) {
  if (!(await takesOff(w, [x, DOWN + 0.1, z + (Math.abs(z - 144.4) < 1 ? -9 : 0)].map((n, i) => (i === 0 && Math.abs(z - 144.4) >= 1 ? n - 8 : n))))) return;
  const r = await flies(w, [x, y + 3, z], 1.2, 10); w.say(`   over ${what}:`, JSON.stringify(r)); if (!r.there) return void w.check(`he gets over ${what}`, false, JSON.stringify(r));
  await w.key('KeyG'); await w.wait(2500); let v = await w.is(); if (!w.check(`he comes down on ${what}`, v.st === 'move' && Math.abs(v.y - y) < 0.4, w.text(v))) return;
  for (const [ex, ez] of ends) { await w.e.walk(ex, ez, 0.6, 12); v = await w.is(); w.check(`along ${what}`, Math.hypot(v.x - ex, v.z - ez) < 1 && Math.abs(v.y - y) < 0.4, w.text(v)); }
  // (its rail is low, and he may leap over it: he has to come down alive)
  await w.leaps(`the rail of ${what}`, [ends[0][0], y + 0.1, (ends[0][1] + ends[1][1]) / 2], over, DOWN - 1);
}
export default [
  ['flight', 200, async (w) => {
    await w.open(); if (!(await takesOff(w, [-6, DOWN + 0.1, 139]))) return;
    for (const to of FLOWN) { const { v, hung, there } = await flies(w, to); w.check(`he flies to ${to.join(', ')}, and hangs on nothing`, there && !hung.length, `${w.text(await w.is())}${hung.length ? `, hung at ${hung.join(' and ')}` : ''}${there ? '' : `, ends at ${JSON.stringify(v)}`}`); }
    await w.key('KeyG'); await w.wait(4000); const v = await w.is(); w.check('and he comes down alive', v.st === 'move' && v.hp > 0, w.text(v));
  }],
  ['galleries', 200, async (w) => {
    await gallery(w, 'the western gallery', [-10.5, 231.6, 94], [[-10.5, 86], [-10.5, 101]], Math.PI / 2);
    await gallery(w, 'the southern gallery', [11, 230.9, 144.4], [[4, 144.4], [18, 144.4]], Math.PI);
  }],
  ['kitchens', 90, async (w) => {
    await w.put([25.6, DOWN + 0.1, 80.5], w.SOUTH, 1500); const was = await w.is(); let why = '';
    for (const [x, z] of [[25.6, 84], [25.6, 88], [25.6, 92], [25.6, 96], [25.6, 100], [24, 96], [24, 88], [27, 88], [27, 96]]) { await w.e.walk(x, z, 0.6, 8); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1 || Math.abs(v.y - was.y) > 0.6) why += ` not at ${x}, ${z}: ${w.text(v)};`; }
    w.check("through the kitchens' street from north to south, and on both its sides", !why, why || w.text(await w.is()));
  }],
];
