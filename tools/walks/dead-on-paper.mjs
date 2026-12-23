// Dead on Paper, in the candle makers' arcade of Temple Street: the woman on the steps, the old man's room, over the rungs into the records hall, past two lamps to the table, five cards that
// don't fit, four more on the stairs, and back to her, once with each answer. By script: the save, his level, and the story set back to her question for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 8, coins: 600 }, url = '?city=city&stories=all';
const ID = 'dead-on-paper', OUT = 58.7 * Math.PI / 180;
/** along the shut house's front, and away from it (`at` of the story) */ const at = (u, v) => [-109.4 + u * Math.cos(OUT) + v * Math.sin(OUT), -25.7 - u * Math.sin(OUT) + v * Math.cos(OUT)];
/** in the hall, by its own numbers */ const hall = (x, z) => [-108 + x, 30 + z];
const HALL = 116, RUNGS = [-128.9, -6.5], HERS = at(0.05, 2.3), DOOR = at(0.62, 1.75), HATCH = at(0.85, 1.7);
/** from the steps along the shelf to the court with the rungs */ const THERE = [[-105.4, -23.2], [-107, -17], [-111.5, -9.5], [-118, -5.9], /* (behind the tea counter, whose two ends make a corner) */ [-123.2, -5.3], [-127, -4.6], RUNGS], BACK = [...THERE.slice(0, -1).reverse(), HERS];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '', lamps = [];
  o.game.scene.traverse((m) => { if (m.material?.name === 'Lamp in a hand' && m.parent?.visible !== false && m.visible) { const e = m.matrixWorld.elements; if (Math.abs(e[13] - 117) < 2) lamps.push([+(e[12] + 108).toFixed(1), +(e[14] - 30).toFixed(1)]); } });
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.cards`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), x: +h.x.toFixed(1), y: +h.y.toFixed(1), z: +h.z.toFixed(1), hp: Math.round(o.game.fight.fighter.hp), lamps, men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && Math.abs(m.pos.y - 116) < 2).length };
}, ID), short = (q) => JSON.stringify(q);
/** waits until `yes`, and says every new line on the screen */
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(120); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 70, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), short(q));
};
const goes = async (w, what, way, near = .6) => { for (const [i, [x, z]] of way.entries()) { const r = await w.e.walk(x, z, near, 12, { flat: true }); if (r.d > near + .6) return w.check(`${what}, corner ${i + 1}`, false, `${r.d.toFixed(1)} m off, ${short(await now(w))}`); } return w.check(what, true, short(await now(w))); };
const use = async (w, word, secs = 8, hold = 0) => { const says = () => w.p.evaluate(() => window.one.playing?.prompt?.text ?? window.one.playing?.use?.()?.word ?? null); let is = null; for (let i = 0; i < secs * 8 && (is = await says()) !== word; i++) await w.wait(120); if (!w.check(`"${word}" is offered`, is === word, `${is}, ${w.text(await w.is())}`)) return false; await w.key('KeyE', hold || 70); await w.wait(1200); return true; };
const near = async (w, floor, secs = 6) => till(w, (q) => Math.abs(q.y - floor) < .8, secs);

const steps = async (w) => {
  const p = [at(0.6, 4.6)[0], 110.05, at(0.6, 4.6)[1]]; await w.put(p, w.WEST, 6000); await goes(w, 'to the steps', [HERS]); const v = await w.until((q) => q.use === 'Talk', 12); if (!w.check('she can be spoken to', v.use === 'Talk', w.text(v))) return; await w.key('KeyE');
  await talks(w, 'she has said what became of them', (s) => s.step === 'hall' && !s.talking);
};
const room = async (w) => {
  await goes(w, 'to the house\'s door', [DOOR]); if (!(await use(w, 'Go up', 14))) return; let q = await near(w, 122); if (!w.check('he is in the old man\'s room', Math.abs(q.y - 122) < .8, short(q))) return;
  await w.wait(2000); await w.e.walk(-108, 21.1, .4, 5, { flat: true }); if (!(await use(w, 'Go down'))) return; q = await near(w, 110); w.check('and in the street again', Math.abs(q.y - 110) < .8, short(q));
};
const sneaks = async (w) => {
  if (!(await goes(w, 'along the shelf to the court', THERE)) || !(await use(w, 'Climb up'))) return; let q = await near(w, HALL); if (!w.check('he is in the hall', Math.abs(q.y - HALL) < .8, short(q))) return; await w.wait(1500); w.say('   the lamps:', JSON.stringify((await now(w)).lamps));
  // down the outer aisle, where nobody walks; at its end he waits till both lamps have turned back
  let tries = 0, there = false; for (; tries < 6 && !there; tries++) {
    await w.e.walk(...hall(-6.2, -2), .5, 8, { flat: true }); await w.e.walk(...hall(-6.2, -17.5), .5, 14, { flat: true }); let was = null; await till(w, (s) => { const far = s.lamps.length > 1 && s.lamps.every(([, z], i) => z > -13.5 && (!was || z >= (was[i]?.[1] ?? z))); was = s.lamps; return far; }, 30);
    await w.e.walk(...hall(-4.5, -20.4), .6, 5, { flat: true }); await w.e.walk(...hall(0, -21.2), .5, 5, { flat: true }); q = await now(w); there = Math.hypot(q.x - hall(0, -21.2)[0], q.z - hall(0, -21.2)[1]) < 1.4; if (!there) w.say('   seen, and back:', short(q));
  } w.check('he is past the lamps, at the table', there, `${tries} tries, ${short(q)}`);
};
/** the right things, round by round, by what is drawn on them; the fourth only opens */ const PICKS = ['card woman hat', 'card woman hat other', 'face boy fringe', 'card woman fringe stuck', 'face girl fringe', 'tool pencil', 'tool drawer'];
const cards = async (w) => {
  if (!(await use(w, 'Look at the cards', 12))) return; await w.wait(1200); let picked = 0;
  for (const [n, id] of PICKS.entries()) {
    const spot = async () => w.p.evaluate((name) => { const b = [...document.querySelectorAll('.side-pick')].find((x) => !x.hidden && x.getAttribute('aria-label') === name), r = b?.getBoundingClientRect(); return r && r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, top: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b } : null; }, id);
    let s = null; for (let i = 0; i < 40 && !(s = await spot()); i++) await w.wait(120); if (!w.check(`there is something to pick: ${id}`, !!s && s.top, JSON.stringify(s))) return; await w.p.mouse.click(s.x, s.y); picked++; await w.wait(n === 0 || n === 3 ? 500 : 1500);
  } const q = await till(w, (s) => s.step === 'out', 12); w.check('all five are right, and the drawer squeaks', q.step === 'out' && picked === 7, short(q));
};
const fight = async (w) => {
  let q = await till(w, (s) => s.men > 0, 10); w.check('they are on the stairs', q.men > 0, short(q)); for (let i = 0; i < 7; i++) { const r = await w.e.fight(50); w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, low: r.low, max: r.max })); await w.wait(2500); q = await now(w); if (!q.men && i) break; }
  w.check('all four are beaten, and he lives', !q.men && q.hp > 0 && Math.abs(q.y - HALL) < 1, short(q)); await goes(w, 'back to the ladder', [hall(-6.2, -21), hall(-6.2, -4), hall(-6.3, 1)], .8); if (!(await use(w, 'Climb out'))) return; q = await till(w, (s) => s.step === 'cards', 8); w.check('he is out with the cards', q.step === 'cards' && Math.abs(q.y - 110) < .8, short(q));
};
const asks = (option, n) => async (w) => { if ((await now(w)).x < -118) await goes(w, 'back along the shelf', BACK); else await goes(w, 'to her', [HERS]); const v = await w.until((q) => q.use === 'Talk', 8); if (v.use === 'Talk') await w.key('KeyE'); await talks(w, `she has his answer: ${option}`, (q) => q.chose === option && !q.talking, n); };
const stamps = async (w) => { let heard = ''; const q = await till(w, () => heard.includes('two spoons'), 40, (s) => { if (s.text && !heard.includes(s.text)) heard += ` ${s.text}`; }); w.check('fifty-nine stamps, and the son with seven cups', heard.includes('I am a bookkeeper') && heard.includes('two spoons'), heard); w.check('it is done', q.done, short(q)); w.say('   it says:', await w.words(400)); };
const wheel = async (w) => {
  await goes(w, 'to the hatch', [HATCH]); if (!(await use(w, 'Go down'))) return; let q = await near(w, 127); if (!w.check('he is in the cellar', Math.abs(q.y - 127) < .8, short(q))) return; await w.e.walk(-107.75, 19.6, .5, 6, { flat: true });
  if (!(await use(w, 'Turn the wheel', 8, 7000))) return; q = await till(w, (s) => s.done, 30); w.check('it turns by itself, and the son takes over', q.done, short(q)); await w.e.walk(-106.2, 21.1, .6, 6, { flat: true }); if (!(await use(w, 'Go up'))) return; q = await near(w, 110); w.check('and he is in the street again', Math.abs(q.y - 110) < .8, short(q));
};
const week = async (w) => { /* (away from her as the page opens, or she has said it before anybody listens) */ await w.put([-124.8, 110.05, 14.5], w.WEST, 3000); await w.again('a week later'); let heard = ''; await w.put([at(0.4, 4.6)[0], 110.05, at(0.4, 4.6)[1]], w.WEST, 200); /* (she speaks as soon as he is near) */ await till(w, () => false, 14, (q) => { if (q.text && !heard.includes(q.text)) heard += ` ${q.text}`; }); w.say('   heard:', heard); w.check('she has something to say', /handwriting|year behind/.test(heard)); };

export default [
  ['steps', 200, async (w) => { await w.open(); await steps(w); }], ['room', 90, room], ['sneaks', 260, sneaks], ['cards', 90, cards], ['fight', 330, fight], ['back', 130, asks('back', 1)], ['stamps', 70, stamps], ['week', 120, week],
  ['anew', 170, async (w) => { await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => q.id !== id); delete s.chose[`${id}.cards`]; s.on[id] = 'cards'; s.past[id] = ['stair', 'hall', 'out']; }, ID); await w.again('before her question'); await w.put([at(0.6, 4.6)[0], 110.05, at(0.6, 4.6)[1]], w.WEST, 6000); await asks('dead', 2)(w); }], ['wheel', 110, wheel], ['week-2', 120, week],
];
