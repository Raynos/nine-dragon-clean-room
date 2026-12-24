// Is every contract of the open streets paid? One after another is made his by script, as if he had just taken it, and he is set down where it is done; what is to be pressed, carried, asked, run and
// fought he does by keys. (The ways between are not walked here: he is set down at the other end of an errand too. The board that hands them out is in the districts' own walks.)
// The list is every-job.json, written by tools/zone/jobs-list.mjs. A part for each district by its number, and those fights apart: d13 its errands, f13 its fights, f13a and f13b the fights of half its streets each.
//
//   node tools/walk-there.mjs every-job main d13,f13
import { readFileSync } from 'node:fs';
export const save = 'after-mission-6', as = { level: 20, coins: 300 };
const LIST = JSON.parse(readFileSync(new URL('./every-job.json', import.meta.url), 'utf8')), ROUND = [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]];
const done = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
/** it is his, and he has done nothing of it yet */
const his = (w, ground, id) => w.p.evaluate(([g, j]) => { const jobs = window.one.visit.file.hero.live.get('jobs'); jobs.on[g] = { id: j, have: 0 }; jobs.paid = {}; }, [ground, id]);
/** set down there, or a step beside it, he can press the key */
const at = async (w, [x, y, z], word = null) => { let other = null; for (const [dx, dz] of ROUND) { await w.put([x + dx, y + .05, z + dz], Math.atan2(-dx, -dz), 700); const v = await w.until((q) => q.use && (!word || q.use === word), 1.6); if (v.use && (!word || v.use === word)) return v.use; other ??= v.use; } if (other) w.say(`   there he is only offered: ${other}`); return null; };
const did = async (w, had, secs = 6) => { await w.until(async () => (await done(w)) > had, secs); return (await done(w)) > had; };
/** whole again: it is asked whether a contract is paid, not whether he lasts through twenty of them */
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** nobody presses anything while somebody is after him: he beats them first */
const calm = async (w) => { for (let i = 0; i < 3 && (await w.e.see())?.men.length > 0; i++) { await heals(w); await w.e.fight(40); await w.wait(800); } };
async function errand(w, job, had) {
  if (job.kind === 'bring') { for (const [i, p] of job.points.entries()) { let use = await at(w, p, job.words?.[i]); if (!use) { await calm(w); use = await at(w, p, job.words?.[i]); } if (!use) return `nothing to press at ${p}`; await w.key('KeyE'); await w.wait(700); } return ''; }
  if (job.kind === 'find') { for (const p of job.points) { let use = await at(w, p, job.words?.[0]); if (!use) { await calm(w); use = await at(w, p, job.words?.[0]); } if (!use) continue; await w.key('KeyE'); if (await did(w, had, 5)) return ''; } return 'none of them was the right one'; }
  if (job.kind === 'run') { const [from, ...rest] = job.points; if (!(await at(w, from, job.words?.[0]))) return `nothing to press at ${from}`; await w.key('KeyE'); await w.wait(300); for (const [x, y, z] of rest) await w.put([x, y + .05, z], 0, 350); return ''; }
  /* he stands in the middle of his street, and the thief comes by */ if (job.kind === 'thief') { const until = Date.now() + 150_000; while (Date.now() < until) { const v = await w.until((q) => q.use === 'Stop him', 5); if (v.use === 'Stop him') { await w.key('KeyE'); if (await did(w, had, 3)) return ''; } } return 'nobody he could stop'; }
  if (!(await at(w, job.points[0]))) return 'nothing to press'; await w.key('KeyE'); await w.wait(2500); /* (a door is held up to a minute, whether somebody comes or not) */ for (let t = 0; t < 60 && !(await did(w, had, 1)); t++) { await heals(w); if ((await w.e.see())?.men.length) await w.e.fight(60); /* (a fight shoves him out of the door, and its clock stands still until he is back) */ const [x, , z] = job.points[0], v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.5) await w.e.walk(x, z, 1, 4); await w.wait(1500); } return '';
}
const part = (nr, fights, half = null) => async (w) => {
  const last = new Map(); /* (whoever is set down within ten seconds of opening the page, and again and again, finds the gangs of that ground gone: src/foes/dens.ts, `breathes`) */ if (fights) await w.wait(13_000);
  const mine = LIST.filter((q) => q.nr === nr && q.jobs.some((j) => (j.kind === 'fight') === fights)), middle = Math.ceil(mine.length / 2);
  for (const s of half === null ? mine : half ? mine.slice(middle) : mine.slice(0, middle)) {
    const jobs = s.jobs.filter((j) => (j.kind === 'fight') === fights); if (!jobs.length) continue; w.say(`   ${s.street}`);
    /* (nobody travels while somebody is after him: he is set down in the square first) */ await w.put([1.2, 250.08, 87.6], w.NORTH, 1500); if (s.stop) await w.arrives(s.stop); else { const p = jobs[0].points?.[0]; if (p) await w.put(p, 0, 5000); }
    for (const job of jobs) {
      if (!job.points || job.in) { w.say(`   not tried here: ${job.id}`); continue; }
      const had = await done(w); await his(w, s.ground, job.id); let why = ''; const [x, y, z] = job.points[0]; await w.put([x, y + .05, z], 0, 1500);
      if (fights) { for (let n = 0; n < 3 && (await done(w)) === had; n++) {
        /* (a gang he has just beaten comes back in its time, and some contracts want the next one too) */ const again = last.get(job.camp); await heals(w); if (again) { await w.put([x, y + .05, z], 0, 800); const v = await w.until((q) => q.men > 0, (job.back ?? 120) + 30 - (Date.now() - again) / 1000, job.camp); w.say(`   they are back: ${v.men}`); if (!v.men) break; }
        /* (they walk in from the edge up to twenty seconds after he was set down on their ground) */ if (!again) { await w.put([x, y + .05, z], 0, 800); await w.until((q) => q.men > 0, 40, job.camp); }
        await w.gang(job.camp, [x, y + .05, z], 0, { pays: false, most: 25 }); last.set(job.camp, Date.now()); await did(w, had, 3); } } else why = await errand(w, job, had);
      w.check(`${job.id} is paid`, await did(w, had), `${job.name}${why ? `: ${why}` : ''}, ${w.text(await w.is())}`);
    }
  }
};
const NRS = [...new Set(LIST.map((s) => s.nr))];
export default [['stands', 60, (w) => w.arrives('dragon-gate/stop')], ...NRS.map((n) => [`d${n}`, 900, part(n, false)]), ...NRS.map((n) => [`f${n}`, 1200, part(n, true)]),
  /* half of a district's streets each: a walk ends after 25 minutes */ ...NRS.flatMap((n) => [0, 1].map((h) => [`f${n}${'ab'[h]}`, 1200, part(n, true, h)]))];
