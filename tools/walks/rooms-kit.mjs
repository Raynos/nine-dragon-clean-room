// Every room of the kit (src/zone/rooms/kinds.ts), one after the other: up to its open door, in by the key, to the thing one does there and to what lies hidden, and out again by its door.
// One part for each district that has such rooms; a new line in a district's indoors.ts is walked without a word here. One district: node tools/walk-there.mjs rooms-kit main temple-street
import { existsSync, readFileSync, readdirSync } from 'node:fs';
export const save = 'after-mission-6', as = { level: 6, coins: 100 };
/* (on GitHub only `tools` lies beside this walk, and the game of the commit in a folder `game`: .github/workflows/walk-there.yml) */ const ROOT = ['../../src/districts/', '../../../game/src/districts/'].map((p) => new URL(p, import.meta.url)).find((u) => existsSync(u)), read = (id) => { try { return readFileSync(new URL(`${id}/indoors.ts`, ROOT), 'utf8'); } catch { return ''; } };
/** its travel stop, or that of the whole district where a part has none, or (the street of a side story belongs to none) that of the first place its ways lead to */ const stopOf = (id) => { const card = readFileSync(new URL(`${id}/card.ts`, ROOT), 'utf8'), own = /stops: \{[^}]*\bstop:/.test(card) ? 'stop' : /stops: \{\s*'?([a-z-]+)'?:/.exec(card)?.[1], of = /partOf: '([a-z-]+)'/.exec(card)?.[1] ?? (/stops: \{\}/.test(card) ? /\bto: '([a-z-]+)'/.exec(card)?.[1] : undefined); return own ? `${id}/${own}` : of ? stopOf(of) : `${id}/stop`; };
const DISTRICTS = readdirSync(ROOT).filter((id) => /\broomsOf\(/.test(read(id)));
/** rooms that are still shut (`shut: true` in their line) are open for this walk: it is what has to go through them before anybody else does */
export const sets = /* (the public game is played as it is) */ process.argv.some((a) => a.startsWith('https:')) ? [] : DISTRICTS.flatMap((id) => [...read(id).matchAll(/shut: true, (kind: '[a-z]+', id: '[a-z0-9-]+')/g)].map((m) => [`src/districts/${id}/indoors.ts`, m[0], m[1]]));
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], text = (v) => JSON.stringify(v);
/** the doors that are there now, and how the city is over each: how many of the eight corners of the room lie in a house */
const doors = (w, of) => w.p.evaluate((of) => { const g = window.one.game, all = g.scene.getObjectByName('doors of rooms')?.userData.doors ?? []; return all.filter((d) => d.of === of && d.front).map(({ card: c }) => ({ id: c.id, at: c.door.at, out: c.door.out, up: c.up, behind: c.behind ?? 1, aside: c.aside ?? 0, size: c.size, does: c.does.map((d) => ({ id: d.id, at: d.at, word: d.word, coins: d.coins ?? 0, hands: !!d.hands })) })); }, of);
const now = (w) => w.p.evaluate(() => { const { game } = window.one, { hero, cam } = game, p = hero.pos, e = game.camera.matrixWorld.elements; return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), room: !!window.__city.dress.indoors.room, riding: cam.riding, wade: hero.wade, yaw: Math.atan2(-e[8], -e[10]) }; });
const place = (c, x, z) => { const s = Math.sin(c.out), k = Math.cos(c.out), d = c.behind + c.size[1] / 2; return { x: c.at[0] - s * d + k * c.aside + k * x + s * z, y: c.at[1] + c.up, z: c.at[2] - k * d - s * c.aside - s * x + k * z }; };
/** by keys to a place in the room, or until the game offers that word */
async function steps(w, c, [x, z], word, secs = 7) {
  const to = place(c, x, z), held = new Set(); let v = await w.is();
  for (let t = 0; t < secs; t += 0.05) {
    v = await w.is(); const n = await now(w), far = Math.hypot(to.x - n.x, to.z - n.z); if ((v.use ?? '').includes(word) && far < 0.9) break; if (far < 0.12) break;
    /* (stuck at a table: a step to the side, now one way, now the other) */ const a = Math.atan2(to.x - n.x, to.z - n.z) - n.yaw + (Math.floor(t / 0.8) % 4 === 1 ? 1.1 : Math.floor(t / 0.8) % 4 === 3 ? -1.1 : 0), f = Math.cos(a), r = -Math.sin(a), want = new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', r > 0.38 && 'KeyD', r < -0.38 && 'KeyA'].filter(Boolean));
    for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } await w.wait(50);
  }
  for (const k of held) await w.p.keyboard.up(k); await w.wait(200); return w.is();
}
async function room(w, c) {
  const s = Math.sin(c.out), k = Math.cos(c.out), before = { x: c.at[0] + s * 0.9, y: c.at[1] + 0.1, z: c.at[2] + k * 0.9 };
  // (from 4 m before its door, on his own feet)
  await w.put({ x: c.at[0] + s * 1.6, y: c.at[1] + 0.1, z: c.at[2] + k * 1.6 }, Math.atan2(-s, -k), 2500); await w.p.keyboard.down('KeyW'); await w.until((q) => /Go in/.test(q.use ?? ''), 3); await w.p.keyboard.up('KeyW');
  // (a gallery may be less deep than that, and he stood on the far side of its rail: then along it, from 1.8 m beside the door, now from one side, now from the other)
  for (const e of [1, -1]) { if (/Go in/.test((await w.is()).use ?? '')) break; await w.put({ x: c.at[0] + s * 0.8 + k * 1.8 * e, y: c.at[1] + 0.1, z: c.at[2] + k * 0.8 - s * 1.8 * e }, Math.atan2(-k * e, s * e), 1500); await w.e.walk(c.at[0] + s * 0.8, c.at[2] + k * 0.8, 0.3, 6, { flat: true }); await w.until((q) => /Go in/.test(q.use ?? ''), 1); }
  const q = await w.is(); if (!w.check(`${c.id}: its door can be opened`, /Go in/.test(q.use ?? ''), w.text(q))) return;
  const t0 = Date.now(); await w.key('KeyE'); await w.until(async () => (await now(w)).room, 8); const took = Date.now() - t0; await w.wait(900); const v = await now(w); if (!w.check(`${c.id}: he stands in it`, v.room && v.riding && Math.abs(v.y - c.at[1] - c.up) < 0.4, `${text(v)}, ${took} ms after the key`)) return;
  for (const id of ['do', 'find']) { const d = c.does.find((x) => x.id === id); if (!d) continue; const e = await steps(w, c, d.at, d.word), was = e.coins; if (!w.check(`${c.id}: he gets to it: ${d.word}`, (e.use ?? '').includes(d.word), w.text(e)) || d.hands) continue; await w.key('KeyE'); await w.wait(700); const g = await w.is(); w.check(`${c.id}: ${d.coins} coins lay there`, g.coins === was + d.coins, `${was} to ${g.coins}`); }
  const o = await steps(w, c, [0, c.size[1] / 2 - 0.45], 'Go out'); if (!w.check(`${c.id}: he gets back to its door`, /Go out/.test(o.use ?? ''), w.text(o))) return; await w.key('KeyE'); await w.until(async () => !(await now(w)).room, 8); await w.wait(900); const e = await now(w);
  w.check(`${c.id}: he stands before its door, and the city is as it was`, !e.room && !e.riding && e.wade === 1 && Math.hypot(e.x - before.x, e.z - before.z) < 2 && Math.abs(e.y - c.at[1]) < 0.7, text(e));
}
export default DISTRICTS.map((of) => [of, 400, async (w) => {
  /* (a part of a district may have no travel stop of its own: then the whole one's) */ await w.arrives(stopOf(of)); await w.wait(1500); let all = await doors(w, of);
  /* (its doors are there only when he is near: then he is set down in the street itself) */ if (!all.length) { const m = await w.p.evaluate((of) => { const g = window.one.game.marks ?? {}, k = [`${of}/foot`, `${of}/rise`].find((q) => g[q]); return k ? { x: g[k].at.x, y: g[k].at.y, z: g[k].at.z, facing: g[k].facing ?? 0 } : null; }, of); if (m) { await w.put(m, m.facing, 4000); all = await doors(w, of); } }
  w.check(`${of} has its open doors`, all.length > 0, all.map((c) => c.id).join(', ')); for (const c of all) await room(w, c);
}]);
