// Whoever loses to a head of the city: is he back at the fight soon, does the other know him, and is it a little kinder each time? He loses twice on purpose, on an upright phone: once the fight is on
// his health is one point, and he walks into the blows. Timed from the blow that felled him: up again, standing before the other, fighting. What the blows are worth is read off the other's own attacks.
import { byFinger, UPRIGHT } from '../zone/by-finger.mjs';
import { eyes, HANDS } from '../zone/by-keys.mjs';
import { begins, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 20, coins: 900 }, opens = ['hanging-village', 'golden-carp', 'the-drains'], brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'], touch = true, size = UPRIGHT;

/** s from the blow to the next fight, by the page's own time. Most of it is his way back and what the other says */ const SOON = 20;
const his = (w, name) => w.p.evaluate((who) => { const g = window.one.game, f = g.fight.foes.find((x) => x.name === who), m = g.fight.fighter, p = g.hero.pos; return { time: g.fight.time, down: m.down || !m.alive, at: [p.x, p.y, p.z].map((v) => +v.toFixed(1)), zone: window.one.mmo?.zone, foe: f ? { awake: f.awake, blows: +((f.attacks ?? f.kind.attacks).reduce((n, a) => n + (a.mul ?? 1), 0) * (f.kind.dmg ?? 1)).toFixed(2), winds: +(f.attacks ?? f.kind.attacks).reduce((n, a) => n + (a.wind ?? 0), 0).toFixed(2), hp: Math.round(f.maxHp), at: [f.pos.x, f.pos.z] } : null }; }, name);
/** `url`: null when the page stands already. (Fung, who comes only after the ending: tools/walks/fung.mjs, 'twice beaten') */ export const loses = (name, id, stop, level, place = stop.split('/')[0], url = '?city=city&stories=all') => [id, 480, async (w) => {
  /* (the last one is still after him, and in a fight nobody travels: the page anew) */ if (url && !(await w.open(url))) return; if (!(await w.arrives(stop))) return; await whole(w, level); await w.wait(1500);
  const e = eyes(w.p, (...x) => w.say('  ', ...x), { ...HANDS.fair, still: true }), marks = await w.p.evaluate(([a, b]) => [a, b].map((k) => { const m = window.one.game.marks[k]; return m ? { at: [m.at.x, m.at.y, m.at.z], facing: m.facing } : null; }), [`${place}/${id}-in`, `${place}/${id}`]), [way, spot] = marks; if (!w.check(`there is a way in to ${name}`, !!way && !!spot, JSON.stringify(marks))) return;
  await w.put(way.at, way.facing, 2500); const all = []; let fell = null;
  for (let i = 0; i <= 2; i++) {
    let v = await w.is(); for (let k = 0; k < 6; k++) { if ((await e.walk(spot.at[0], spot.at[2], 2.3, 12)).d < 2.8 && (v = await w.until((q) => q.use?.includes(name), 5)).use?.includes(name)) break; } const word = v.use ?? 'nothing'; if (!(await begins(w, name))) return;
    const now = await his(w, name); all.push(now.foe); if (fell !== null) { const secs = now.time - fell; w.check(`after defeat ${i} he fights again within ${SOON} s`, secs <= SOON, `${secs.toFixed(1)} s, offered "${word}"`); w.check('and the other knows him', word.startsWith('Fight'), word); }
    if (i === 2) break; let q = now; for (const end = Date.now() + 60_000; Date.now() < end && !q.down;) { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive) f.hp = Math.min(f.hp, 1); }); if (q.foe) await e.walk(...q.foe.at, 1.2, .8); /* (beside the other the walk is over at once, and without this no time passes) */ await w.wait(100); q = await his(w, name); } if (!w.check('he is struck down', q.down, JSON.stringify(q))) return; fell = q.time;
    for (const end = Date.now() + 25_000; Date.now() < end && q.down;) { await w.wait(150); q = await his(w, name); } w.say(`   up after ${(q.time - fell).toFixed(1)} s at ${q.at.join(', ')} in ${q.zone}, ${Math.hypot(q.at[0] - way.at[0], q.at[2] - way.at[2]).toFixed(1)} m from his way in`); await w.until((x) => x.roams !== false, 6);
  }
  w.say(`   ${name}, never beaten by him, once, twice: ${JSON.stringify(all.map((f) => f && { blows: f.blows, winds: f.winds, hp: f.hp }))}`); w.check('each time his blows are worth less, or are shown longer', all.every((f, i) => !i || (f && (f.blows < all[i - 1].blows || f.winds > all[i - 1].winds || f.hp < all[i - 1].hp))), '');
}];
export default byFinger([
  ['opens', 90, async (w) => { await w.open(); }],
  loses('Tsang', 'tsang', 'station-road/travel', 3), loses('Luk', 'luk', 'west-market/stop', 4), loses('Pui', 'pui', 'night-market/stop', 6), loses('Mrs Yiu', 'yiu', 'the-well/stop', 7), loses('Chow', 'chow', 'coffin-row/stop', 10, undefined, '?city=city&stories=all&from=m8'), loses('The Stoker', 'stoker', 'foundry-homes/stop', 12, 'slag-heap'),
  loses('Fok', 'fok', 'black-streets/stop', 14), loses('Szeto', 'szeto', 'sparrow-town/stop', 16), loses('Kwok', 'kwok', 'golden-carp/stop', 17), loses('Yeung', 'yeung', 'four-towers/stop', 18), loses('Tsui', 'tsui', 'goodnight-bridge/stop', 20),
  ['mak', 480, async (w) => { if (await w.open('?city=city&stories=all&from=m19')) await loses('Mak', 'mak', 'letter-walk/stop', 18, 'door-room', null)[2](w); }],
]);
