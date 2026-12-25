// The whole main quest, one mission after the other, each from the save the one before it LEFT: .github/workflows/chain.yml plays it, one machine per mission.
// Nothing is made or moved by script: a new player presses Play on the front page, and from then on he goes where the arrow points, fights whoever comes at him,
// presses what is offered there, and each mission's own hands (tests/one/m<N>-keys.ts) play its beats. So every way from one mission to the next is really walked.
//
//   node tools/chain/hands.mjs m3 <folder of the game> <folder for the hands>
//   HANDS_DIR=<that folder> LEAVES=<folder> node tools/walk.mjs the-chain https://raynos.github.io/nine-dragon-clean-room m3
//
// He begins with tools/saves/left.json if it is there: the file `left.json` that the piece before wrote into LEAVES. Without it he is new. It is written only when the mission is over.
// WAY=cut|turn|hand is his choice in mission 20. By script are only: the lens is turned to where he goes (as a mouse would), and a journey by the map's stops.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { BUILT, HANDS_OF, usual } from '../chain/missions.mjs';
import { cornerOf, leaps, offLedge, passed, presses, REACH, rounds } from '../chain/rounds.mjs';
import { counts } from '../chain/tumbles.mjs';
import { watches } from '../chain/stands.mjs';
import { watchesDrawn } from '../chain/drawn.mjs';
import { asks } from '../chain/streets.mjs';

const ID = process.env.MISSION ?? process.argv.find((x) => /^m\d+$/.test(x)) ?? 'm1', LEFT = join(import.meta.dirname, '../saves/left.json'), had = existsSync(LEFT) ? JSON.parse(readFileSync(LEFT, 'utf8')) : null, { HANDS_DIR, LEAVES, SLOW, WAY } = process.env;
/** (tools/walk.mjs looks into the save's parts: they lie open in the file, and it writes them as the page does) */ const opened = (v) => { try { const o = JSON.parse(v); return JSON.stringify(o) === v ? o : v; } catch { return v; } };
if (had) writeFileSync(LEFT, JSON.stringify({ ...had, kept: Object.fromEntries(Object.entries(had.kept).map(([k, v]) => [k, typeof v === 'string' ? opened(v) : v])) }));
export const save = had ? 'left' : undefined, url = process.env.COMMIT ? '?stories=all' : '';
/** hands that ask the running game's own modules come with a build of the same commit; the others lie beside the public game and are fetched into it */
export const brings = process.env.COMMIT || BUILT.includes(ID) ? [HANDS_OF[ID][0]] : [];

/** (in the page) how it is with him and with the mission */
const IS = (m) => {
  const o = window.one, g = o?.game, q = o?.visit?.quests; if (!g?.hero || !q) return null; const p = o.playing, f = g.fight, h = g.hero.pos, main = o.mmo.quests.filter((x) => x.kind === 'main'), goal = main.find((x) => x.at) ?? null;
  if (goal && o.mmo.followed !== goal.id) o.mmo.followed = goal.id; const r = goal && o.mmo.road(goal.at), xyz = (a) => a && { x: a.x, y: a.y, z: a.z }, use = p?.use?.();
  const panes = [...document.querySelectorAll('.mmo-pane, [role=dialog], dialog[open]')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })); /* (the map and his bag always lie in the page, unseen) */
  /* (the page itself counts how often he goes down: a beat that is lost begins again between two looks, and mission 20 was called "beaten 0 times" with her last stage lost once. 24 December 2026) */ if (window.hisDowns?.of !== f) { window.hisDowns = { of: f, n: window.hisDowns?.n ?? 0, blow: null }; f.on((e) => { if (e.type === 'hero_down') window.hisDowns.n++; if (e.type === 'hurt') window.hisDowns.blow = { at: performance.now(), by: e.tell?.foe?.name ?? e.tell?.foe?.kind ?? '?' }; }); }
  const blow = window.hisDowns.blow; return { downs: window.hisDowns.n, tumbled: window.hisFalls ?? [], stood: window.hisStands ?? [], drawn: window.hisDrawn?.wrong ?? [], blow: blow && performance.now() - blow.at < 3000 ? `${((performance.now() - blow.at) / 1000).toFixed(1)} s after a blow by ${blow.by}` : '', x: h.x, y: h.y, z: h.z, st: g.hero.st, done: q.done(m), on: !!q.on(m), step: q.step(m)?.id ?? null, beat: o.visit.file.mine.live.get('beat')?.at[m] ?? null, roams: !!p?.roams, hands: p?.hands ?? 'all', talks: !!o.words?.talking, asks: !!document.querySelector('.asks .talk-reply'), veiled: !!o.veiled,
    black: p?.black ?? null, down: f.fighter.down || !f.fighter.alive || !!g.hero.dead, hp: Math.round((100 * f.fighter.hp) / f.fighter.maxHp), fights: !!f.fighting, foes: Math.round(f.foes.reduce((n, x) => n + (x.alive ? Math.max(0, x.hp ?? 0) : 0), 0)), after: f.foes.filter((x) => x.alive && x.awake && !x.yielded && !x.gone && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 25 && Math.abs(x.pos.y - h.y) < 4).length,
    hint: ((b) => (b && !b.hidden ? b.textContent : null))(document.querySelector('.hint-box')),
    use: use?.word ?? null, prompt: p?.prompt ? { press: p.prompt.press, text: p.prompt.text ?? '', hold: p.prompt.hold ?? 0 } : null, pane: panes.length ? ((panes[0].querySelector('strong, h1, h2')?.textContent || panes[0].getAttribute('aria-label') || '').trim().slice(0, 40) || 'a window') : null, paused: document.body.classList.contains('paused'),
    goal: goal && { id: goal.id, name: goal.name, says: goal.lines?.[0]?.text ?? '', at: xyz(goal.at), to: xyz(r?.at ?? goal.at), road: !!r, long: r ? Math.round(r.long) : null, by: r?.name ?? '', tells: r?.says ?? '' }, mains: main.map((x) => `${x.id}: ${x.lines?.[0]?.text ?? ''}`), area: o.mmo.area?.name ?? '' };
};
/** (in the page) what is round him, for the log, when he is held: how far it is free at the height of his knee and his chest, who stands by, and what the beat wants of him. In the market of mission 19 he stood
 *  for 200 s, 5 m before the switch, and nobody could say what held him (24 December 2026) */
const ROUND = () => {
  const g = window.one?.game, p = window.one?.playing, h = g?.hero?.pos; if (!h) return 'no game'; const n = (v) => (v ? [v.x, v.y ?? 0, v.z].map((q) => q.toFixed(1)).join(' ') : 'none'), { phys } = g.fight;
  const free = (y) => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180, hit = phys.cast(h.x, h.y + y, h.z, Math.sin(r), 0, Math.cos(r), 6); if (!hit) return '6+'; const far = hit.distance ?? hit.toi ?? hit.t ?? hit.d; return typeof far === 'number' ? far.toFixed(1) : 'hit'; }).join(' ');
  const men = g.fight.foes.filter((q) => Math.hypot(q.pos.x - h.x, q.pos.z - h.z) < 12 && Math.abs(q.pos.y - h.y) < 4).map((q) => `${q.name ?? q.kind ?? '?'} at ${n(q.pos)}${['alive', 'awake', 'yielded', 'gone'].filter((k) => q[k]).map((k) => ` ${k}`).join('')}`);
  return `free from +z round over +x, m, knee ${free(0.4)}, chest ${free(1.2)}; the beat's next place ${n(p?.to)} in its own metres, hands ${p?.hands ?? 'all'}, prompt ${p?.prompt?.text ?? 'none'}; by him ${men.join(', ') || 'nobody to fight'}`;
};
/** (in the page) all he owns and has done, to be compared where the next piece begins */
const HAS = () => { const { visit, mmo } = window.one, { person } = visit.earner, h = window.one.game.hero.pos; return { level: person.level, xp: person.xp, coins: person.coins, bag: mmo.bag.map((x) => x.name).sort(), worn: Object.fromEntries(Object.entries(mmo.worn).map(([k, v]) => [k, `${v.name} ${v.level}`])), parts: mmo.parts, over: visit.quests.save.over.map((x) => x.id).sort(), at: [h.x, h.y, h.z].map((v) => +v.toFixed(1)) }; };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), text = (s) => (s ? `${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)} ${s.st}, health ${s.hp} %, ${s.area}${s.roams ? '' : ', something is played'}${s.beat ? `, beat ${s.beat}` : ''}${s.step ? `, step ${s.step}` : ''}${s.after ? `, ${s.after} after him` : ''}${s.use ? ` [${s.use}]` : ''}${s.prompt ? ` {${s.prompt.press} ${s.prompt.text}}` : ''}` : 'no game');
const reads = (w, what, arg) => w.p.evaluate(what, arg).catch(() => null);
/** up to five of those who are still after him: name, what they do, health, place */
const foes5 = (w) => reads(w, () => window.one.game.fight.foes.filter((x) => x.alive && x.awake && !x.yielded && !x.gone).map((x) => ({ name: x.name ?? x.kind, st: x.st, hp: Math.round(x.hp), at: [x.pos.x, x.pos.y, x.pos.z].map((v) => +v.toFixed(1)) })).slice(0, 5));

/** What the page itself has kept of him in the middle of a mission, on his way between two beats: whoever closes the page there and opens it again goes on from it, and so may he (left.json in tools/saves).
 *  LEAVES/beat-<beat>.json: the first of each beat, last.json: the newest. Mission 16, whose last beat has 900 m of way in it, 24 December 2026 */
async function between(w, beat) {
  if (!LEAVES) return; const is = await reads(w, HAS), all = await w.p.context().storageState().catch(() => null), kept = Object.fromEntries((all?.origins[0]?.localStorage ?? []).map((x) => [x.name, opened(x.value)])); if (!is || !Object.keys(kept).length) return;
  mkdirSync(LEAVES, { recursive: true }); const text = JSON.stringify({ row: 'Continue', after: `${ID}, beat ${beat}`, is, kept }), first = join(LEAVES, `beat-${beat}.json`); if (!existsSync(first)) { writeFileSync(first, text); w.say(`   the page keeps him at beat ${beat}: beat-${beat}.json`); } writeFileSync(join(LEAVES, 'last.json'), text);
}

/** the address of this mission's hands in the page */
async function handsIn(w) {
  const [path, name] = HANDS_OF[ID]; if (w.brings[path]) return [w.brings[path], name];
  await w.p.context().route('**/walk-hands/*', (way) => { const at = join(HANDS_DIR, new URL(way.request().url()).pathname.split('/').at(-1)); return existsSync(at) ? way.fulfill({ status: 200, contentType: extname(at) === '.js' ? 'text/javascript' : 'application/octet-stream', body: readFileSync(at) }) : way.fulfill({ status: 404, body: '' }); });
  return [`${new URL(w.p.url()).origin}/walk-hands/walk-0.js`, name];
}

/** A page that works at one thing for ever answers nothing, and whoever asks it waits as long: mission 3 stood so for 24 minutes, and its log said nothing (24 December 2026). So it is asked every
 *  10 s by the wall clock, two things: are you there (that needs no picture, only the page's own thread), and when did you work out your last picture, and is the graphics chip lost.
 *  No answer for 90 s: it is stopped where it is, the log says in which functions, and the walk ends. It answers, but its last picture is 90 s old: the log says that */
const THERE = () => {
  const o = window.one, h = o?.game?.hero?.pos, p = window.__pictures, r = o?.screen?.renderer; let lost = null; try { lost = r?.backend?.gl?.isContextLost?.() ?? r?._isDeviceLost ?? null; } catch { /* no chip to ask */ }
  return JSON.stringify({ him: h ? [h.x, h.y, h.z].map((v) => +v.toFixed(1)) : null, area: o?.mmo?.area?.name ?? null, pictures: p?.made ?? 0, ago: p ? Math.round((performance.now() - p.at) / 1000) : null, 'chip lost': lost });
};
async function dog(w) {
  const real = w.p.context().pages().at(-1), cdp = await w.p.context().newCDPSession(real); let heard = performance.now(), asked = false, last = 'nothing yet', dark = false; await cdp.send('Debugger.enable', { maxScriptsCacheSize: 1 });
  const nap = (ms) => new Promise((r) => { setTimeout(r, ms); }), stack = (f) => f.slice(0, 14).map((c) => `      ${c.functionName || '(nameless)'} ${c.url.split('/').at(-1)}:${c.location.lineNumber + 1}:${c.location.columnNumber + 1}`).join('\n');
  const looks = setInterval(async () => {
    if (!asked) {
      asked = true; cdp.send('Runtime.evaluate', { expression: `(${THERE})()`, returnByValue: true }).then((r) => {
        heard = performance.now(); asked = false; if (!r.result?.value) return; last = r.result.value; const { ago } = JSON.parse(last), old = ago !== null && ago > 90; if (old && !dark) console.log(`   NOT DRAWING: the page answers, but its last picture is ${ago} s old: ${last}`); dark = old;
      }).catch(() => { asked = false; });
    }
    if (performance.now() - heard < 90_000) return; clearInterval(looks);
    console.log(`   NOT THE PAGE HANGS: a plain question, one that needs no picture, has had no answer for 90 s. Its last answer: ${last}`);
    // (three looks, a second apart: what is in all of them is what never ends)
    for (let i = 0; i < 3; i++) { const paused = new Promise((r) => { cdp.once('Debugger.paused', r); }); await Promise.race([cdp.send('Debugger.pause'), nap(5000)]).catch(() => {}); const at = await Promise.race([paused, nap(15_000)]); console.log(at ? `   SCRIPT IS AT WORK, in\n${stack(at.callFrames)}` : '   NO SCRIPT CAN BE STOPPED there: the thread sits in a call of the browser\'s own that doesn\'t come back, such as one to the graphics chip'); if (!at) break; await cdp.send('Debugger.resume').catch(() => {}); await nap(1000); }
    process.exit(1);
  }, 10_000); looks.unref?.();
}
const page = ['the page', 240, async (w) => {
  if (!(await w.open())) return; await dog(w); if (ID === 'm20' && WAY) await w.p.evaluate((x) => { sessionStorage.setItem('m20 way', x); }, WAY); await w.wait(3000); const is = await reads(w, HAS); w.say('   he has', JSON.stringify(is));
  if (!had) { w.check('nobody has played here before: he is new', is && !is.over.length && is.level === 1, JSON.stringify(is)); return; }
  if (had.made) { w.say(`   HIS SAVE IS MADE, ${had.made}`); w.check('the made save opens', is?.over.includes(had.after), JSON.stringify(is)); return; }
  const { is: was } = had; for (const k of ['level', 'xp', 'coins', 'bag', 'worn', 'parts', 'over']) w.check(`his ${k} ${k === 'over' ? '(what he has done) ' : ''}came with him`, JSON.stringify(is?.[k]) === JSON.stringify(was[k]), JSON.stringify(is?.[k]) === JSON.stringify(was[k]) ? '' : `he left with ${JSON.stringify(was[k])}, and now it is ${JSON.stringify(is?.[k])}`);
  /* (in the middle of a mission the page keeps the last safe floor, not the step he was on) */ if (/, beat /.test(had.after)) { w.say(`   PAGE OPENED AGAIN in ${had.after}: he was at ${was.at}, and stands at ${is?.at}`); return; }
  w.check('he stands where he left', is && Math.hypot(...is.at.map((v, i) => v - was.at[i])) < 3, `left at ${was.at}, now ${is?.at}`);
}];

/** where he is just now, for whoever asks from outside the page */
let last = 'he has not begun';
/** Whoever goes round and round finds something new for ever: at twice the mission's usual time the log says so, with place and step, and so does the file slow.txt in SLOW (chain-piece.yml hands it out
 *  while he plays on). At three times it ends. By the wall clock: in a walk Date.now() is the page's time, and that stands still in a circle */
function clock(w) {
  /* (away from GitHub nobody pays by the minute, and a busy Mac plays at a third of its pace: from 15 on 150 minutes there. Who stands still is ended by STUCK and BEAT all the same) */ const ends = /* (a slow machine is no fault of the clean run: chain-piece.yml ends it at 170) */ process.env.STRICT ? 155 * 60_000 : !process.env.GITHUB_ACTIONS && +ID.slice(1) >= 15 ? 150 * 60_000 : 3 * usual(ID) * 1000;
  const begun = performance.now(), most = usual(ID) * 1000, says = (word) => { const line = `NOT SO FAST: ${ID} ${word} after ${((performance.now() - begun) / 60_000).toFixed(0)} min, usual are ${(most / 60_000).toFixed(0)}: ${last}`; console.log(`   ${line}`); if (SLOW) { mkdirSync(SLOW, { recursive: true }); writeFileSync(join(SLOW, 'slow.txt'), `${line}\n`); } };
  const looks = setInterval(async () => {
    const t = performance.now() - begun; if (t > ends) { says('is ended'); if (SLOW) writeFileSync(join(SLOW, 'ended'), ''); process.exit(1); }
    if (t < 2 * most || clock.said) return; clock.said = true; if (SLOW) { mkdirSync(SLOW, { recursive: true }); await Promise.race([w.p.screenshot({ path: join(SLOW, 'slow.jpg'), type: 'jpeg', quality: 70 }).catch(() => {}), new Promise((r) => { setTimeout(r, 20_000); })]); } says('still plays');
  }, 5000); looks.unref?.(); return () => clearInterval(looks);
}

/** what stands in the streets because of what he did, beside what his story asks for (tools/chain/streets.mjs) */
const street = async (w, when) => { const q = await w.p.evaluate(asks).catch(() => null); if (!q) return; w.say(`   in the streets because of him (${when}): ${q.stands.length} places${q.stands.length ? `: ${q.stands.join('; ').slice(0, 600)}` : ''}`); for (const x of q.unlike) w.say(`   NOT AS HIS STORY SAYS (${when}): ${x}`); };
/** s without anything new until he gives up: he has gone nowhere, no beat and no step has come */
const STUCK = 75, /** s: the same inside a beat. One lasts 150 s for whoever only stands there (the roof of mission 6), and was ended 2 s too soon */ BEAT = 200;
const plays = [ID, 3000, async (w) => {
  const rings = clock(w); try { await played(w); } finally { rings(); }
}];
async function played(w) {
  const [at, name] = await handsIn(w); await w.p.evaluate(counts); await w.p.evaluate(watches); await w.p.evaluate(watchesDrawn); await street(w, 'he begins'); let told = 0, misdrawn = 0, hung = null, ledge = null, stood = null, health = 100, played = 0, fell = 0, him = false, was = null, still = Date.now(), log = 0, falls = 0, drops = 0, tumbled = 0, caught = 0, looked = 0, waits = 0, waited = -1e9, downs = false, knows = 0, dropped = 0, rose = 0, pressed = { word: '', at: -1e9, n: 0 }, been = '', deeds = '', off = 0, corner = null, leapt = null, moved = Date.now(), backs = 0, sides = 1, foes = 0, hint = null, through = { k: '', n: 0 }, freed = 0, nears = 0, leaves = 0, hands = null; const trail = [], looks = [], begun = Date.now(), turns = rounds();
  const starts = async () => { if (him) return; him = true; await w.p.evaluate(async ([a, n]) => { window.him = (await import(a))[n](); }, [at, name]); }, stops = async () => { if (!him) return; him = false; await w.p.evaluate(() => { window.him?.stop(); window.him = null; }); };
  const news = () => { still = Date.now(); };
  /* (to and fro over one corner is no headway: in mission 8 he did it for 2,300 s and nothing said so. A place counts as new until he has come to it four times within two minutes. 24 December 2026) */ const seen = new Map(), fresh = (q) => { const k = [q.x, q.y, q.z].map((v) => Math.round(v / 3)).join(), t = Date.now(), all = (seen.get(k) ?? []).filter((x) => t - x < 120_000); all.push(t); seen.set(k, all); return all.length < 4; };
  /* (where he was and where the arrow stood, once a second: for a stop that comes of the arrow the last two minutes go into the log. Goodnight Bridge in 15 and 20, 24 December 2026) */
  const steps = [], notes = (q) => { if (!q?.goal || Date.now() - (steps.at(-1)?.t ?? 0) < 1000) return; const f = (p) => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' '); steps.push({ t: Date.now(), y: q.y, says: `${((Date.now() - begun) / 1000).toFixed(0)} s ${f(q)}, arrow ${f(q.goal.to)}, ${q.goal.long ?? '?'} m by ${q.goal.by || 'here'}` }); if (steps.length > 120) steps.shift(); };
  while (w.left() > 30) {
    // (a round in which he waited for nothing: the page's time has stood still. Fifty of them are a circle, and no limit that counts by that time would ever speak)
    if (turns.round(Date.now())) { await stops(); w.check(`${ID} goes on`, false, `HE GOES ROUND IN A CIRCLE: ${turns.n} rounds without a single picture, pressing nothing and walking nowhere: ${last}; corner ${JSON.stringify(corner)}; pressed last ${JSON.stringify(pressed)}`); return; }
    if (turns.n) await w.wait(100); turns.begins(Date.now()); const s = await reads(w, IS, ID); if (!s) { await w.wait(500); if (Date.now() - still > 120_000) { w.check('the game stays there', false, 'no game for 120 s'); return; } continue; } if (s.done) break;
    notes(s); /* (over an edge: how he came there) */ if (s.roams && steps.length > 5 && s.y < steps.at(-5).y - 15 && Date.now() - fell > 15_000) { fell = Date.now(); w.say(`   HE HAS GONE OVER AN EDGE: ${steps.slice(-10).map((q) => q.says).join(' | ')}`); } if (s.hint && s.hint !== hint) w.say(`   the screen teaches him "${s.hint}"`); hint = s.hint;
    last = `${text(s)}; goal ${s.goal ? `${s.goal.name}: ${s.goal.says}, ${far(s, s.goal.at).toFixed(0)} m off` : 'none'}`;
    const deed = `${s.on} ${s.step} ${s.beat} ${s.roams}`; if (deed !== deeds) { deeds = deed; news(); backs = 0; w.say(`   ${s.on ? '' : 'not begun yet, '}${text(s)}`); } if (!was || Math.hypot(s.x - was.x, s.y - was.y, s.z - was.z) > 2.5) { was = s; moved = Date.now(); if (backs < 8 && fresh(s)) news(); } { const l = trail.at(-1); if (s.roams && (!l || far(s, l) > 1)) { trail.push({ x: s.x, y: s.y, z: s.z }); if (trail.length > 40) trail.shift(); } }
    /* (a long fight is news as long as his blows land: Madam Rain had 242 of 1841 left when he was called stuck, 24 December 2026) */ if (s.fights && s.foes < foes) news(); foes = s.foes;
    /* (what he loses without a fight: a shot from a red line, a fall) */ if (health - s.hp >= 8 && !s.after) w.say(`   he loses ${health - s.hp} % with nobody after him: ${text(s)}`); health = s.hp;
    /* (in a beat the log speaks every 20 s: how he came over the side of the train in mission 19 nobody could say. The last looks before a fall, half a second apart. 24 December 2026) */ if (s.roams) looks.length = 0; else { /* (a scene that sets him down elsewhere is no fall) */ if (looks.length && Math.hypot(s.x - looks.at(-1).x, s.z - looks.at(-1).z) > 9) looks.length = 0; { /* (what he is given back at the start of a fight, src/duel/breathes.ts, comes and goes between two lines of the log) */ const low = looks.filter((q) => q.beat === s.beat && Date.now() - q.t < 2600).reduce((m, q) => Math.min(m, q.hp), 101); if (low < 101 && s.hp - low >= 12 && s.hp < 100 && Date.now() - rose > 6000) { rose = Date.now(); w.say(`   he gets health back: ${low} % to ${s.hp} % within 2.6 s, ${text(s)}`); } } looks.push({ t: Date.now(), beat: s.beat, hp: s.hp, x: s.x, y: s.y, z: s.z, says: `${s.x.toFixed(1)} ${s.y.toFixed(1)} ${s.z.toFixed(1)} ${s.st} ${s.hp} %${s.blow ? `, ${s.blow}` : ''}` }); if (looks.length > 10) looks.shift(); if (looks.length > 2 && s.y < looks.at(-3).y - 4 && s.y > looks.at(-3).y - 40 && Date.now() - dropped > 10_000) { dropped = Date.now(); w.say(`   HE DROPS in the beat ${s.beat}: ${looks.map((q) => q.says).join(' | ')}`); } }
    if (s.downs > knows) { falls += s.downs - knows; w.say(`   HE IS BEATEN${s.down ? '' : ', and it has begun again already'}: ${text(s)}`); } else if (s.down && !downs) { drops++; w.say(`   HE IS SET BACK after a fall, his health at 0 for a moment, and the fight counts no defeat: ${text(s)}`); } knows = s.downs; downs = s.down; for (const f of s.tumbled.slice(looked)) { if (f.how === 'fell') tumbled++; if (f.how === 'caught') caught++; w.say(`   ${{ fell: 'HE FALLS', caught: 'HE CATCHES HIMSELF by the umbrella, a line or a dive', scene: 'the scene lets him drop' }[f.how]}, ${f.says}: ${text(s)}`); } looked = s.tumbled.length; for (const it of s.stood.slice(told)) w.say(`   HE STOOD ON ONE SPOT, his hands free and nobody after him: ${it}; now ${text(s)}`); told = s.stood.length; for (const it of s.drawn.slice(misdrawn)) w.say(`   DRAWN ELSEWHERE than it stands: ${it}; ${text(s)}`); misdrawn = s.drawn.length;
    if (Date.now() - log > 20_000) { log = Date.now(); /* (a duel, and nobody is after him: in mission 18 Zhen was not there for 200 s, and only a second try went on. 24 December 2026) */ if (!s.after && !s.roams) { const who = await reads(w, () => { const { fight } = window.one.game, p = window.one.playing, one = (p?.fight ?? p)?.one, f = one?.foe, says = (x) => ({ name: x.name ?? x.kind, st: x.st, hp: Math.round(x.hp ?? 0), alive: !!x.alive, awake: !!x.awake, yielded: !!x.yielded, gone: !!x.gone, at: [x.pos.x, x.pos.y, x.pos.z].map((v) => +v.toFixed(1)) }); return p?.duel ? { foe: f ? { ...says(f), inTheFight: fight.foes.includes(f), over: !!one.over } : null, others: fight.foes.filter((x) => x !== f).slice(0, 4).map(says) } : null; }); if (who) w.say(`   A DUEL WITH NOBODY AFTER HIM: ${JSON.stringify(who)}`); } /* (he fights and has not left the spot since the last line: where are they? At the end of the car's roof in mission 1 he stood 50 s, one man after him, and nobody knew where. 24 December 2026) */ if (s.after && stood && Math.hypot(stood.x - s.x, stood.y - s.y, stood.z - s.z) < 1) w.say(`   HE FIGHTS ON ONE SPOT: ${text(s)}, and they: ${JSON.stringify(await foes5(w))}`); stood = s.after ? { x: s.x, y: s.y, z: s.z } : null; if (s.beat && s.roams && !s.fights && !s.down) await between(w, s.beat); const mb = await w.holds(); w.say(`      ${mb ? `${mb} MB, ` : ''}${text(s)}; goal ${s.goal ? `${s.goal.name}: ${s.goal.says}, ${far(s, s.goal.at).toFixed(0)} m off, arrow at ${s.goal.to.x.toFixed(1)} ${s.goal.to.y.toFixed(1)} ${s.goal.to.z.toFixed(1)}${s.goal.road ? `, ${s.goal.long} m on foot by ${s.goal.by || 'here'}` : ', no way on foot'}` : `none (${s.mains.join('; ') || 'no main quest in the log'})`}`); }
    const most = s.roams ? STUCK : BEAT; if (Date.now() - still > most * 1000) { await stops(); if (s.roams) for (let i = 0; i < steps.length; i += 4) w.say(`   his way: ${steps.slice(i, i + 4).map((q) => q.says).join(' | ')}`); w.say(`   ROUND HIM: ${await reads(w, ROUND)}`); w.check(`${ID} goes on`, false, `nothing new for ${most} s: ${text(s)}; goal ${JSON.stringify(s.goal)}; on the screen: ${(await w.words(500))}`); return; }
    if (s.pane && !s.talks && !s.asks) { w.say(`   the window "${s.pane}" is open: he shuts it`); await w.key('Escape'); await w.wait(700); if ((await reads(w, IS, ID))?.pane) await w.p.evaluate(() => { [...document.querySelectorAll('.mmo-x')].find((e) => e.checkVisibility({ visibilityProperty: true }))?.click(); }); await w.wait(300); continue; }
    // a beat: the mission's own hands
    /* (20 m on from where he hung, that is behind him: four small stops all over the way made him ask for Unstuck after a fight. Mission 3 at GitHub, 24 December 2026) */ if (hung && Math.hypot(s.x - hung.x, s.y - hung.y, s.z - hung.z) > 20) { hung = null; backs = 0; }
    if (!s.roams || s.talks || s.asks || s.veiled || s.black || s.down) moved = Date.now(); /* (who listens doesn't hang: right after a talk he leapt off the station's roof, 24 December 2026) */
    if (!s.roams) { played = Date.now(); if (s.beat || s.on) { await starts(); const t = await reads(w, () => window.him?.told()); if (t?.broke) { w.check(`the hands of ${ID} can play`, false, t.broke); return; } /* (a film moves nobody, and he waits for it) */ if (s.hands === 'none' && off++ < 400) news(); if (t?.phase !== 'on' && s.talks) await w.key('KeyE'); } else if (s.asks) await w.key('Digit1', 1800); else if (s.talks) await w.key('KeyE'); await w.wait(500); continue; }
    /* (beaten in a beat, he waits until it begins again: the walk's own fists took up Brother Shek in that gap for 60 s, with none of his rules. 24 December 2026) */ if (s.beat && Date.now() - played < 3000) { await w.wait(300); continue; }
    off = 0; await stops(); if (s.veiled || s.down || s.black) { await w.wait(500); continue; }
    if (s.asks) { await w.key('Digit1', 1800); await w.wait(500); continue; } if (s.talks) { await w.key('Enter'); await w.wait(700); news(); continue; }
    /* (his last fight went on for a minute and hardly a blow of his landed: he walks on for a while, as anybody does. The net man on Goodnight Bridge took 1,102 from him in mission 20 while he stood in one spot and hit nothing. 24 December 2026) */
    if (s.st === 'hang' && s.after && s.fights) { await w.e.free(); ledge = offLedge(ledge, s, Date.now()); await w.key(ledge.up ? 'Space' : 'ShiftLeft'); await w.wait(900); w.say(`   he hangs by his hands at ${text(s)}, with somebody after him: he ${ledge.up ? 'climbs up' : 'lets go'}, and is ${text(await reads(w, IS, ID))}`); continue; }
    if (s.after && s.fights && Date.now() > leaves) { const r = await w.e.fight(60, () => false); w.say(`   a fight: ${JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, low: r.low, max: r.max, by: r.by })}`); if (!r.won) { const them = await foes5(w); w.say(`   NOT WON: he stands at ${text(s)}, and they: ${JSON.stringify(them)}`); if (!r.down && r.blows < 6) leaves = Date.now() + 12_000; } if (r.blows) news(); health = 0; moved = Date.now(); /* (who fights doesn't hang) */ continue; }
    if (!s.goal) { await w.wait(500); continue; } if (s.area !== been) { been = s.area; w.say(`   he comes to ${been || 'nowhere'}: ${s.goal.long ?? '?'} m on foot by ${s.goal.by || 'here'}`); }
    const { to, by } = s.goal;
    if (by === 'a travel stop' && far(s, to) < 3) {
      const id = await reads(w, (g) => { const c = window.one.mmo.city, best = c.stops.filter((x) => !x.here).sort((a, b) => Math.hypot(a.at.x - g.x, a.at.z - g.z) - Math.hypot(b.at.x - g.x, b.at.z - g.z))[0]; if (best && !c.not) c.go?.(best.id); return best?.id ?? null; }, s.goal.at); w.say(`   nobody can walk there: by the map he travels to ${id}`); await w.wait(6000); continue;
    }
    // what is offered where the arrow points: at the goal itself whatever it is, at a corner on the way only what takes him on. (He ate at every cart that stood at a corner, 24 December 2026)
    const word = presses(s); if (word !== null) {
      if (word !== pressed.word) pressed = { word, at: -1e9, n: 0 };
      if (Date.now() - pressed.at > 4000 && pressed.n < 6) { pressed.at = Date.now(); pressed.n++; w.say(`   he presses "${word}" at ${text(s)}`); if (s.prompt?.hold) { await w.p.keyboard.down('KeyE'); await w.wait(s.prompt.hold * 1000 + 400); await w.p.keyboard.up('KeyE'); } else await w.key({ jump: 'Space', grapple: 'KeyQ', attack: 'KeyC' }[s.use ? '' : s.prompt.press] ?? 'KeyE'); await w.wait(1500); continue; }
    }
    // (where he is told to wait, he stands still: for the train of mission 2 up to a minute and a half, and three at most. He used to go back some steps and leap after a while, on a bridge. 24 December 2026)
    if (/^Wait\b/.test(s.goal.says) && far(s, s.goal.at) < 1.2 && Math.abs(s.goal.at.y - s.y) < 1.5) { await w.e.free(); if (Date.now() - waited > 5000) { waits = Date.now(); w.say(`   he waits, as he is told: "${s.goal.says}"`); } waited = moved = Date.now(); if (Date.now() - waits < 180_000) still = Date.now(); await w.wait(400); continue; }
    // (at a corner he runs on through it: the arrow goes on only when he has been within 0.2 m of it or leaves it again. He stood 0.4 m before it and waited, and it for him: nine minutes in mission 15, 24 December 2026)
    /* (and the third time he stands still at it for a moment, as anybody does who looks round: the arrow goes on for whoever stands) */ if (far(s, to) < 1.2 && far(to, s.goal.at) > 0.5) { const k = `${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}`; if (through.k !== k) through = { k, n: 0 }; if (++through.n % 3 === 0) { if (through.n === 3) w.say(`   the arrow stays at ${k}, where he is: he stands still`); await w.wait(1600); continue; } }
    if (far(s, to) < 0.5 && far(to, s.goal.at) > 0.5) { const l = trail.findLast((q) => far(q, to) > 1) ?? s, d = far(l, to) || 1; await w.e.walk(to.x + (to.x - l.x) / d, to.z + (to.z - l.z) / d, 0.2, 1, { flat: true }); await w.wait(100); continue; }
    if (far(s, to) < 0.5) { await w.wait(400); continue; }
    // (the arrow goes on to the next corner a little before he is round this one. He ends the corner first, as anybody does who sees the stair: straight on he stood under it, 23 December 2026)
    corner = cornerOf(corner, s, to, s.goal.id, Date.now());
    // (the place itself lies a few steps before him, on his own floor, and the arrow leads round by another street, or into the wall: then to the place, as the words on the screen say. The tunnel behind the
    //  Foundry's gate, 11's beginning: the place 3 m off, the arrow 9 m the other way, 83 m on foot. 24 December 2026)
    if (Date.now() - moved > 2500 && far(s, s.goal.at) < 9 && Math.abs(s.goal.at.y - s.y) < 1.5 && s.goal.long > 4 * far(s, s.goal.at) && nears < 6) { nears++; const g = s.goal.at; w.say(`   THE ARROW LEADS AWAY: the place is ${far(s, g).toFixed(1)} m off at ${g.x.toFixed(1)} ${g.y.toFixed(1)} ${g.z.toFixed(1)}, the arrow at ${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}, ${s.goal.long} m on foot; he goes to the place: ${text(s)}`); await w.e.walk(g.x, g.z, 0.5, 4, { flat: true, until: async () => { const n = await reads(w, IS, ID); return !n || !n.roams || n.talks || n.down || presses(n, REACH - 0.7) !== null; } }); moved = Date.now() - 2000; corner = null; continue; }
    // (he hangs by his hands from a ledge: up over it, or, where the arrow is below him or the leap didn't help, he lets go, by the keys the screen names there. In the Hanging Village he hung for 40 s. Mission 20, 24 December 2026)
    /* (the first time in one place always up, where the arrow isn't below him: his step had lasted five seconds before he looked, so he let go at once, 1.8 m under the deck where she stood. Mission 16) */
    if (s.st === 'hang' && Date.now() - moved > 1200) { await w.e.free(); const again = hands && Math.hypot(hands.x - s.x, hands.y - s.y, hands.z - s.z) < 2 && Date.now() - hands.t < 15_000, up = to.y > s.y - 0.5 && !again; hands = { x: s.x, y: s.y, z: s.z, t: Date.now() }; await w.key(up ? 'Space' : 'ShiftLeft'); await w.wait(900); const n = await reads(w, IS, ID); w.say(`   he hangs by his hands at ${text(s)}, arrow at ${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}: he ${up ? 'climbs up' : 'lets go'}, and is ${text(n)}`); corner = null; continue; }
    // (the tracker itself tells him to leap with the umbrella, where no way leads on foot: the bare rock at 191.7 78.5 137. He looks at the arrow, runs, leaps, and holds till he stands)
    // (but never while the hook is offered or the place he wants is above him: under the iron of the Kite Roofs' high roof he leapt down into the alley, twice. Mission 16, the clean run)
    if (/hold: the umbrella/i.test(s.goal.tells) && s.prompt?.press !== 'grapple' && s.goal.at.y < s.y + 1 && Date.now() - moved > 1200) {
      w.say(`   the tracker says "${s.goal.tells}", arrow at ${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}: he does, at ${text(s)}`); await w.e.free(); await w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(to.x - s.x, to.z - s.z) + Math.PI); await w.e.hold('KeyW', true); await w.wait(350); await w.e.hold('Space', true); await w.wait(150); await w.e.hold('Space', false); await w.wait(250); await w.e.hold('Space', true);
      for (let i = 0; i < 60; i++) { await w.wait(300); if (i > 2 && await reads(w, () => !!window.one?.game?.hero?.grounded)) break; const n = await reads(w, IS, ID); if (n && Math.hypot(to.x - n.x, to.z - n.z) < 1.5) await w.e.hold('KeyW', false); }
      await w.e.hold('Space', false); await w.e.hold('KeyW', false); const n = await reads(w, IS, ID); w.say(`   and he stands at ${text(n)}`); moved = Date.now(); corner = null; continue;
    }
    // (the arrow stands over his head, on a roof no way leads up to: the hook, looking up at it, as mission 1 taught him. First from where he stands, then from a few steps back. Under the iron to Kite Roofs, 24 December 2026)
    // (only where the hook is offered or no way leads on foot: on stairs that fold back the next flight stands over him as well, and the hook threw him off them, down 25 m in the Hanging Village. Mission 20, 24 December 2026)
    if ((s.prompt?.press === 'grapple' || !s.goal.road) && to.y - s.y > 3 && far(s, to) < 6 && Date.now() - moved > 2500 && Date.now() - moved < 9000) {
      const t = Date.now() - moved > 5000 ? trail.findLast((q) => far(q, s) > 1.2) : null; if (t) await w.e.walk(t.x, t.z, 0.3, 2, { flat: true }); await w.e.free();
      await w.p.evaluate(([x, y, z]) => { const { hero, cam } = window.one.game, dx = x - hero.pos.x, dz = z - hero.pos.z; cam.yaw = Math.atan2(dx, dz) + Math.PI; cam.pitch = Math.min(0.95, Math.atan2(y - hero.pos.y, Math.hypot(dx, dz) + 4)); }, [to.x, to.y, to.z]); await w.wait(250); await w.key('KeyQ'); await w.wait(2600);
      const n = await reads(w, IS, ID); if (n) w.say(`   the arrow is over him at ${text(s)}: by the hook he is at ${n.x.toFixed(1)} ${n.y.toFixed(1)} ${n.z.toFixed(1)}`); if (n && n.y - s.y > 1.5) { moved = Date.now(); corner = null; } continue;
    }
    // (the arrow runs along an edge a step higher than he can walk up, right beside him: up with a leap, as anybody does. Dragon Gate Square, 10.7 249 123: 40 s in the clean run)
    if (to.y - s.y > 0.6 && to.y - s.y < 2 && far(s, to) < 3 && Date.now() - moved > 2500 && Date.now() - moved < 9000) { await w.e.free(); await w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(to.x - s.x, to.z - s.z) + Math.PI); await w.e.hold('KeyW', true); await w.wait(120); await w.e.hold('Space', true); await w.wait(150); await w.e.hold('Space', false); await w.wait(700); await w.e.hold('KeyW', false); await w.wait(250); const n = await reads(w, IS, ID); if (n && n.y - s.y > 0.5) { w.say(`   an edge ${(n.y - s.y).toFixed(1)} m high at ${text(s)}: he leaps up`); moved = Date.now(); corner = null; } continue; }
    // (a post or a cart's corner before him: a step to one side, then to the other, as anybody would)
    if (Date.now() - moved > 2500 && Date.now() - moved < 5000) { const d = far(s, corner) || 1, k = (sides = -sides) * 0.9 / d; await w.e.walk(s.x + (corner.z - s.z) * k + (corner.x - s.x) * 0.3 / d, s.z - (corner.x - s.x) * k + (corner.z - s.z) * 0.3 / d, 0.2, 0.7, { flat: true }); await w.e.walk(corner.x, corner.z, 0.35, 0.8, { flat: true }); continue; }
    // (hung there for the third time: a leap or two towards the corner, out of a trough or over a kerb. As the first thing he did it took him over railings, down 60 m)
    // (and at once where the arrow points at a floor below him, more down than on: from a ledge or a roof no way leads on foot. The next landing of a stair, 3 m down and 6 m on, is no such place: he leapt from it over the railing, 68 m down. Mission 3, the third strict run)
    if (leaps(s, to, { backs, ms: Date.now() - moved, leapt })) { leapt = { x: s.x, y: s.y, z: s.z }; w.say(`   he hangs at ${text(s)}, and leaps`); await w.e.free(); await w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(corner.x - s.x, corner.z - s.z) + Math.PI); for (let i = 0; i < 2; i++) { await w.e.hold('KeyW', true); await w.wait(250); await w.e.hold('Space', true); await w.wait(150); await w.e.hold('Space', false); await w.wait(1100); await w.e.hold('KeyW', false); await w.wait(200); } const n = await reads(w, IS, ID); if (n && Math.hypot(n.x - s.x, n.z - s.z) > 1) continue; }
    // (what a person does whom nothing helps any more: the menu's own "Unstuck". It goes into the log in capitals, for each of these is a place to be mended)
    if (Date.now() - moved > 9000 && backs >= 4 && freed < 3) {
      freed++; w.say(`   HE NEEDS "UNSTUCK", time ${freed}: ${text(s)}; arrow at ${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}`); await w.key('Escape'); await w.wait(900); const did = await w.p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((e) => /^Unstuck/.test((e.textContent ?? '').trim()) && e.checkVisibility()); b?.click(); return !!b; }); if (!did) { w.say('   and the menu does not offer it'); await w.key('Escape'); }
      await w.wait(3000); const n = await reads(w, IS, ID); if (n) w.say(`   now he is at ${text(n)}`); moved = Date.now(); backs = 0; corner = null; trail.length = 0; news(); continue;
    }
    // (hung somewhere: back the way he came, further each time, and once more)
    if (Date.now() - moved > 9000 && backs < 8 && trail.length > 2) { backs++; hung = { x: s.x, y: s.y, z: s.z }; w.say(`   he hangs at ${text(s)}, arrow at ${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}, and goes back ${Math.min(trail.length, 2 + 2 * backs)} steps`); for (const t of trail.splice(-(2 + 2 * backs)).reverse()) await w.e.walk(t.x, t.z, 0.5, 3, { flat: true }); moved = Date.now(); corner = null; continue; }
    // (no leaps on the way: after 12 s without a new step he took them, and went over Station Road's railing with one. 24 December 2026)
    await w.e.walk(corner.x, corner.z, 0.35, 5, { flat: true, run: true, until: async () => { const n = await reads(w, IS, ID); notes(n); if (n && corner && passed(n, corner)) corner.past = true; return !n || !n.roams || n.talks || n.down || (n.after && n.fights && Date.now() > leaves) || !n.goal || Math.hypot(n.goal.to.x - to.x, n.goal.to.y - to.y, n.goal.to.z - to.z) > 0.6 || ![null, pressed.word].includes(presses(n, REACH - 0.7)); } }); /* (only for what he will press: at a food cart every step ended before it began) */
  }
  { const d = await reads(w, () => window.hisDrawn && { ...window.hisDrawn }); if (d) w.say(`   drawn where they stand: ${d.looks} looks, ${d.all} places, of which ${d.moved} had moved since the look before; ${d.wrong.length ? `${d.wrong.length} THINGS DRAWN ELSEWHERE` : 'none drawn elsewhere'}`); }
  await stops(); const s = await reads(w, IS, ID); if (!w.check(`${ID} is over`, !!s?.done, `${((Date.now() - begun) / 1000).toFixed(0)} s, beaten ${falls} times, fallen ${tumbled} times${caught ? `, caught himself ${caught} times` : ''}${drops ? ` (set back ${drops} times)` : ''}; ${text(s)}`)) return;
  await street(w, 'it is over; where he is near a place keeps its old face');
  // the film after it, and a word or two: then he is free
  for (const end = Date.now() + 90_000; Date.now() < end;) { const q = await reads(w, IS, ID); if (q?.roams && !q.talks && !q.veiled && !q.black && !q.down) break; if (q?.asks) await w.key('Digit1', 1800); else if (q?.talks) await w.key('KeyE'); await w.wait(500); }
  let n = await reads(w, IS, ID); w.check('and he is free', !!n?.roams, text(n)); for (const end = Date.now() + 15_000; Date.now() < end && !n?.mains.length;) { await w.wait(500); n = await reads(w, IS, ID); } w.check('the next goal is named within 15 s', !!n?.mains.length, n?.mains.join('; ') || 'nothing'); await w.wait(5000);
  const is = await reads(w, HAS); w.say('   he leaves with', JSON.stringify(is)); if (!LEAVES || !is) return;
  await w.p.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await w.wait(600); const { origins } = await w.p.context().storageState(), kept = Object.fromEntries((origins[0]?.localStorage ?? []).map((x) => [x.name, opened(x.value)])); if (!w.check('there is a save to go on from', Object.keys(kept).length > 0)) return;
  mkdirSync(LEAVES, { recursive: true }); writeFileSync(join(LEAVES, 'left.json'), JSON.stringify({ row: 'Continue', after: ID, is, kept })); w.say(`   the save after ${ID} is kept, ${Object.keys(kept).length} entries`);
}
export default [page, plays];
