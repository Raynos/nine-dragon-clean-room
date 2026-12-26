// From Dragon Gate Square through all 24 districts on foot and back, by keys, in the public game: no travel stop, no flying, no leap with the umbrella for a short cut. Lifts and the cable car are
// ways. The arrow leads him to a place near each district's middle, and the log says for each: arrived or not, metres, minutes, falls, and where he stood still; and which of the 22 ways he went.
//
//   node tools/walk-there.mjs all-districts main first --public       (and second, third, fourth, fifth, sixth: side by side)
//
// Each piece begins where the one before it ends. By script are only: the quest whose arrow he follows (it stands in his log like any other, and the game finds the way), the lens, his life after a
// fight, and where he stands when a piece begins. A district the arrow leads him to by a travel stop, or not at all, is a fault. His save is MADE: the main quest is over, and every gate is open.
import { inPocket, minds, presses, rounds, VAIN, vain } from '../chain/rounds.mjs';

export const save = 'all-over', url = '';

/** near the middle of each, on its street */
const D = {
  1: ['Dragon Gate Square', [9, 250.1, 127.1]], 2: ['West Market', [-212.8, 250.2, 103.8]], 3: ['Kitchen Line', [-168.6, 250.2, -12]], 4: ['Red Door', [153.4, 192.1, 32.8]], 5: ['Drowned Market', [122.8, 103, 111.2]],
  6: ['Hum Street', [72.8, 215.1, -139.9]], 7: ['The Well', [1.4, 211.1, 41]], 8: ['Coffin Row', [-87.2, 158.6, -84.4]], 9: ['Temple Street', [-128, 110, 9.8]], 10: ['Riverside', [-59.3, 64, -89]], 11: ['The Foundry', [-61.7, 65.1, 125.7]],
  12: ['Black Streets', [-54.4, 18.1, 120.8]], 13: ['The First Station', [-58.2, 7.3, -25.3]], 14: ['The Night Market', [0.1, 226.1, 99.6]], 15: ['White Wards', [-17.6, 344.5, -145.8]], 16: ['Hanging Village', [-175, 346, -123]], 17: ['Sparrow Town', [193.9, 103, 216]],
  18: ['Kite Roofs', [172.4, 395.1, -163.6]], 19: ['The Four Towers', [132.4, 330.2, -165]], 20: ['Cloud Gardens', [229.4, 421.7, -114.5]], 21: ['The New Tower', [61.6, 250.1, 140.6]], 22: ['Goodnight Bridge', [-31, 337.8, -61]], 23: ['Engine Row', [-227, 450.1, -167.6]], 24: ['Station Road', [180.2, 250.2, 14.6]],
};
/** places between two of them, where the shortest way isn't the one of the 22 that is wanted: first to there */
const BY = {
  tea: ['the tea terraces', [229.6, 404.1, 6.4]], gold: ['the cliff street', [-149.6, 325.2, -179]], gorge: ['the gorge stairs', [-80.4, 206.6, -177.4]], west: ['the low road, west', [4, 64.1, 59]], east: ['the low road, east', [56, 64, 85.6]], low: ['the low bridge', [-70, 160.1, -0.7]],
  brass: ['the brass yard', [-153.4, 110, 51.6]], arches: ['the arches', [-196.4, 110.1, 198]], north: ['the north road', [-106.5, 250.2, -137.9]], dam: ['the dam', [-4, 250.2, -235.3]], stair: ['the tower stair', [66, 226.1, 78.6]], bank: ['the river\'s bank', [-49.9, 64, -4]], lift: ['the dyers\' lift', [-38, 64.1, 94.8]],
  lantern: ['Lantern Terrace', [-37, 250.1, 176]], birds: ['the bird market', [192.8, 124.1, 196]], galleries: ['the hanging galleries\' fourth storey', [156.9, 270.9, 109.7]], makers: ['the kite makers\' hall', [188.6, 395.1, -229]], foot: ['the lane at the gardeners\' stair', [199.5, 395.1, -139.8]], wicket: ['the wicket over the gardeners\' stair', [208.6, 412.1, -130]],
};
/** The 22 ways, and places on each that he passes when he goes it, all of them; `m`: so near */
const WAYS = [
  ['W1', 'Dragon Gate to Station Road', [[188, 250.1, 137.5]]], ['W2', 'Dragon Gate to New Tower', [[53.3, 250.1, 143.6]]], ['W3', 'Night Market to New Tower, the tower stair', [[65, 232.1, 93], [66, 250.1, 134]]], ['W4', 'Night Market to Foundry, the dyers\' lift', [[-33.5, 211, 108.7], [-33.5, 64, 108.7], [-61.7, 65.1, 125.7]]],
  ['W5', 'Riverside to Drowned Market, the low road\'s east', [[-37, 64, 88.6], [70.4, 64, 81.6]]], ['W6', 'Riverside to Red Door, the low road\'s west', [[-13.6, 64.1, 63.4], [21.6, 64.1, 64], [125.4, 64, 42.1]]], ['W7', 'Night Market to the low road, the dyers\' lift', [[-33.5, 211, 108.7], [-33.5, 64, 108.7]]], ['W8', 'Temple Street to Foundry, the brass yard', [[-174.8, 110, 95.4], [-174.8, 64.1, 95.4]]],
  ['W9', 'Temple Street to The Well, the low bridge', [[-70, 160.1, -0.7], [11.3, 160.1, -33.3]]], ['W10', 'Hum Street to White Wards, the spiral', [[2.4, 280.3, -162.6], [13.2, 306.2, -153.2]]], ['W11', 'Hum Street to Coffin Row, the lamp bridge', [[-38.4, 206.5, -155.4], [-76.1, 206.5, -171.5]]], ['W12', 'First Station to The Well, the lift', [[-4.2, 4.2, 7.1], [-19.6, 211.1, 18.5]]],
  ['W13', 'First Station to Riverside, the winding stair', [[5, 4.2, -6.3], [-25.9, 64.2, -30]]], ['W14', 'Sparrow Town to Station Road', [[219.6, 250.2, 160], [194, 175.1, 181.7]]], ['W15', 'Sparrow Town to Red Door, the swallow walk', [[196.6, 192.1, 165], [181.6, 192.1, 85]]], ['W16', 'Kitchen Line to Station Road, the north road', [[-106.5, 250.2, -137.9], [94.8, 250.2, -146.1]]],
  ['W17', 'Coffin Row to Hanging Village, the gorge stairs', [[-79, 215.1, -186.4], [-81, 250.1, -183], [-124, 325.1, -186]]], ['W18', 'Goodnight Bridge to Hanging Village', [[-118, 337.8, -61], [-178.1, 337.8, -68.7]]], ['W19', 'Engine Row to Goodnight Bridge', [[-216.5, 450.1, -185.4], [-177.4, 362.6, -162.4]]], ['W20', 'Engine Row to Cloud Gardens, the sky cable', [[202.7, 404, 3.5], [-220.4, 450.1, -99.5]]],
  ['W21', 'Kite Roofs to Station Road, the washers\' lift', [[170, 395.1, -83.6], [180.1, 250.1, 38.4]]], ['W22', 'West Market to Foundry, Rope Street and the arches', [[-203.8, 180.2, 199.6], [-196.4, 110.1, 198], [-187, 64.1, 187]]],
].map(([id, name, at, m = 9]) => ({ id, name, at, m, been: at.map(() => false), said: false }));
/** The pieces: from which district, and then where to. The sixth is one trip over what the round leaves out: the winding stair and the dyers' lift, down and up */
const PIECES = {
  first: [1, 21, 24, 18, 20, 'tea', 23, 22], second: [22, 16, 'gold', 'gorge', 8, 6, 15, 19, 17], third: [17, 4, 'west', 10, 'east', 5, 11, 12, 13], fourth: [13, 7, 'low', 9, 'brass', 11, 'arches', 2, 3], fifth: [3, 'north', 'dam', 24, 21, 'stair', 14, 1], sixth: [13, 'bank', 'lift', 14, 11],
  /* the upper half as a stranger sees it, in two halves: from the square to the bird market, and from Station Road over the heights */ upper: [1, 'lantern', 21, 'galleries', 'birds', 24], heights: [24, 18, 'makers', 20, 'tea', 19, 15], /* he once went over its rail */ gardeners: ['foot', 'wicket', 'foot', 'wicket', 'foot', 'wicket', 'foot', 'wicket', 'foot'],
  /* the end of the second alone, for a mend there */ sparrow: [15, 19, 17],
  /* the hanging stair between them, down and up: a phone didn't have it (26 December 2026) */ 'foundry-stair': [11, 12, 11],
  /* one long trip that the arrow once lost in the Hanging Village */ towers: [23, 19], /* and back */ 'towers-back': [19, 23],
};
const place = (id) => { const [name, [x, y, z]] = D[id] ?? BY[id]; return { id, name, at: { x, y, z }, street: !D[id] }; };

/** (in the page) his arrow to that place: a quest of its own, alone in the log, so that nothing else is followed; and how it is with him */
const LEADS = (goal) => { const { mmo } = window.one; window.__goal = goal && [{ id: 'all-districts', name: 'All 24 districts', kind: 'main', state: 'running', area: goal.name, lines: [{ text: `Go to ${goal.name}` }], at: goal.at }]; if (!window.__led) { window.__led = true; const its = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(mmo), 'quests'); Object.defineProperty(mmo, 'quests', { configurable: true, get() { return window.__goal ?? its.get.call(mmo); } }); } };
/** (in the page) What he can't see from outside, where up to 5 s of running lie between two looks: every time the game itself sets him down somewhere, and who does it; every picture in which he is further on than his feet or a
 *  fall take him; and every fall, from where he left the ground to where he landed. What the walk itself does (`put`) is taken out again with `window.__seen = []` */
const EYES = () => {
  if (window.__seen) { window.__seen = []; return; } window.__seen = []; let hero = null, was = null, t = performance.now(), off = null;
  const at = (p) => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1) }), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), say = (what) => { if (window.__seen.length < 40) window.__seen.push(what); };
  const look = () => {
    requestAnimationFrame(look); const g = window.one?.game, h = g?.hero, now = performance.now(), dt = Math.max(1 / 60, Math.min(1, (now - t) / 1000)); t = now; if (!h) { hero = was = null; return; }
    if (h !== hero) { hero = h; was = null; const sets = h.teleport; h.teleport = function (p, ...more) { const from = at(this.pos), to = at(p); if (gap(from, to) > 2.5) say({ kind: 'set', from, to, by: (new Error().stack ?? '').split('\n').slice(2, 7).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/(\S*\/)?/g, '')).join(' < ') }); was = null; return sets.call(this, p, ...more); }; }
    const p = { ...h.pos }, rides = (g.rides?.rides ?? []).some((x) => x.aboard !== null); if (was && !rides && gap(p, was) > 2.5 + 60 * dt) say({ kind: 'jump', from: at(was), to: at(p), by: `${dt.toFixed(2)} s, ${h.st}` }); was = p;
    if (rides || h.grounded) { if (off && !rides && off.y - p.y > 6) say({ kind: 'fall', from: at(off), to: at(p), by: `${(off.y - p.y).toFixed(0)} m` }); off = null; } else if (!off || p.y > off.y) off ??= p;
  }; look();
};
const IS = () => {
  const o = window.one, g = o?.game; if (!g?.hero) return null; const p = o.playing, f = g.fight, h = g.hero.pos, [q] = window.__goal ?? [], r = q && o.mmo.road(q.at), use = p?.use?.(), xyz = (a) => ({ x: a.x, y: a.y, z: a.z });
  const panes = [...document.querySelectorAll('.mmo-pane, [role=dialog], dialog[open]')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })), rides = g.rides?.rides ?? [], ends = rides.flatMap((x) => x.spec.stops.map((s) => s.at)), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  return { ...xyz(h), seen: (window.__seen ?? []).splice(0), st: g.hero.st, roams: !!p?.roams, talks: !!o.words?.talking, asks: !!document.querySelector('.asks .talk-reply'), veiled: !!o.veiled, black: p?.black ?? null, down: f.fighter.down || !f.fighter.alive || !!g.hero.dead, hp: Math.round((100 * f.fighter.hp) / f.fighter.maxHp), fights: !!f.fighting, foes: Math.round(f.foes.reduce((n, x) => n + (x.alive ? Math.max(0, x.hp ?? 0) : 0), 0)),
    after: f.foes.filter((x) => x.alive && x.awake && !x.yielded && !x.gone && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 25 && Math.abs(x.pos.y - h.y) < 4).length, use: use?.word ?? null, prompt: p?.prompt ? { press: p.prompt.press, text: p.prompt.text ?? '', hold: p.prompt.hold ?? 0 } : null, pane: panes.length ? (panes[0].getAttribute('aria-label') || panes[0].textContent || 'a window').trim().slice(0, 40) : null,
    goal: q && { id: 'all-districts', at: xyz(q.at), to: xyz(r?.at ?? q.at), road: !!r, long: r ? Math.round(r.long) : null, by: r?.name ?? '' }, area: o.mmo.area?.name ?? '', /** he stands in a cage or a cabin; or the arrow's point is where one comes, and he is there */ aboard: rides.some((x) => x.aboard !== null), waits: !!r && ends.some((e) => d(e, r.at) < 4) && d(h, r.at) < 6 };
};
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), xyz = (s) => `${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}`, text = (s) => `${xyz(s)} ${s.st}, ${s.area || 'nowhere'}`;
/** s without 2.5 m of headway: he stands still, and the log says where; and so long that he gives this district up. s he waits for a lift or a cabin */
const STANDS = 6, GIVES = 60, CAGE = 150;

/** where he has got to: the arrow's own goal within 3 m, on that floor */
const there = (s, goal) => far(s, goal.at) < 3 && Math.abs(s.y - goal.at.y) < 2;
export async function goes(w, goal, said) {
  await w.p.evaluate(EYES); await w.p.evaluate(LEADS, goal); await w.wait(700); const lately = [], held = [], is = async () => { const v = await w.p.evaluate(IS).catch(() => null); if (v) held.push(...v.seen); return v; }, begun = Date.now(), turns = rounds(), trail = [], stood = [], falls = [], moved = [], names = [], turnsOf = minds(), last10 = () => w.p.evaluate(() => window.hisLooks?.(40)).catch(() => null); let pocket = 0, hands = null; let s = await is(), was = s, last = s, on = Date.now(), log = Date.now(), metres = 0, corner = null, backs = 0, side = 1, hung = false, rode = 0, stops = false, fights = 0, leaves = 0, idle = null, down = false, top = s.y, pressed = { word: '', at: -1e9, n: 0 }, why = '', seen = Date.now();
  const first = s.goal.long, facts = () => ({ metres: Math.round(metres), minutes: +((Date.now() - begun) / 60_000).toFixed(1), falls, moved, stood, fights });
  while (!why) {
    if (w.left() < 20) { why = 'the piece\'s time is over'; break; } if (turns.round(Date.now())) { why = 'he goes round in a circle without a picture: a fault of this walk'; break; } if (turns.n) await w.wait(100); turns.begins(Date.now());
    s = await is(); if (!s) { await w.wait(500); if (Date.now() - on > 60_000) why = 'no game for 60 s'; continue; }
    if (!s.aboard && !last.aboard) metres += Math.min(gap(s, last), 60); last = s; lately.push(`${xyz(s)} ${s.st}`); if (lately.length > 14) lately.shift();
    // (what the page saw in between. Whoever is beaten gets up elsewhere: that is the rule, and is told below)
    for (const { kind, from, to, by } of held.splice(0)) { if (kind === 'fall') { falls.push(`${by} from ${xyz(from)} to ${xyz(to)}`); w.say(`   A FALL of ${falls.at(-1)}`); w.say(`     he came by ${lately.join(' | ')}`); } else if (!s.down && !down) { moved.push(`${kind === 'set' ? 'set down' : 'jumped'} ${gap(from, to).toFixed(0)} m, from ${xyz(from)} to ${xyz(to)}`); w.say(`   THE GAME MOVES HIM: ${moved.at(-1)}, by ${by}`); } }
    if (s.st === 'glide') { why = `the umbrella opened at ${xyz(s)}: he has come over an edge`; break; }
    if (s.down) { if (!down) w.say(`   HE IS BEATEN, or has fallen to his death: ${text(s)}`); down = true; await w.wait(500); if (Date.now() - on > 60_000) why = 'he lies there for 60 s'; continue; } if (down) { why = `he was beaten or fell to his death; now he stands at ${xyz(s)}`; break; }
    for (const way of WAYS) for (const [i, [x, y, z]] of way.at.entries()) if (!way.been[i] && gap(s, { x, y, z }) < way.m) { way.been[i] = true; if (way.been.every(Boolean)) w.say(`   ${way.id} IS WALKED: ${way.name}`); }
    if (there(s, goal)) break; if (s.area && s.area !== names.at(-1)) names.push(s.area);
    if (s.goal.by === 'a travel stop' || !s.goal.road) { if (!stops) { stops = Date.now(); w.say(`   the arrow ${s.goal.road ? 'leads to a travel stop' : 'knows no way'} at ${text(s)}`); } if (Date.now() - stops > 6000) { why = s.goal.road ? 'the arrow leads him to a travel stop: nobody can walk there' : 'the arrow knows no way there on foot'; break; } } else stops = false;
    if (gap(s, was) > 2.5) { if (hung) { stood.at(-1).s = Math.round((Date.now() - on) / 1000); hung = false; w.say(`     and he got on: ${await w.p.evaluate(() => window.hisLooks?.(16)).catch(() => null) ?? 'nobody kept it'}`); } was = s; on = Date.now(); trail.push({ x: s.x, z: s.z }); if (trail.length > 12) trail.shift(); if (trail.length > 6) backs = Math.max(0, backs - 0.1); }
    if (Date.now() - log > 30_000) { log = Date.now(); w.say(`      ${text(s)}; ${gap(s, goal.at).toFixed(0)} m off, arrow at ${xyz(s.goal.to)}, ${s.goal.long ?? '?'} m on foot${s.goal.by ? ` by ${s.goal.by}` : ''}${s.aboard ? ', aboard' : s.waits ? ', waits for the lift' : ''}`); }
    // (he hangs by his hands and nobody asked for it: up over it, or where the arrow is below him, or up didn't help, he lets go, by the key the screen names there. On the stair from the Foundry down he hung for 77 s and gave the district up. 26 December 2026)
    if (s.st === 'hang' && Date.now() - on > 3000) { const again = hands && gap(hands, s) < 2 && Date.now() - hands.t < 15_000, up = s.goal.to.y > s.y - 0.5 && !again; hands = { x: s.x, y: s.y, z: s.z, t: Date.now() }; w.say(`   HE HANGS BY HIS HANDS at ${text(s)}, the arrow at ${xyz(s.goal.to)}; his last 7 s: ${await w.p.evaluate(() => window.hisLooks?.(28)).catch(() => null) ?? 'nobody kept them'}`); await w.key(up ? 'Space' : 'ShiftLeft'); await w.wait(900); const n = await is(); w.say(`     he ${up ? 'climbs up' : 'lets go'}, and is ${n ? text(n) : 'gone'}`); corner = null; continue; }
    // (the arrow changes its mind, or points into the pocket beside Drowned Market: then his last 10 s, with his place, its point, the metres and the name it goes by)
    { const said = turnsOf(s.goal.by, Date.now()); if (said) w.say(`   THE ARROW CHANGES ITS MIND: by ${said.map((q) => q || 'no name').join(', then ')}; ${text(s)}; his last 10 s: ${await last10() ?? 'nobody kept them'}`); if (s.goal.road && inPocket(goal.name, s.goal.to) && Date.now() > pocket) { pocket = Date.now() + 15_000; w.say(`   THE ARROW POINTS INTO THE POCKET beside Drowned Market: ${xyz(s.goal.to)}, ${s.goal.long ?? '?'} m by ${s.goal.by || 'no name'}; ${text(s)}; his last 10 s: ${await last10() ?? 'nobody kept them'}`); } }
    if (s.pane && !s.talks && !s.asks) { await w.key('Escape'); await w.wait(700); if ((await is())?.pane) await w.p.evaluate(() => { [...document.querySelectorAll('.mmo-x')].find((e) => e.checkVisibility())?.click(); }); await w.wait(300); continue; }
    if (s.asks) { await w.key('Digit1', 1800); await w.wait(500); continue; } if (s.talks) { await w.key('Enter'); await w.wait(700); on = Date.now(); continue; } if (!s.roams || s.veiled || s.black) { await w.wait(400); if (Date.now() - on > 90_000) why = `something is played and never ends, at ${text(s)}`; continue; }
    if (s.after && s.fights && Date.now() > leaves) { const r = await w.e.fight(60, () => false); fights++; w.say(`   a fight at ${xyz(s)}: ${JSON.stringify({ won: r.won, down: r.down, secs: r.secs })}`); /* (they don't reach each other: he leaves them alone for a while and walks on) */ const n = await is(); idle = n && !r.down ? vain(idle, { at: n, ms: r.secs * 1000, hurt: Object.keys(r.by).length > 0, before: s.foes, after: n.foes }) : null; if (idle?.ms >= VAIN) { w.say(`   NOBODY LANDS A BLOW, for ${Math.round(idle.ms / 1000)} s: he stands at ${text(n)}; he walks on`); idle = null; leaves = Date.now() + 12_000; } await w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive && !f.down) f.hp = f.maxHp; }); on = Date.now(); continue; }
    // a lift: he stands where it comes, steps in, and lets it take him
    if (s.aboard) { rode ||= Date.now(); on = Date.now(); if (Date.now() - rode > CAGE * 1000) why = `the lift has him and goes nowhere for ${CAGE} s, at ${xyz(s)}`; /* (it stands at the storey of the arrow's point: there he steps out, as anybody does. Up and down he rode for 150 s in five lifts, and for 11 minutes in the washers', where the point lies 17 m off) */ else if (Math.abs(s.goal.to.y - s.y) < 0.6 && far(s, s.goal.to) > 0.8 && far(s, s.goal.to) < 40) await w.e.walk(s.goal.to.x, s.goal.to.z, 0.4, 1.5, { flat: true }); else await w.wait(300); continue; } rode = 0;
    const word = presses(s); if (word !== null && !/^(Take the lift to|Travel|Read|Eat|Sit|Buy)/.test(word)) { if (word !== pressed.word) pressed = { word, at: -1e9, n: 0 }; if (Date.now() - pressed.at > 4000 && pressed.n < 4) { pressed.at = Date.now(); pressed.n++; w.say(`   he presses "${word}" at ${text(s)}`); if (s.prompt?.hold) { await w.p.keyboard.down('KeyE'); await w.wait(s.prompt.hold * 1000 + 400); await w.p.keyboard.up('KeyE'); } else await w.key({ jump: 'Space', grapple: 'KeyQ', attack: 'KeyC' }[s.use ? '' : s.prompt.press] ?? 'KeyE'); await w.wait(1500); continue; } }
    const { to } = s.goal, still = (Date.now() - on) / 1000; if (s.waits) { if (still > CAGE) { why = `no lift came for ${CAGE} s, at ${xyz(s)}`; break; } if (far(s, to) > 0.5) await w.e.walk(to.x, to.z, 0.4, 2, { flat: true }); else await w.wait(400); continue; }
    if (still > STANDS && !hung) { hung = true; stood.push({ at: xyz(s), to: xyz(to), s: 0 }); w.say(`   HE STANDS STILL at ${text(s)}, the arrow at ${xyz(to)}`); w.say(`     his last 7 s: ${await w.p.evaluate(() => window.hisLooks?.(28)).catch(() => null) ?? 'nobody kept them'}`); } if (still > GIVES) { stood.at(-1).s = Math.round(still); why = `nothing brings him on from ${text(s)}, the arrow at ${xyz(to)}`; break; }
    if (!corner || far(s, corner) < 0.7 || Math.abs(corner.y - s.y) > 1.5 || Date.now() - corner.t > 5000 || gap(corner, to) < 0.6) corner = { ...to, t: Date.now() };
    // (through a corner he runs on, as anybody does: waiting before it he and the arrow waited for each other. And round a post he goes by a step to the side)
    if (far(s, corner) < 0.5 && far(corner, goal.at) > 0.5) { const l = trail.findLast((q) => far(q, corner) > 1) ?? s, d = far(l, corner) || 1, c = corner; corner = null; await w.e.walk(c.x + (c.x - l.x) / d, c.z + (c.z - l.z) / d, 0.2, 1, { flat: true }); await w.wait(100); continue; }
    /* (standing still for a moment beside a corner moves the arrow on, running over it to and fro doesn't) */ if (still > 1.5 && still <= 2.5 && far(s, corner) < 2) { await w.wait(1200); continue; }
    if (still > 2.5 && still < STANDS - 1) { const d = far(s, corner) || 1, k = ((side = -side) * 0.9) / d; await w.e.walk(s.x + (corner.z - s.z) * k + ((corner.x - s.x) * 0.3) / d, s.z - (corner.x - s.x) * k + ((corner.z - s.z) * 0.3) / d, 0.2, 0.7, { flat: true }); await w.e.walk(corner.x, corner.z, 0.35, 0.8, { flat: true }); continue; }
    if (far(s, corner) < 0.3) { await w.wait(300); corner = null; continue; }
    // (hung somewhere: back a few steps the way he came, further each time, and once more. No leap: over a railing it would be a short cut)
    if (still > STANDS + 3 * (1 + Math.floor(backs)) && backs < 8 && trail.length > 2) { backs = Math.floor(backs) + 1; for (const t of trail.slice(-(1 + 2 * backs)).reverse()) await w.e.walk(t.x, t.z, 0.5, 3, { flat: true }); corner = null; continue; }
    await w.e.walk(corner.x, corner.z, 0.35, 5, { flat: true, run: true, until: async () => { const n = await is(); return !n || !n.roams || n.talks || n.down || n.aboard || n.st === 'glide' || (n.after && n.fights) || gap(n.goal.to, to) > 0.6 || there(n, goal); } });
  }
  await w.e.free(); s = (await is()) ?? s; const f = facts(), right = !why; if (!right) said.whole = false;
  const line = `${goal.street ? 'by way of ' : `D${goal.id} `}${goal.name}: ${right ? 'arrived' : 'NOT ARRIVED'}, ${f.metres} m on foot (the arrow said ${first ?? '?'}), ${f.minutes} min, ${f.falls.length} falls, moved by the game ${f.moved.length} times, stood still ${f.stood.length} times${f.stood.length ? ` (${f.stood.map((x) => `${x.at} for ${x.s} s, arrow at ${x.to}`).join('; ')})` : ''}, ${f.fights} fights`;
  w.check(line, right && !f.falls.length && !f.moved.length, `${why || `over ${names.join(', ') || s.area}`}${f.falls.length ? `; falls: ${f.falls.join('; ')}` : ''}${f.moved.length ? `; ${f.moved.join('; ')}` : ''}`); return right;
}

const piece = (name, all) => [name, 1100, async (w) => {
  const [from, ...to] = all.map(place), said = { whole: true }; await w.put([from.at.x, from.at.y, from.at.z], 0, 3500); w.say(`   he begins in ${from.name}, at ${w.text(await w.is())}`);
  // (one he can't walk to is a fault; the piece goes on from there all the same, put there by script, and says so)
  for (const goal of to) if (!(await goes(w, goal, said))) { if (w.left() < 60) break; await w.put([goal.at.x, goal.at.y, goal.at.z], 0, 3500); w.say(`   PUT THERE BY SCRIPT, so that the rest is walked too: ${goal.name}`); }
  await w.p.evaluate(LEADS, null); w.say(`   THE WAYS HE WENT: ${WAYS.filter((x) => x.been.every(Boolean)).map((x) => x.id).join(', ') || 'none'}`); w.check(`the whole piece on foot: ${all.map((x) => (D[x] ? `D${x}` : x)).join(', ')}`, said.whole);
}];
export default [
  ['the page', 240, async (w) => { if (await w.open()) { await w.wait(2500); w.check('he walks himself', (await w.p.evaluate(IS))?.roams === true, w.text(await w.is())); } }],
  ...Object.entries(PIECES).map(([name, all]) => piece(name, all)),
];
