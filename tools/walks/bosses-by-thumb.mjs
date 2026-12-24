// The bosses of the city by thumb on an upright phone, each up to three goes, with the ordinary hand of by-keys.mjs (HANDS.fair: 0.28 s, one sign in five missed) at the level one meets him with.
// It says for each: does he win, and what stood before what he has to read. Five times a second while the boss is up: is his head and his raised arm in the picture, and which box of the screen lies on it;
// how often the hero himself stands before him. Whether he wins is chance: read several runs. It asks only that each fight ends and that nothing lies on a boss's head more than a tenth of the time.
import { byFinger, UPRIGHT } from '../zone/by-finger.mjs';
import { eyes, HANDS } from '../zone/by-keys.mjs';
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 20, coins: 900 }, opens = ['hanging-village', 'golden-carp', 'the-drains'], brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'], touch = true, size = UPRIGHT;

/** whose thumb it is: bosses-by-slow-thumb.mjs puts the slower one here */ export const THUMB = { ...HANDS.fair, still: true };
/** what of the screen may lie on him */
const BOXES = { sign: '.mmo-warn', bar: '.mmo-target', lines: '.mmo-log p', count: '#count', map: '.mmo-disc', button: '#touch .button', use: '.hint-box', news: '.mmo-toast', talk: '.talk-words' };
/** (in the page) from now on, whoever has that name; '': whoever has the bar */ const looks = ([name, boxes]) => {
  const g = window.one.game, b = (window.hangs = { n: 0, out: 0, behind: 0, on: {} }), V = g.camera.position.constructor; if (window.hangsT) clearInterval(window.hangsT);
  const px = (p, up) => { const v = new V(p.x, p.y + up, p.z).project(g.camera); return v.z > 1 ? null : { x: (v.x / 2 + .5) * innerWidth, y: (.5 - v.y / 2) * innerHeight }; };
  window.hangsT = setInterval(() => {
    const who = name || document.querySelector('.mmo-target:not([hidden]) strong')?.textContent, f = g.fight.foes.find((x) => x.name === who && x.alive && x.awake); if (!f || g.filmed || window.one.words?.talking) return; b.n++; const h = f.kind.height ?? 1.75, top = px(f.pos, h * 1.12), low = px(f.pos, h * .55); if (!top || !low || top.x < 0 || top.x > innerWidth || low.y < 0 || top.y > innerHeight) { b.out++; return; }
    const half = Math.max(8, (low.y - top.y) * .28), his = { l: top.x - half, r: top.x + half, t: top.y, b: low.y }, all = (his.r - his.l) * (his.b - his.t), share = (r) => Math.max(0, Math.min(his.r, r.r) - Math.max(his.l, r.l)) * Math.max(0, Math.min(his.b, r.b) - Math.max(his.t, r.t)) / all;
    // (between them the hero himself: of the other's chest, head and raised hand two are behind him, he a post of 0.28 m round and 1.85 high)
    const e = g.camera.position, m = g.hero.pos, lies = [.62, .92, 1.1].filter((up) => { const dx = f.pos.x - e.x, dz = f.pos.z - e.z, t = ((m.x - e.x) * dx + (m.z - e.z) * dz) / (dx * dx + dz * dz), y = e.y + (f.pos.y + h * up - e.y) * t - m.y; return t > 0 && t < 1 && y > 0 && y < 1.85 && Math.hypot(m.x - e.x - dx * t, m.z - e.z - dz * t) < .28; }).length; if (lies > 1) b.behind++;
    for (const [what, q] of Object.entries(boxes)) for (const e of document.querySelectorAll(q)) { if (e.hidden || !e.getClientRects().length || getComputedStyle(e).opacity < .2) continue; const c = e.getBoundingClientRect(); if (share({ l: c.left, r: c.right, t: c.top, b: c.bottom }) > .25) { b.on[what] = (b.on[what] ?? 0) + 1; (b.says ??= {})[what] = e.innerText.replace(/\s+/g, ' ').slice(0, 80); break; } }
  }, 200);
};
export const hangs = (w, name) => w.p.evaluate(looks, [name, BOXES]);
export const tells = async (w, name) => {
  const b = await w.p.evaluate(() => { clearInterval(window.hangsT); return window.hangs; }), of = (n) => Math.round((100 * n) / Math.max(1, b.n)); w.say(`   SEEN ${name}: ${b.n} looks, not in the picture ${of(b.out)}%, behind the hero ${of(b.behind)}%, on his head: ${Object.entries(b.on).map(([k, n]) => `${k} ${of(n)}%`).join(', ') || 'nothing'}`);
  const worst = Math.max(0, ...Object.values(b.on)); w.check(`${name} was looked at, and nothing of the screen lies on his head`, b.n > 20 && of(worst) <= 10, JSON.stringify(b)); await w.shot?.(name);
};
/** Fok: whoever only strikes never wins, for his health stays where it is until the windows burn. So he does what the signs tell him: puts his lamp down and walks off, lights a window and walks off, and strikes when Fok stands in the light */
const lamps = async (w, e, most) => {
  const c = Date.now(), r = { won: false, down: false, blows: 0, answers: 0, missed: 0, low: 9999, max: 0, by: {} }, secs = () => (Date.now() - c) / 1000; let lit = 0, put = 0, tried = 0;
  const his = () => w.p.evaluate(() => { const g = window.one.game, f = g.fight.foes.find((x) => x.name === 'Fok'), m = f?.mind, h = g.hero.pos, at = (v) => v && [v.x, v.z]; return { over: !f || f.yielded || !f.alive, down: g.fight.fighter.down, round: m?.round, light: !!m?.lit, fok: at(f?.pos), me: at(h), way: at(g.marks['black-streets/fok-in']?.at), lamp: m?.lamp ? { at: at(m.lamp.at), burns: m.lamp.burns } : null, burning: at(m?.burning?.at), panes: (m?.panes ?? []).map((q) => at(q.at)).sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z)) }; });
  const some = async (s) => { const q = await e.fight(s); for (const x of ['blows', 'answers', 'missed']) r[x] += q[x]; r.low = Math.min(r.low, q.low); r.max = q.max; for (const [x, n] of Object.entries(q.by)) r.by[x] = (r.by[x] ?? 0) + n; };
  const off = async (from, q) => { for (const k of [1, -1]) { const x = q.way[0] - from[0], z = q.way[1] - from[1], l = (5 * k) / (Math.hypot(x, z) || 1); await e.walk(from[0] + x * l, from[1] + z * l, .8, 4, { flat: true, until: async () => (await his()).light }); const { me, light } = await his(); if (light) return; if (Math.hypot(me[0] - from[0], me[1] - from[1]) > 2.6) return; } };
  while (secs() < most) {
    await w.wait(60); const q = await his(); if (q.over || q.down) { r.down = q.down; r.won = !q.down; break; } if (q.light) { { if (q.fok) await e.walk(...q.fok, 1.6, 2, { flat: true }); await some(1.2); continue; } }
    if (q.round === 1 && !q.lamp) { await w.key('KeyE'); put++; await w.wait(250); const v = await his(); if (v.lamp) await off(v.lamp.at, v); }
    else if (q.round === 1 && !q.lamp.burns) await e.walk(...q.lamp.at, .7, 4, { flat: true });
    else if (q.round === 3 && q.panes.length) { await e.walk(...q.panes[0], .8, 7, { flat: true }); /* (a button that is held stands in the box, and not where the walk looks for one that is pressed) */ const word = await w.p.evaluate(() => [...document.querySelectorAll('.hint-box.pressed-here')].find((e) => !e.hidden)?.innerText ?? ''); if (/Light/.test(word)) { await w.p.keyboard.down('KeyE'); await w.wait(900); await w.p.keyboard.up('KeyE'); } const v = await his(); if (tried++ < 6) w.say(`   a window at ${q.panes[0].map((n) => n.toFixed(1))}, he at ${v.me.map((n) => n.toFixed(1))}, offered "${word}", ${v.burning ? 'lit' : 'dark'}`); if (v.burning) { lit++; await off(v.burning, v); } else await some(1); }
    else await some(1.5);
  }
  await e.free(); r.secs = +secs().toFixed(1); w.say(`   the lamp put down ${put} times, ${lit} windows lit`); return r;
};
/** a head who is spoken to */
export const head = (name, id, stop, level, place, fights) => [id, 640, async (w) => { /* (the last one's word is heard out: nobody travels in the middle of it) */ for (let i = 0; i < 30 && await w.p.evaluate(() => !!window.one?.words?.talking); i++) { await w.key('KeyE', 60); await w.wait(700); } if (!(await w.arrives(stop))) return; await whole(w, level); await hangs(w, name); await bout(name, id, stop, { ...THUMB, ...(place ? { place } : {}), ...(fights ? { fights } : {}) })(w); await tells(w, name); }];
/** one who comes as soon as he is there: `den`, where he steps in and which way he looks; `waits`: out of his sight, until the ground is there (in his hall whoever stood idle for it was beaten before he began) */
const guard = (name, den, at, dir, level, waits = at) => [den.split('.')[0], 640, async (w) => {
  const e = eyes(w.p, (...x) => w.say('  ', ...x), THUMB); let won = false; /* (set down before the ground is there he falls: once to fetch it, and again) */ await w.put(waits, dir, 2500); await w.wait(6000); await w.put(waits, dir, 3000); await hangs(w, name);
  for (let i = 1; i <= 3 && !won; i++) { await whole(w, level); await w.put(at, dir, 1500); if (!w.check(`${name} stands there`, !!(await w.until((q) => q.men, 40, den)).men, `${w.text(await w.is(den))} ${await w.p.evaluate(() => JSON.stringify({ zone: window.one.mmo?.zone, foes: window.one.game.fight.foes.map((f) => `${f.den} ${f.st}`).slice(0, 8) }))}`)) return; const f = await w.p.evaluate((id) => { const m = window.one.game.fight.dens.of(id).find((x) => x.alive); return m ? [m.pos.x, m.pos.z] : null; }, den); if (f) await e.walk(...f, 4, 8); const his = () => w.p.evaluate((id) => { const m = window.one.game.fight.dens.of(id).find((x) => x.alive && !x.yielded); return m ? Math.round((100 * m.hp) / m.maxHp) : 0; }, den), r = { secs: 0, blows: 0, answers: 0, missed: 0, low: 9999, by: {} };
    /* (nobody in sight is not a win: the fight goes on until he himself is beaten) */ for (let k = 0; k < 5 && !r.down && r.secs < 200 && await his(); k++) { const q = await e.fight(200 - r.secs); for (const x of ['secs', 'blows', 'answers', 'missed']) r[x] += q[x]; r.low = Math.min(r.low, q.low); r.max = q.max; r.down = q.down; for (const [x, n] of Object.entries(q.by)) r.by[x] = (r.by[x] ?? 0) + n; const m = await w.p.evaluate((id) => { const m = window.one.game.fight.dens.of(id).find((x) => x.alive); return m ? [m.pos.x, m.pos.z] : null; }, den); if (!q.down && m && await his()) await e.walk(...m, 4, 8); }
    const left = await his(); won = !r.down && !left; w.say(`   try ${i}, ${name} has ${left} %: ${won ? 'won' : r.down ? 'down' : 'neither'} in ${r.secs.toFixed(1)} s, lowest ${r.low} of ${r.max}, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed ${JSON.stringify(r.by)}`); await w.wait(6000); }
  w.check(`${name} is beaten within three goes`, won, ''); await tells(w, name);
}];
/** the Drains' own metres (tools/walks/drains.mjs) */
const ZERO = [-45.946, 10, 153.5929], TURN = 1.182635, S = Math.sin(TURN), C = Math.cos(TURN), drain = (x, y, z) => [ZERO[0] + C * x + S * z, ZERO[1] + y, ZERO[2] - S * x + C * z];
export default byFinger([
  ['opens', 90, async (w) => { await w.open(); }],
  head('Pui', 'pui', 'night-market/stop', 6), head('The Stoker', 'stoker', 'foundry-homes/stop', 12, 'slag-heap'), head('Yeung', 'yeung', 'four-towers/stop', 18), head('Kwok', 'kwok', 'golden-carp/stop', 17),
  head('Tsang', 'tsang', 'station-road/travel', 3), head('Luk', 'luk', 'west-market/stop', 4), head('Mrs Yiu', 'yiu', 'the-well/stop', 7), /* (she is there once mission 7 is over) */ ['chow', 700, async (w) => { if (await w.open('?city=city&stories=all&from=m8')) await head('Chow', 'chow', 'coffin-row/stop', 10)[2](w); }], head('Fok', 'fok', 'black-streets/stop', 14, undefined, lamps),
  head('Szeto', 'szeto', 'sparrow-town/stop', 16), head('Tsui', 'tsui', 'goodnight-bridge/stop', 20),
  guard('Sluice Master', 'drains.chief', drain(21.7, .25, 32.6), TURN + Math.PI, 12), guard('The Governor', 'last-roof.governor', [-213.05 + 6, 480, -153.45 + 11.4], Math.PI / 2, 20, [-193.05, 472.05, -144.2]),
  /* (he stands in his gate only once mission 18 is over) */ ['mak', 700, async (w) => { if (await w.open('?city=city&stories=all&from=m19')) await head('Mak', 'mak', 'letter-walk/stop', 18, 'door-room')[2](w); }],
]);
