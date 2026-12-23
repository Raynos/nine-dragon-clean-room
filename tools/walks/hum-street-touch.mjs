// Hum Street on an upright phone, by fingers: the radio and "Let go", noodles, the repair counter, the hook on to the umbrella roof and over the gap, the map with
// one finger and two, a journey chosen on it, and the save after all that. The lens is turned by script, as a thumb's drag would.
export const touch = true, save = 'after-mission-6', as = { level: 6, coins: 800 }, size = { width: 390, height: 844 }, url = '?city=city';

/** the street's own metres: along it, and out from the workshops (src/districts/hum-street/where.ts) */
const spot = (s, out) => ({ x: 75.72 - out, y: 215, z: -159.9 + s }), STICK = [86, 640], far = (v, at) => Math.hypot(v.x - at.x, v.z - at.z);
/** the thumb on the stick, until he is there */
const goes = async (w, s, out, near = 0.45, secs = 12) => {
  const to = spot(s, out), end = Date.now() + secs * 1000; let down = false, v = await w.is();
  while (Date.now() < end && far(v, to) > near) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-0.35, Math.min(0.35, t)); cam.yaw += by; return t - by; }, [to.x, to.z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 54 * Math.sin(off) * 0.9, STICK[1] - 54 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(350); return w.is();
};
/** what stands there to be tapped, by its words, and nothing over it: its middle */
const sees = (w, words, among = 'button, .hint-box, .mmo-row, [role=button]') => w.p.evaluate(([words, among]) => {
  const is = new RegExp(words, 'i'), all = [...document.querySelectorAll(among)].filter((e) => is.test(e.textContent.trim()) && !e.disabled).map((e) => [e, e.getBoundingClientRect()]).filter(([e, r]) => { const top = r.width && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return top && (top === e || e.contains(top)); });
  const [first] = all.sort((a, b) => a[1].width * a[1].height - b[1].width * b[1].height); return first ? { at: [first[1].x + first[1].width / 2, first[1].y + first[1].height / 2], says: first[0].textContent.trim().slice(0, 50) } : null;
}, [words, among]);
const taps = async (w, words, among) => { const it = await sees(w, words, among); if (it) { w.say(`   he taps "${it.says}"`); await w.tap(...it.at, 80); await w.wait(350); } return !!it; };
const middle = (w, what) => w.p.evaluate((what) => { const r = document.querySelector(what)?.getBoundingClientRect(); return r?.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.x, top: r.y, wide: r.width, high: r.height } : null; }, what);
/** what keeps the counters from him, in the page's own words */
const tells = async (w) => w.say('   ', JSON.stringify(await w.p.evaluate(() => { const o = window.one, { hero, fight } = o.game; return { fighting: fight.fighting, use: o.playing?.use?.()?.word ?? null, plays: o.playing?.hands, shop: o.mmo?.shop?.name ?? null, st: hero.st, foes: fight.foes.filter((f) => f.alive).map((f) => [f.name ?? f.id, f.awake, Math.round(Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z))]).slice(0, 8), marks: ['noodles', 'bench', 'hum-street/noodles', 'hum-street/bench'].filter((k) => o.game.marks[k]), box: document.querySelector('.hint-box')?.textContent ?? null }; })));
const held = (w) => w.p.evaluate(() => window.one.input.isHeld('interact')), quests = (w) => w.p.evaluate(() => !!document.querySelector('.mmo-pane.on'));

export default [
  ['opens', 180, (w) => w.arrives('hum-street/stop')],
  ['radio', 100, async (w) => {
    await goes(w, -3.6, 1.8, 0.6); await goes(w, 5, 1.3); if (!w.check('the radio is offered', !!(await sees(w, 'Tune the radio')))) return;
    const dial = () => w.p.evaluate(() => { let q = null; window.one.game.scene.traverse((o) => { if (o.name === 'radio') q = o.userData.tuning?.(); }); return q ? { wise: q.wise(), found: q.found, done: q.done } : null; });
    await taps(w, 'Tune the radio'); await w.wait(700); let q = await dial(); if (!w.check('one tap opens the dial', !!q)) return;
    const end = Date.now() + 50_000; await w.finger.down(3, 195, 560); while (Date.now() < end && q && !q.done) { await w.finger.move(3, 195 + Math.round(q.wise * 84), 560); await w.wait(17); q = await dial(); } await w.finger.up(3); w.check('three stations by one finger', !q || q.done, JSON.stringify(q)); await w.wait(5000);
    for (let i = 1; i <= 3; i++) {
      if (!w.check(`time ${i}: the radio is offered again`, !!(await sees(w, 'Tune the radio')))) return; await taps(w, 'Tune the radio'); await w.wait(300); w.check(`time ${i}: nothing stays held`, !(await held(w)));
      await w.until(async () => !!(await sees(w, "Let go")), 8); if (!w.check(`time ${i}: "Let go" stands there`, await taps(w, 'Let go'))) return; await w.wait(500);
      w.check(`time ${i}: one tap lets go, and opens nothing else`, !(await sees(w, 'Let go')) && !(await held(w)) && !(await quests(w))); await w.wait(700);
    }
    const was = await w.is(), now = await goes(w, 6.2, 1.8, 0.4, 5); w.check('and he walks again', far(now, was) > 0.4, w.text(now));
  }],
  ['noodles', 60, async (w) => {
    if (!(await w.arrives('hum-street/stop'))) return; await goes(w, -3.6, 1.8, 0.6); await goes(w, 16.7, 1.45); await tells(w); await w.until((q) => q.use, 4); await tells(w); const was = await w.is(); if (!w.check('he can eat', await taps(w, '^(\\W*)?Eat'), w.text(was))) return; await w.wait(500); w.say('   the counter:', await w.words(400));
    if (!(await taps(w, '^(Eat|Buy|Order)'))) await taps(w, 'noodle|soup|dough'); await taps(w, '^(Eat|Buy|Order)'); const v = await w.until((q) => q.coins < was.coins, 8); w.check('it is paid and eaten', v.coins < was.coins, `${was.coins} to ${v.coins} coins, health ${was.hp} to ${v.hp}`); await w.wait(4000); await taps(w, '^(Close|Back|Leave|×|✕)'); await w.wait(500);
  }],
  ['repair', 60, async (w) => {
    if (!(await w.arrives('hum-street/stop'))) return; await goes(w, -3.6, 1.8, 0.6); await goes(w, 3.9, 1.3); await tells(w); await w.until((q) => q.use, 4); await tells(w); if (!w.check('the repair counter opens', await taps(w, 'Repair|Mend|Trade|Shop'), w.text(await w.is()))) return; await w.wait(800); w.say('   it says:', await w.words(600));
    w.check('it can be shut by finger', await taps(w, '^(Close|Back|Leave|×|✕)')); await w.wait(500); const was = await w.is(), stick = () => w.p.evaluate(() => { const { input, game, mmo } = window.one, m = input.move, e = document.elementFromPoint(86, 640); return JSON.stringify({ x: m?.x, y: m?.y, blocked: input.blocked, mouse: document.pointerLockElement?.tagName ?? null, shop: mmo?.shop?.name ?? null, under: `${e?.tagName} ${e?.id} ${e?.className}`, pos: [game.hero.pos.x.toFixed(2), game.hero.pos.z.toFixed(2)], yaw: game.cam.yaw.toFixed(2) }); }); w.say('    before the thumb:', await stick());
    await w.finger.down(1, ...STICK); await w.finger.move(1, STICK[0], STICK[1] - 54); await w.wait(300); w.say('    the thumb is up:', await stick()); await w.wait(600); w.say('    and later:', await stick()); await w.finger.up(1);
    await w.p.evaluate(() => document.exitPointerLock()); await w.wait(200); await w.finger.down(1, ...STICK); await w.finger.move(1, STICK[0], STICK[1] - 54); await w.wait(400); w.say('    with the mouse let go:', await stick()); await w.finger.up(1); const now = await goes(w, 6, 1.9, 0.4, 5); w.check('and he walks away from it', far(now, was) > 0.4);
  }],
  ['gap', 40, async (w) => {
    await goes(w, 18.5, 2.2, 0.4); await w.p.evaluate(() => { window.one.game.cam.yaw = Math.PI; }); await w.wait(500); w.check('there is a hook button', await w.thumb('grapple')); await w.wait(2600); const v = await w.is(); w.check('over the gap by the hook', v.z > spot(26, 0).z && Math.abs(v.y - 215) < 0.6, w.text(v));
  }],
  ['roof', 60, async (w) => {
    if (!(await w.arrives('hum-street/stop'))) return; await goes(w, -6.4, 4.6, 0.4); await w.p.evaluate(() => { window.one.game.cam.yaw = -Math.PI / 2; }); await w.wait(400); await w.thumb('grapple'); await w.wait(2600); const v = await w.is(); w.check('on the umbrella roof by the hook', v.y > 220, w.text(v));
  }],
  ['map', 110, async (w) => {
    if (!(await w.arrives('hum-street/stop'))) return; await w.wait(1500);
    const map = () => w.p.evaluate(() => { const e = document.querySelector('.mmo-map'), c = document.querySelector('.mmo-city'); return { on: !!e?.classList.contains('on'), whole: !!e?.classList.contains('whole'), name: c?.querySelector('strong')?.textContent ?? '', says: (c?.innerText ?? '').replace(/\n+/g, ' / ').slice(0, 150), goes: [...(c?.querySelectorAll('button') ?? [])].filter((b) => !b.disabled).map((b) => b.textContent) }; });
    const disc = await middle(w, '.mmo-disc'); if (disc) await w.tap(disc.x, disc.y); await w.wait(900); let m = await map(); if (!w.check('a tap on the round map opens the large one', m.on, JSON.stringify(m))) return;
    let q = await middle(w, '.mmo-map canvas'); const two = async (from, to) => { await w.finger.down(1, q.x - from, q.y); await w.finger.down(2, q.x + from, q.y); for (let i = 1; i <= 8; i++) { const d = from + (to - from) * i / 8; await w.finger.move(1, q.x - d, q.y); await w.finger.move(2, q.x + d, q.y); await w.wait(20); } await w.finger.up(1); await w.finger.up(2); await w.wait(600); return map(); };
    await w.p.evaluate((c) => { window.heard = []; for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) document.querySelector(c).addEventListener(k, (e) => window.heard.push(`${k.slice(7)} ${e.pointerId} ${Math.round(e.clientX)}`)); }, '.mmo-map canvas');
    m = await two(120, 40); w.say('   the map hears:', await w.p.evaluate(() => window.heard.join(', ').slice(0, 600)), JSON.stringify(q)); w.check('two fingers together show the whole city', m.on && m.whole); q = (await middle(w, '.mmo-map canvas')) ?? q; if (m.whole) { m = await two(40, 120); w.check('two fingers apart show the place again', m.on && !m.whole); }
    if (!m.whole) { await taps(w, '^City$'); m = await map(); } if (!w.check('the City button shows the whole city', m.on && m.whole)) return; const home = m.name, seen = new Set([home]), can = (x) => x.goes.some((t) => /^(Travel|By train)/.test(t)); let to = null; w.say('   its card:', m.says); q = await middle(w, '.mmo-map canvas');
    for (let y = 0.1; q && y < 0.95 && !to; y += 0.09) for (let x = 0.12; x < 0.95 && !to; x += 0.19) { if (w.left() < 45) break; await w.tap(q.left + q.wide * x, q.top + q.high * y, 50); await w.wait(120); m = await map(); if (!m.on) { w.check('a tap on the city leaves the map open', false, `${x.toFixed(2)}, ${y.toFixed(2)}`); return; } seen.add(m.name); if (m.name !== home && can(m)) to = m; }
    w.say('   chosen by finger:', [...seen].join(', ')); if (!w.check('a stop to travel to can be chosen by finger', !!to)) return; const was = await w.is(); await taps(w, '^(Travel|By train)'); const v = await w.until((n) => n.ready && Math.hypot(n.x - was.x, n.y - was.y, n.z - was.z) > 20, 40); w.check(`he travels to ${to.name}`, v.ready && Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) > 20, w.text(v)); await w.wait(1500); w.check('and the map is shut there', !(await map()).on);
  }],
  ['again', 180, async (w) => { if (await w.arrives('hum-street/stop')) { await w.wait(6000); await w.again('Hum Street'); } }],
];
