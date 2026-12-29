// Use the initial journey from tools/walks/first-six. A shorter run is a diagnostic.
// Boot one page and let the game write its own saves. This is a bot replay.
// The existing mission controllers turn the camera and dispatch keyboard input.
// The drawless runner advances animation frames using its controlled clock.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { counts } from '../chain/tumbles.mjs';
import { HANDS_OF } from '../chain/missions.mjs';
import { watches } from '../chain/stands.mjs';
import { cross } from './journey-street.mjs';
import { census } from './journey-render.mjs';
import { record } from './journey-save.mjs';
import { inspectRecord, resume } from './journey-resume.mjs';
const budget = Number(process.env.NINE_WALL_SECONDS ?? 5250);

function watch() {
  const { one } = window, events = [], flight = [], counts = {}, peaks = {};
  let frame = 0, off = null, dead = false, stopped = false, fight, leave;
  const stage = () => Object.entries(one.visit.file.mine.live.get('beat')?.at ?? {})
    .find(([id, state]) => /^m\d+$/.test(id) && state !== 'off')?.join('/') ?? 'city';
  const observe = () => {
    if (stopped) return;
    if (fight !== one.game.fight) {
      leave?.();
      fight = one.game.fight;
      leave = fight?.on(e => {
        if (e.type === 'hero_down') events.push({ down: true, story: stage(), frame });
        if (e.type === 'kill' && e.cause !== 'hero')
          events.push({ foe: e.foe?.name ?? e.foe?.kind, cause: e.cause, story: stage(), frame });
      });
    }
    const h = one.game.hero, p = h.pos;
    const where = [p.x, p.y, p.z].map(x => +x.toFixed(2));
    const story = stage();
    const drawings = one.screen.renderer._objects?._renderObjects?.size ?? 0;
    const mission = story.split('/')[0];
    if (drawings > (peaks[mission]?.total ?? 0)) peaks[mission] = { total: drawings, story, frame, where };
    if (story === 'm4/glide') {
      const last = flight.at(-1);
      if (!last || frame - last.frame >= 30 || h.grounded !== last.on || h.st !== last.st)
        flight.push({ frame, where, st: h.st, on: h.grounded, stamina: +h.stamina.toFixed(2), count: one.playing?.count });
    }
    if (!off && !h.grounded) off = { frame, where, story };
    if (off && h.grounded) {
      if (off.where[1] - p.y > 2.5) events.push({ drop: off, to: where, seconds: +(frame - off.frame) / 60, story });
      off = null;
    }
    if (!dead && h.dead) events.push({ dead: where, story, frame });
    dead = !!h.dead;
    frame++;
    requestAnimationFrame(observe);
  };
  const down = ({ code, repeat }) => {
    if (!repeat) counts[code] = (counts[code] ?? 0) + 1;
  };
  window.addEventListener('keydown', down, true);
  requestAnimationFrame(observe);
  window.journeyLog = () => {
    stopped = true;
    leave?.();
    window.removeEventListener('keydown', down, true);
    return { events, counts, frame, left: off, falls: window.hisFalls, waits: window.hisStands, peaks, flight };
  };
}

const report = n => {
  const { one } = window, q = one.visit.quests, m = 'm' + n;
  const t = window.journeyKeys?.told();
  return { beat: one.visit.file.mine.live.get('beat')?.at[m], step: q.step(m)?.id, done: q.done(m),
    roams: !!one.playing?.roams, talking: !!one.words.talking, hand: one.playing?.hands, black: !!one.playing?.black, keys: t };
};

async function lookout(w) {
  const at = await w.is();
  if (!w.check('fresh on the square', at.hp > 0 && Math.abs(at.z - 120) < .6 && at.y > 249, w.text(at))) return false;
  let v;
  await w.p.keyboard.down('KeyW');
  try { v = await w.until(p => p.z <= 76.5 || p.y < 248 || !p.hp, 18); }
  finally { await w.p.keyboard.up('KeyW'); }
  v = await w.until(q => q.use === 'Get in', 4);
  if (!w.check('hold forward to board', v.use === 'Get in' && v.y > 249 && v.hp === at.hp, w.text(v))) return false;
  await w.key('KeyE');
  const cabin = await w.until(p => p.talks, 35);
  return w.check('inspection begins', cabin.talks, w.text(cabin));
}

async function controller(w, n, module, ends, until = q => q.done, label = 'M' + n + ' by keys') {
  await w.p.evaluate(async ([url, name]) => {
    window.journeyKeys = (await import(url))[name]();
  }, [w.brings[module], HANDS_OF['m' + n][1]]);
  let state, last = '', recent = Date.now(), stage = recent;
  try {
    while (performance.now() < ends) {
      await w.wait(450);
      state = await w.p.evaluate(report, n);
      const { keys, step, beat } = state;
      const phrase = [step, beat, keys.phase].join('/');
      if (phrase !== last) stage = Date.now();
      if (phrase !== last || Date.now() - recent > 15000) {
        w.say('M' + n, phrase, 'hp', keys.hp, 'at', keys.at, 'enemies', keys.foes, 'keys', keys.keys);
        await census(w, n, phrase);
        recent = Date.now(); last = phrase;
      }
      if ((n === 2 && beat === 'king') || (n === 6 && beat === 'one-stair') ||
          (n === 18 && ['door-talk', 'edge', 'tassel', 'knock', 'that-night'].includes(beat)) ||
          (n === 19 && beat === 'downhill')) await keep(w, n, beat);
      if (!beat && state.talking) await w.key('KeyE');
      if (keys.broke || until(state) || Date.now() - stage > (beat ? 230000 : 35000)) break;
    }
  } finally {
    await w.p.evaluate(() => { window.journeyKeys.stop(); delete window.journeyKeys; });
  }
  return w.check(label, state && until(state) && !state.keys.broke, JSON.stringify(state));
}

// The idle check starts in the same blank profile and has to reach the duel
// by the ordinary fights too. Stop the keys before the player answers Zhen.
export async function reachDuel(w, module) {
  if (!await w.open('?gl=1') || !await lookout(w)) return false;
  return controller(w, 1, module, performance.now() + 600000,
    q => q.beat === 'both-hands' && q.talking, 'conversation before the duel');
}

const saved = new Set();
async function keep(w, n, beat) {
  const path = process.env.NINE_EVIDENCE, name = 'm' + n + (beat ? '-' + beat : '');
  if (!beat) await w.wait(2400);
  if (saved.has(name)) return;
  for (let i = 0; i < (beat ? 1 : 12); i++) {
    const raw = await w.p.evaluate(() => ({ ...window.localStorage }));
    const snapshot = record(raw, n, beat);
    if (snapshot && (beat || !inspectRecord(snapshot).active)) {
      if (path) writeFileSync(join(path, name + '.json'), JSON.stringify(snapshot), { flag: 'wx' });
      saved.add(name);
      w.say('Save', name, Object.keys(snapshot.kept).length, 'entries', JSON.stringify(snapshot.player));
      return;
    }
    if (!beat) await w.wait(500);
  }
  if (!beat) w.check('normal M' + n + ' retained in the current save', false, 'missing at handoff');
}

export async function journey(w, modules, { previous, through = Number(process.env.NINE_THROUGH ?? 6), way } = {}) {
  const after = previous?.n ?? 0;
  if (!Number.isInteger(through) || through <= after || through > modules.length || !(budget > 0))
    throw new Error('Expected a later mission within the build and a positive wall time');
  if (through === 20 && !['cut', 'turn', 'hand'].includes(way)) throw Error('Choose the final input for the pilot');
  saved.clear();
  const ends = performance.now() + budget * 1000;
  if (process.env.NINE_EVIDENCE) mkdirSync(process.env.NINE_EVIDENCE);
  if (!(await w.open('?gl=1'))) return;
  await w.p.evaluate(counts);
  await w.p.evaluate(watches);
  await w.p.evaluate(watch);
  let reached = after, chosen;
  try {
    if (previous) {
      if (!await resume(w, previous)) return;
      // Keep the exact incoming save alongside the earned outputs. An
      // auditor can check every join without trusting a file name or time.
      if (process.env.NINE_EVIDENCE)
        writeFileSync(join(process.env.NINE_EVIDENCE, 'continued.json'),
          JSON.stringify(record(previous.kept, after)), { flag: 'wx' });
    } else {
      if (!(await lookout(w))) return;
      if (!(await controller(w, 1, modules[0], ends))) return;
      reached = 1;
      await keep(w, 1);
    }
    for (let n = reached + 1; n <= through; n++) {
      // Only the input pilot reads this preference. Verify the actual choice
      // made through the hold control independently from the quest log.
      if (n === 20) await w.p.evaluate(x => sessionStorage.setItem('m20 way', x), way);
      if (!(await cross(w, n, modules[n - 1], ends, controller))) return;
      reached = n;
      await keep(w, n);
      await census(w, n, 'handoff');
      if (n === 20) {
        chosen = await w.p.evaluate(() => window.one.visit.quests.chose('m20', 'zhen'));
        w.check('M20 saved the held choice', chosen === way, JSON.stringify({ way, chosen }));
      }
    }
  } finally {
    const trace = await w.p.evaluate(() => window.journeyLog());
    const result = JSON.stringify({ after, through, reached, way, chosen, saved: [...saved], ...trace });
    if (process.env.NINE_EVIDENCE) writeFileSync(join(process.env.NINE_EVIDENCE, 'journey.json'), result + '\n', { flag: 'wx' });
    w.say('Journey', result);
    const falls = trace.falls.filter(e => e.how === 'fell');
    const losses = trace.events.filter(e => e.dead || e.down);
    // Review all five records together. One fall is the budget for the whole set.
    w.check('no more than one accidental drop in this run', falls.length <= 1, JSON.stringify(falls));
    w.check('no death or defeat on the guided path', !losses.length, JSON.stringify(losses));
    w.check('all requested missions completed on one page', reached === through, w.text(await w.is()));
  }
}
