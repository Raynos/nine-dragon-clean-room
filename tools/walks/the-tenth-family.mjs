// The Tenth Family, in the freight yard, by keys and whole, once with each answer: from the travel stop to the signal box, the talk, six guards among rolling cars and nobody shouts, the slate, up again,
// the brake, or the lamp; reloads, what is there a week later and after the end; and whoever comes too late turns thirty-one pages.
// By script: the save, where he begins, and the story taken back for the second answer. All else is by the keys; in the yard he sees no more than the lamps' light on the ground, where it is and which way it falls.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 16, coins: 100 };
// (the yard is open for this walk also before it is there for everybody)
export const reads = [['src/districts/edge-gate-yard/card.ts', 'ways: [],\n', 'ways: [], open: true,\n']];
const ID = 'the-tenth-family', Y = 104.05, UP = 108.2;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt;
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'train') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.text ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .4) => { for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}; ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
/** crates, the crane, the stair, the gate house, posts: middle and half sizes */
const FIRM = [[-200.8, 229, 1.1, 1.1], [-192.5, 236.7, .7, 1.1], [-183.9, 234.5, .7, 1.1], [-183.9, 243.5, .7, 1.1], [-175, 227.9, 1.1, 1.1], [-184.2, 230, .3, .3], [-202.6, 238.2, .7, 3.8], [-173.8, 242.4, 3.1, 2.9], [-193.2, 226.1, .2, .2], [-184.4, 245.2, .2, .2], [-177.2, 227.4, .2, .2], [-198.75, 242.05, .2, .2], [-171, 226.9, 1.6, 1.6]];
/** which way now: behind the nearest lamp's back, by steps that lie in nobody's light. Bold: straight into its light, to hook a whistle. Turns the lens that way; false: he stays */
const steers = (w, bold) => w.p.evaluate(([firm, bold]) => {
  const g = window.one.game, him = g.hero.pos, men = []; g.scene.traverse((o) => { if (o.material?.name === 'Lamp on the floor' && o.visible && o.parent?.visible) men.push({ x: o.position.x, z: o.position.z, f: o.rotation.y }); }); if (!men.length) return null;
  const off = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), near = men.sort((a, b) => off(a, him) - off(b, him))[0], ahead = bold ? 3.2 : -1.1, goal = { x: near.x + Math.sin(near.f) * ahead, z: near.z + Math.cos(near.f) * ahead };
  const danger = (p) => bold ? 0 : Math.max(0, ...men.map((m) => { const d = off(m, p); return d < 10.5 ? Math.max(0, Math.cos(Math.atan2(p.x - m.x, p.z - m.z) - m.f) - .35) * (11 - d) : 0; }));
  let best = null, cost = off(him, goal) + danger(him) * 6; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, p = { x: him.x + Math.sin(a) * 1.4, z: him.z + Math.cos(a) * 1.4 }; if (p.x < -203 || p.x > -169.6 || p.z < 225.8 || p.z > 245.4 || firm.some(([x, z, hx, hz]) => Math.abs(p.x - x) < hx + .45 && Math.abs(p.z - z) < hz + .45)) continue; const c = off(p, goal) + danger(p) * 6; if (c < cost) { cost = c; best = a; } }
  if (best !== null) { g.cam.yaw = best + Math.PI; g.cam.pitch = -.1; } return { left: men.length, goes: best !== null };
}, [FIRM, bold]);

let there = false;
const back = async (w, over) => {
  if (!there) { if (!(await w.open())) return false; there = true; }
  await w.p.evaluate(([id, n]) => { const s = window.one.visit.quests.save; s.over = s.over.filter((x) => x.id !== id && !/^m\d+$/.test(x.id)); for (let i = 1; i <= n; i++) s.over.push({ id: `m${i}`, how: 'done' }); for (let i = 1; i <= 20; i++) { delete s.on[`m${i}`]; delete s.past[`m${i}`]; } if (n === 15 && !window.free) { s.on.m16 = 'gardens'; s.past.m16 = ['ridge']; } s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; }, [ID, over]); return true;
};
const UPSTAIRS = [[-202.6, 233.4], [-202.6, 238], [-202.6, 242.7], [-201.7, 243.8]];
const plays = (key, what) => async (w) => {
  if (!(await back(w, 15))) return; await w.put([-174.2, Y, 232.4], w.WEST, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('at the travel stop'); const was = await now(w);
  if (!(await goes(w, 'over the tracks and up to the signal box', [[-178, 232.2], [-191, 232.2], [-198, 231.7], ...UPSTAIRS], .5))) return;
  let v = await until(w, (q) => q.use === 'Talk', 40); if (!w.check('Madam Yim is there', v.use === 'Talk' && v.shown.includes('madam-yim'), said(v))) return; await w.key('KeyE'); v = await hears(w, (q) => q.step === 'yard' && !q.talk, 60); if (!w.check('she says what she needs', v.step === 'yard', said(v))) return;
  if (!(await goes(w, 'down into the yard', [[-202.6, 242.6], [-202.6, 238], [-202.6, 233.4]], .5))) return;
  // among the cars, from behind, one after the other
  const did = {}; let walks = false, tries = 0, at = v.at, left = null; const w8 = async (on) => { if (on === walks) return; walks = on; await (on ? w.p.keyboard.down('KeyW') : w.p.keyboard.up('KeyW')); };
  if (!(await goes(w, 'to the crates', [[-201, 233.4]], .6))) return; await w.wait(700);
  for (let i = 0; i < 1800; i++) {
    v = await now(w); if (v.step !== 'yard') break; const word = v.holds ?? v.use; if (Math.hypot(v.at[0] - at[0], v.at[2] - at[2]) > 4) tries++; at = v.at;
    if (word === 'Take him down' || word === 'Hook his whistle') { did[word] = (did[word] ?? 0) + 1; await w.key('KeyE', 40); await w.wait(60); continue; }
    const s = await steers(w, what === 'stop' && !did['Hook his whistle'] && tries < 4); left = s?.left ?? 0; await w8(!!s?.goes); await w.wait(80);
  }
  await w8(false); w.say?.(`in the yard: ${said(did)}, caught ${tries} times, ${left} lamps left`); if (what === 'stop') w.check('he hooked a whistle off a man who was sure of him', did['Hook his whistle'] > 0, said(did)); if (!w.check('the yard is clear, and nobody shouted at the end', v.step === 'back', `${said(did)}, caught ${tries} times, ${left} lamps left, ${said(v)}`)) return;
  await w.wait(6000); const h = (await now(w)).at; await goes(w, 'up to her again', [...(h[0] > -199 ? [[Math.min(h[0], -198), 232.2]] : []), ...UPSTAIRS.slice(0, 2)], .6); /* (at the head of the stair they begin to talk by themselves) */ if (!(await now(w)).talk) await w.e.walk(-202.6, 242.7, .5, 16, { flat: true }); v = await hears(w, (q) => q.asks, 60); if (!w.check('they talk at the book', v.asks, said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'stop') { v = await until(w, (q) => q.shown.includes('car-four-man'), 20); w.check('they climb out of the cars', v.done && v.shown.includes('car-four-man') && v.shown.includes('car-seven-boy'), said(v)); let t = ''; for (let i = 0; i < 24 && !/Is this it/.test(t); i++) { await w.wait(500); t = await w.words(900); } w.check('and one asks whether this is it', /Is this it/.test(t), t.slice(0, 200)); await w.wait(9000); if (!(await goes(w, 'he can walk again', [[-201, 243.4]], .6))) return; }
  else {
    v = await until(w, (q) => q.holds === 'Hold the lamp' || q.use === 'Hold the lamp', 60); if (v.holds !== 'Hold the lamp') { await goes(w, 'to her desk', [[-201.6, 244.2]], .4); v = await until(w, (q) => q.holds === 'Hold the lamp', 40); } if (!w.check('she asks for the lamp', v.holds === 'Hold the lamp', said(v))) return;
    await holds(w, 'KeyE', 2); w.check('two seconds are not enough', !(await now(w)).done, ''); await w.wait(600); await holds(w, 'KeyE', 4.8); v = await until(w, (q) => q.done, 4); if (!w.check('it is written', v.done, said(v))) return; await w.wait(4500);
  }
  v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  await w.p.evaluate(() => window.one.visit.keep()); await w.again(`in the signal box (${what})`); let t = ''; const later = what === 'stop' ? /Car seven brought it/ : /Car two has got a cat/; for (let i = 0; i < 60 && !later.test(t); i++) { await w.wait(500); t = await w.words(900); } w.check('a week later she says how it is', later.test(t), t.slice(0, 300));
  if (w.free) return; /* (from a new game nothing of a mission is done: tools/zone/free-kit.mjs) */
  // after the last mission
  await w.p.evaluate(() => { const s = window.one.visit.quests.save; for (let i = 16; i <= 20; i++) { delete s.on[`m${i}`]; s.over.push({ id: `m${i}`, how: 'done' }); } }); await w.put([-197.6, Y, 232.4], w.WEST, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('after the end, in the yard');
  v = await until(w, (q) => q.shown.includes('car-four-man'), 40); w.check('they are back', v.shown.includes('car-four-man') && v.shown.includes('car-seven-boy'), said(v)); const last = what === 'stop' ? /goes round a hill/ : /We kept you a place|He was there/; t = ''; for (let i = 0; i < 30 && !last.test(t); i++) { await w.wait(500); t = await w.words(900); } w.check('and one of them says so', last.test(t), t.slice(0, 300));
};
/** he comes when it is over: nobody is there, and the book lies on the desk */
const late = async (w) => {
  if (!(await back(w, 19))) return; await w.put([-200.6, UP + .05, 243.6], w.SOUTH, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('too late'); await goes(w, 'to the desk', [[-201.9, 244.8]], .5); let v = await until(w, (q) => q.use === 'Open the book', 40); if (!w.check('the book lies there', v.use === 'Open the book' && !v.shown.includes('madam-yim'), said(v))) return; await w.key('KeyE'); await w.wait(900);
  let n = 0; for (let i = 0; i < 45 && (v = await now(w)).holds === 'Turn the page'; i++) { await w.key('KeyE'); n++; await w.wait(750); } w.check('thirty-one pages can be turned', n >= 31 && n <= 33, `${n}`); await w.wait(2500); await goes(w, 'and he goes', [[-200.6, 243.4]], .5);
};
/** as a player: from the square by the big map, the Foundry chosen on it by a click, for the yard lies in its outline; and by its own post back again */
const map = async (w) => {
  if (!(await w.arrives('dragon-gate/stop'))) return; there = true; const card = () => w.p.evaluate(() => { const c = document.querySelector('.mmo-city'); return { name: c?.querySelector('strong')?.textContent ?? '', says: c?.innerText.replace(/\s+/g, ' ') ?? '' }; });
  const travels = async (name, sign) => {
    await w.wait(1500); await w.key('KeyM'); await w.wait(900); await w.press('City'); await w.wait(900); const r = await w.p.evaluate(() => { const q = document.querySelector('.mmo-map canvas')?.getBoundingClientRect(); return q ? [q.x, q.y, q.width, q.height] : null; }); if (!w.check('the map opens', !!r)) return false; let c = await card();
    for (let y = .05; y < .98 && c.name !== name; y += .045) for (let x = .1; x < .95 && c.name !== name && w.left() > 40; x += .06) { await w.tap(r[0] + r[2] * x, r[1] + r[3] * y, 30); await w.wait(60); c = await card(); } return w.check(`${name} can be chosen on it, and has the button`, c.name === name && await w.press(`Travel: ${sign}`), c.says);
  };
  if (!(await travels('The Foundry', 'The Freight Yard'))) return; let v = await w.until((q) => q.ready && Math.hypot(q.x + 174.2, q.z - 232.4) < 4, 60); w.check('one click takes him to the yard', Math.abs(v.y - Y) < 1, w.text(v)); await w.p.keyboard.down('KeyW'); await w.wait(900); await w.p.keyboard.up('KeyW'); const b = await w.is(); w.check('and he walks there by himself', Math.hypot(v.x - b.x, v.z - b.z) > 1, w.text(b));
  await w.p.keyboard.down('KeyS'); await w.wait(900); await w.p.keyboard.up('KeyS'); if (!(await travels('Dragon Gate Square', ''))) return; v = await w.until((q) => q.ready && q.y > 200, 60); w.check('and by its post away again', v.y > 200, w.text(v));
};

export default [['map', 200, map], ['stop', 460, plays('Digit1', 'stop')], ['go', 460, plays('Digit2', 'go')], ['late', 160, late]];
