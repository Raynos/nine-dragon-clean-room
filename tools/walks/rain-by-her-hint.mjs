// Madam Rain (mission 4) for somebody who knows nothing but what the screen says: where it says "Hold it, and listen" he holds and stands still, where nothing stands he makes a cut now and then.
// He has to win that way. And whoever only cuts in her last stage must be told why it does nothing, and her bar must not go down to a sliver that means nothing.
const PAGE = '?city=city&new=1&stories=all&from=m4.rain.rain';
const is = (w) => w.p.evaluate(() => { const o = window.one, g = o?.game, p = o?.playing, r = p?.fight ?? undefined; if (!g || !r) return r === undefined && o?.visit?.file?.mine?.live?.get('beat')?.at.m4 !== 'rain' ? { over: true, beat: o?.visit?.file?.mine?.live?.get('beat')?.at.m4 ?? null } : null;
  const h = g.hero.pos, f = r.f, m = g.fight.fighter; if (!r.seen || r.open > 0) g.cam.yaw = Math.atan2(f.pos.x - h.x, f.pos.z - h.z) + Math.PI;
  return { stage: r.stage, dark: r.dark, listens: r.listens, beaten: r.beaten, seen: r.seen, left: +r.left.toFixed(3), d: Math.hypot(f.pos.x - h.x, f.pos.z - h.z), hp: Math.round(100 * m.hp / m.maxHp), down: !!m.down, hint: [...document.querySelectorAll('.hint-box:not([hidden])')].map((b) => b.textContent).join(' | '), text: document.body.innerText, veiled: !!o.veiled }; }).catch(() => null);
const begins = async (w) => { if (!(await w.open(PAGE))) return false; let q = null; for (const end = Date.now() + 60_000; Date.now() < end;) { q = await is(w); if (q && !q.over && !q.veiled) break; await w.wait(500); } return w.check('she is there', !!q && !q.over, JSON.stringify(q && { ...q, text: '' })); };

/** `listens`: does he do what the screen says? If not, he only cuts */
const plays = async (w, listens, secs) => {
  let holds = false, cut = 0, was = '', first = null, told = 0, seen = {}, least = 1, fell = 0, down = false; const from = Date.now(), t = () => (Date.now() - from) / 1000;
  const hold = async (yes) => { if (yes === holds) return; holds = yes; await (yes ? w.p.keyboard.down('KeyX') : w.p.keyboard.up('KeyX')); };
  let q = null, said = 0; while (t() < secs) {
    if (q && t() - said > 15) { said = t(); w.say(`   ${t().toFixed(0)} s: her bar ${Math.round(q.left * 100)} %, his health ${q.hp} %, the screen: "${q.hint}"`); }
    q = await is(w); if (!q) { await w.wait(200); continue; } if (q.over || q.beaten) break; const now = `stage ${q.stage}${q.stage === 2 ? `, ${q.listens} of 3` : ''}`; if (now !== was) { w.say(`   ${t().toFixed(0)} s: ${now}, her bar ${Math.round(q.left * 100)} %, his health ${q.hp} %, the screen: "${q.hint}"`); was = now; }
    if (q.stage === 2) { first ??= t(); least = Math.min(least, q.left); if (/Stopped in the dark \d of 3/i.test(q.text)) seen.count = true; if (/I can still hear you/i.test(q.text)) { seen.why ??= +(t() - first).toFixed(1); } if (/listen/i.test(q.hint)) seen.hint = true; }
    if (q.down && !down) fell++; down = q.down; told = Math.max(told, q.listens);
    const should = listens && !q.seen && (/listen|parry/i.test(q.hint) || (q.stage === 2 && q.listens > 0 && q.dark)); await hold(should);
    if (!should && Date.now() - cut > (q.seen ? 380 : 1300) && q.d < 3.4) { cut = Date.now(); await w.key('KeyC', 50); } await w.wait(80);
  }
  await hold(false); return { q, secs: t(), seen, told, least, fell, last: first === null ? null : t() - first };
};
export default [
  ['open', 90, (w) => w.open()],
  ['by her hint', 260, async (w) => {
    if (!(await begins(w))) return; const r = await plays(w, true, 200);
    w.check('he beats her by what the screen says', !!r.q && !!(r.q.beaten || r.q.over), `after ${r.secs.toFixed(0)} s, ${r.last?.toFixed(0) ?? '-'} s of it in her last stage; he went down ${r.fell} times; stopped in the dark ${r.told} of 3`);
    w.check('the count of three stood on the screen', !!r.seen.count); w.check('the hint stood there in the last stage', !!r.seen.hint);
  }],
  ['who only cuts', 160, async (w) => {
    if (!(await begins(w))) return; await w.p.evaluate(() => { const { f } = window.one.playing.fight; f.hp = Math.round(f.maxHp * 0.405); const m = window.one.game.fight.fighter; const t = setInterval(() => { m.hp = m.maxHp; }, 200); setTimeout(() => clearInterval(t), 90_000); });
    const r = await plays(w, false, 60); w.check('cutting alone does not beat her', !!r.q && !r.q.beaten && !r.q.over && r.told === 0, `${r.told} of 3`);
    w.check('she tells him why', r.seen.why !== undefined, `after ${r.seen.why ?? 'never'} s in her last stage`); w.check('the hint and the count stand there', !!r.seen.hint && !!r.seen.count, JSON.stringify(r.seen)); w.check('her bar does not sink to a sliver (a vain cut still takes 1 point)', r.least > 0.25, `${(r.least * 100).toFixed(1)} %`);
  }],
];
